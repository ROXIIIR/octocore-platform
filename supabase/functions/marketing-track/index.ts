import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PIXEL = Uint8Array.from([
  0x47,0x49,0x46,0x38,0x39,0x61,0x01,0x00,0x01,0x00,0x80,0x00,0x00,0xff,0xff,0xff,
  0x00,0x00,0x00,0x21,0xf9,0x04,0x01,0x00,0x00,0x00,0x00,0x2c,0x00,0x00,0x00,0x00,
  0x01,0x00,0x01,0x00,0x00,0x02,0x02,0x44,0x01,0x00,0x3b,
]);

const encoder = new TextEncoder();

function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  const max = Math.max(a.length, b.length);
  for (let i = 0; i < max; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

async function signTrackingPayload(payload: string): Promise<string> {
  const secret = Deno.env.get("TRACKING_SIGNING_SECRET") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(payload)));
  return btoa(String.fromCharCode(...sig)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function hasValidTrackingToken(sendId: string, action: string, target: string, token: string | null): Promise<boolean> {
  if (!token) return false;
  const expected = await signTrackingPayload(`${sendId}:${action}:${target}`);
  return safeEqual(token, expected);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const url = new URL(req.url);
  const action = url.searchParams.get("a"); // 'open' | 'click'
  const sendId = url.searchParams.get("s");
  const target = url.searchParams.get("u");
  const token = url.searchParams.get("t");
  const normalizedAction = action === "click" ? "click" : action === "open" ? "open" : null;
  const targetForSignature = normalizedAction === "click" ? (target || "") : "";
  const tokenOk = !!(sendId && normalizedAction && await hasValidTrackingToken(sendId, normalizedAction, targetForSignature, token));

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  if (sendId && normalizedAction && tokenOk) {
    try {
      if (normalizedAction === "click") {
        const { data } = await supabase.from("marketing_campaign_sends")
          .select("status")
          .eq("id", sendId)
          .maybeSingle();
        if (data && (data.status === "sent" || data.status === "pending" || data.status === "opened")) {
          await supabase.from("marketing_campaign_sends")
            .update({ status: "clicked", clicked_at: new Date().toISOString() })
            .eq("id", sendId);
        }
      } else {
        // open: only set if still 'sent' (don't downgrade clicked)
        const { data } = await supabase.from("marketing_campaign_sends").select("status").eq("id", sendId).maybeSingle();
        if (data && (data.status === "sent" || data.status === "pending")) {
          await supabase.from("marketing_campaign_sends")
            .update({ status: "opened", opened_at: new Date().toISOString() })
            .eq("id", sendId);
        }
      }
    } catch (e) { console.error("track error", e); }
  }

  if (action === "click" && target) {
    if (!tokenOk) return new Response("Invalid tracking token", { status: 403, headers: corsHeaders });
    try {
      const u = new URL(target);
      if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("bad proto");
      return new Response(null, { status: 302, headers: { ...corsHeaders, Location: u.toString() } });
    } catch {
      return new Response("Invalid URL", { status: 400, headers: corsHeaders });
    }
  }

  return new Response(PIXEL, {
    headers: { ...corsHeaders, "Content-Type": "image/gif", "Cache-Control": "no-store, max-age=0" },
  });
});
