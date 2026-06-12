// Send a marketing campaign. Real WhatsApp delivery via Twilio when channel='whatsapp'.
// Email/SMS channels remain mock-send for now (status='sent' in DB only).
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const GATEWAY_URL = "https://connector-gateway.lovable.dev/twilio";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { campaignId, contentSid, contentVariables } = await req.json();
    if (!campaignId) throw new Error("campaignId required");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Auth required");

    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const service = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: { user }, error: uerr } = await userClient.auth.getUser();
    if (uerr || !user) throw new Error("Unauthorized");

    const { data: campaign, error: cerr } = await userClient
      .from("marketing_campaigns").select("*").eq("id", campaignId).maybeSingle();
    if (cerr || !campaign) throw new Error("Campaign not found");

    // Plan gate: marketing feature required to actually send
    const { data: allowed } = await service.rpc("client_has_plan_feature", {
      _client_id: campaign.client_id, _feature: "marketing",
    });
    if (!allowed) {
      return new Response(JSON.stringify({ error: "This hotel's plan does not include Marketing. Upgrade to Pro to send campaigns." }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (campaign.channel === "whatsapp") {
      if (!contentSid) {
        return new Response(JSON.stringify({ error: "A WhatsApp approved template is required for first-contact messages." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (!String(contentSid).startsWith("HX")) {
        return new Response(JSON.stringify({ error: "WhatsApp Content Template SID must start with HX." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // Build audience from guests
    let q = service.from("guests").select("id, first_name, last_name, email, phone, total_stays, updated_at")
      .eq("client_id", campaign.client_id);

    const now = new Date();
    const oneYearAgo = new Date(now); oneYearAgo.setFullYear(now.getFullYear() - 1);

    if (campaign.audience === "vip") q = q.gte("total_stays", 3);
    if (campaign.audience === "last_season") q = q.gte("updated_at", oneYearAgo.toISOString());
    if (campaign.audience === "inactive") q = q.lt("updated_at", oneYearAgo.toISOString());

    const { data: guests, error: gerr } = await q;
    if (gerr) throw gerr;

    const recipients = (guests || []).filter((g) => {
      if (campaign.channel === "email") return !!g.email;
      if (campaign.channel === "sms" || campaign.channel === "whatsapp") return !!g.phone;
      return true;
    });

    // Resolve sender for WhatsApp
    let fromNumber = "";
    let twilioReady = false;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const TWILIO_API_KEY = Deno.env.get("TWILIO_API_KEY");

    if (campaign.channel === "whatsapp") {
      fromNumber = "+40373800096";
      twilioReady = !!(LOVABLE_API_KEY && TWILIO_API_KEY && fromNumber);
      console.log("WhatsApp campaign send mode: TEMPLATE", {
        campaignId: campaign.id,
        contentSid: String(contentSid),
        contentVariables: contentVariables || {},
      });
    }

    const rows: any[] = [];
    let sent = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const g of recipients) {
      const recipientName = `${g.first_name} ${g.last_name}`.trim();
      const row: any = {
        campaign_id: campaign.id,
        client_id: campaign.client_id,
        guest_id: g.id,
        recipient_email: g.email,
        recipient_phone: g.phone,
        recipient_name: recipientName,
        status: "sent",
        sent_at: new Date().toISOString(),
      };

      if (campaign.channel === "whatsapp" && twilioReady && g.phone) {
        try {
          const toClean = String(g.phone).replace(/\s+/g, "");
          const fromClean = fromNumber.replace(/\s+/g, "");
          const payload: Record<string, string> = {
            To: `whatsapp:${toClean}`,
            From: `whatsapp:${fromClean}`,
          };
          payload.ContentSid = String(contentSid);
          // Per-recipient variable substitution: replace {{guest_name}} in any string value.
          // Do not add Body when ContentSid is present.
          const vars: Record<string, string> = {};
          if (contentVariables && typeof contentVariables === "object") {
            for (const [k, v] of Object.entries(contentVariables)) {
              vars[k] = String(v).replaceAll("{{guest_name}}", recipientName || "there");
            }
          }
          payload.ContentVariables = JSON.stringify(vars);

          const tRes = await fetch(`${GATEWAY_URL}/Messages.json`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${LOVABLE_API_KEY}`,
              "X-Connection-Api-Key": TWILIO_API_KEY!,
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams(payload),
          });
          const tData = await tRes.json();
          if (!tRes.ok) {
            row.status = "failed";
            row.error_message = `${tData?.code || tRes.status}: ${tData?.message || "Twilio error"}`;
            failed++;
            errors.push(`${g.phone}: ${row.error_message}`);
          } else {
            sent++;
          }
        } catch (e) {
          row.status = "failed";
          row.error_message = e instanceof Error ? e.message : "send failed";
          failed++;
        }
      } else if (campaign.channel === "whatsapp" && !twilioReady) {
        row.status = "failed";
        row.error_message = "Twilio not configured (sender number or API key missing)";
        failed++;
      } else {
        sent++;
      }

      rows.push(row);
    }

    if (rows.length > 0) {
      const { error: ierr } = await service.from("marketing_campaign_sends").insert(rows);
      if (ierr) throw ierr;
    }

    await service.from("marketing_campaigns").update({
      status: "sent",
      sent_at: new Date().toISOString(),
      recipients_count: rows.length,
    }).eq("id", campaign.id);

    return new Response(JSON.stringify({
      ok: true,
      recipients: rows.length,
      sent,
      failed,
      channel: campaign.channel,
      from: campaign.channel === "whatsapp" ? fromNumber : undefined,
      errors: errors.slice(0, 5),
      hint: failed > 0 && campaign.channel === "whatsapp" && !contentSid
        ? "WhatsApp free-text only works inside the 24h customer service window. For bulk/cold sends, pass contentSid (approved Content Template)."
        : undefined,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("marketing-campaign-send error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
