// Send a single first-contact WhatsApp test message via Twilio Content Template.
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
      return new Response(JSON.stringify({ error: "Missing auth" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user }, error: uerr } = await userClient.auth.getUser();
    if (uerr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Plan gate: marketing feature requires Pro or Business
    const { data: allowed } = await userClient.rpc("user_has_plan_feature", {
      _user_id: user.id, _feature: "marketing",
    });
    if (!allowed) {
      return new Response(JSON.stringify({ error: "Your current plan does not include Marketing. Upgrade to Pro to use this feature." }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { to, contentSid, contentVariables } = await req.json();
    if (!to) {
      return new Response(JSON.stringify({ error: "Recipient phone is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!contentSid) {
      return new Response(JSON.stringify({ error: "A WhatsApp approved template is required for first-contact messages." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!String(contentSid).startsWith("HX")) {
      return new Response(JSON.stringify({ error: "WhatsApp Content Template SID must start with HX." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const TWILIO_API_KEY = Deno.env.get("TWILIO_API_KEY");
    if (!LOVABLE_API_KEY || !TWILIO_API_KEY) {
      return new Response(JSON.stringify({ error: "Twilio not connected" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const toClean = String(to).replace(/\s+/g, "");
    const fromClean = "+40373800096";

    console.log("WhatsApp send mode: TEMPLATE", {
      contentSid: String(contentSid),
      contentVariables: contentVariables || {},
    });

    const payload: Record<string, string> = {
      To: `whatsapp:${toClean}`,
      From: `whatsapp:${fromClean}`,
      ContentSid: String(contentSid),
      ContentVariables: JSON.stringify(contentVariables || {}),
    };

    const twilioRes = await fetch(`${GATEWAY_URL}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "X-Connection-Api-Key": TWILIO_API_KEY,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams(payload),
    });

    const data = await twilioRes.json();
    if (!twilioRes.ok) {
      console.error("Twilio error:", twilioRes.status, data);
      return new Response(JSON.stringify({
        error: data?.message || "Twilio send failed",
        code: data?.code,
        more_info: data?.more_info,
        status: twilioRes.status,
      }), { status: twilioRes.status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ ok: true, sid: data.sid, status: data.status, from: fromClean, to: toClean }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("marketing-test-whatsapp error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
