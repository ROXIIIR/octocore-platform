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
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing auth" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { conversation_id, body, sender_name, contentSid, contentVariables } = await req.json();
    if (!conversation_id || (!body && !contentSid)) {
      return new Response(JSON.stringify({ error: "Missing fields" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Load conversation (RLS enforces ownership)
    const { data: conv, error: convErr } = await supabase
      .from("inbox_conversations")
      .select("id, client_id, platform, contact_phone")
      .eq("id", conversation_id)
      .maybeSingle();

    if (convErr || !conv) {
      return new Response(JSON.stringify({ error: "Conversation not found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    let externalId: string | null = null;
    let status: string = "sent";

    // Real send only for WhatsApp
    if (conv.platform === "whatsapp" && conv.contact_phone) {
      const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
      const TWILIO_API_KEY = Deno.env.get("TWILIO_API_KEY");

      // Read hotel WhatsApp from setting
      const { data: setting } = await supabase
        .from("hotel_settings")
        .select("value")
        .eq("client_id", conv.client_id)
        .eq("key", "whatsapp_from")
        .maybeSingle();

      const fromNumber = "+40373800096";

      if (LOVABLE_API_KEY && TWILIO_API_KEY && fromNumber) {
        try {
          const payload: Record<string, string> = {
            To: `whatsapp:${conv.contact_phone}`,
            From: "whatsapp:+40373800096",
          };
          if (contentSid) {
            if (!String(contentSid).startsWith("HX")) {
              return new Response(JSON.stringify({ error: "WhatsApp Content Template SID must start with HX." }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
            }
            console.log("WhatsApp inbox send mode: TEMPLATE", {
              contentSid: String(contentSid),
              contentVariables: contentVariables || {},
            });
            payload.ContentSid = String(contentSid);
            payload.ContentVariables = JSON.stringify(contentVariables || {});
          } else {
            console.log("WhatsApp inbox send mode: FREE_TEXT", { body });
            payload.Body = body;
          }

          const twilioRes = await fetch(`${GATEWAY_URL}/Messages.json`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${LOVABLE_API_KEY}`,
              "X-Connection-Api-Key": TWILIO_API_KEY,
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams(payload),
          });
          const twilioData = await twilioRes.json();
          if (!twilioRes.ok) {
            console.error("Twilio error:", twilioRes.status, twilioData);
            status = "failed";
            // Surface 63016 (outside 24h window) so UI can prompt for a template
            return new Response(JSON.stringify({
              success: false,
              error: twilioData?.message || "Twilio send failed",
              code: twilioData?.code,
              more_info: twilioData?.more_info,
              hint: twilioData?.code === 63016
                ? "Outside 24h WhatsApp session window. Use an approved Content Template (contentSid)."
                : undefined,
            }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
          } else {
            externalId = twilioData.sid || null;
          }
        } catch (e) {
          console.error("Twilio call failed:", e);
          status = "failed";
        }
      } else {
        // Mock — Twilio not fully configured
        status = "sent";
      }
    }

    const { data: msg, error: msgErr } = await supabase
      .from("inbox_messages")
      .insert({
        conversation_id,
        client_id: conv.client_id,
        direction: "outbound",
        body,
        sender_name: sender_name || "You",
        sender_user_id: userData.user.id,
        status,
        external_id: externalId,
      })
      .select()
      .single();

    if (msgErr) throw msgErr;

    await supabase
      .from("inbox_conversations")
      .update({
        last_message_preview: body.slice(0, 140),
        last_message_at: new Date().toISOString(),
        status: "open",
      })
      .eq("id", conversation_id);

    return new Response(JSON.stringify({ success: true, message: msg, send_status: status }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("inbox-send error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
