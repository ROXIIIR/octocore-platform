import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

// Twilio sends application/x-www-form-urlencoded webhooks. Public endpoint.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
};

async function verifyTwilioSignature(req: Request, formText: string): Promise<boolean> {
  const authToken = Deno.env.get("TWILIO_AUTH_TOKEN");
  if (!authToken) {
    console.error("TWILIO_AUTH_TOKEN not configured; rejecting webhook");
    return false;
  }
  const signature = req.headers.get("x-twilio-signature");
  if (!signature) return false;

  // Twilio: HMAC-SHA1 of (URL + sorted concatenation of param name+value), base64-encoded
  const url = req.url;
  const params = new URLSearchParams(formText);
  const sorted = [...params.entries()].sort(([a], [b]) => a.localeCompare(b));
  const payload = url + sorted.map(([k, v]) => k + v).join("");

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(authToken),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)));
  const expected = btoa(String.fromCharCode(...sig));

  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const formText = await req.text();

    if (!(await verifyTwilioSignature(req, formText))) {
      return new Response("Forbidden", { status: 403, headers: corsHeaders });
    }

    const params = new URLSearchParams(formText);

    const from = params.get("From") || ""; // e.g. whatsapp:+15555550100
    const to = params.get("To") || "";
    const body = params.get("Body") || "";
    const messageSid = params.get("MessageSid") || "";
    const profileName = params.get("ProfileName") || "";

    const isWhatsApp = from.startsWith("whatsapp:");
    const platform = isWhatsApp ? "whatsapp" : "other";
    const contactPhone = from.replace("whatsapp:", "");
    const hotelPhone = to.replace("whatsapp:", "");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Find client by hotel_settings whatsapp_from
    const { data: setting } = await supabase
      .from("hotel_settings")
      .select("client_id")
      .eq("key", "whatsapp_from")
      .eq("value", hotelPhone)
      .maybeSingle();

    if (!setting?.client_id) {
      console.warn("No client matches incoming hotel number:", hotelPhone);
      return new Response("<Response/>", { headers: { ...corsHeaders, "Content-Type": "text/xml" } });
    }
    const clientId = setting.client_id;

    // Find or create conversation
    const { data: existing } = await supabase
      .from("inbox_conversations")
      .select("id, unread_count")
      .eq("client_id", clientId)
      .eq("platform", platform)
      .eq("contact_phone", contactPhone)
      .maybeSingle();

    let convId: string;
    if (existing) {
      convId = existing.id;
      await supabase
        .from("inbox_conversations")
        .update({
          last_message_preview: body.slice(0, 140),
          last_message_at: new Date().toISOString(),
          unread_count: (existing.unread_count || 0) + 1,
          status: "open",
        })
        .eq("id", convId);
    } else {
      const { data: created } = await supabase
        .from("inbox_conversations")
        .insert({
          client_id: clientId,
          platform,
          contact_name: profileName || contactPhone,
          contact_phone: contactPhone,
          last_message_preview: body.slice(0, 140),
          last_message_at: new Date().toISOString(),
          unread_count: 1,
        })
        .select("id")
        .single();
      convId = created!.id;
    }

    await supabase.from("inbox_messages").insert({
      conversation_id: convId,
      client_id: clientId,
      direction: "inbound",
      body,
      sender_name: profileName || contactPhone,
      external_id: messageSid,
      status: "delivered",
    });

    return new Response("<Response/>", { headers: { ...corsHeaders, "Content-Type": "text/xml" } });
  } catch (e) {
    console.error("inbox-twilio-webhook error:", e);
    return new Response("<Response/>", { status: 200, headers: { ...corsHeaders, "Content-Type": "text/xml" } });
  }
});
