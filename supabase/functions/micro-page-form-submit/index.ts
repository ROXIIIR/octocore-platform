import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { page_id, name, email, phone, check_in, check_out, guests, notes } = await req.json();

    if (!page_id) {
      return new Response(JSON.stringify({ error: "Missing page_id" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Only published pages may accept public reservation requests. This blocks
    // forged submissions against draft/archived pages whose IDs may leak.
    const { data: page, error: pageError } = await supabase
      .from("micro_pages")
      .select("client_id")
      .eq("id", page_id)
      .eq("status", "published")
      .single();

    if (pageError || !page) {
      return new Response(JSON.stringify({ error: "Page not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Plan gate: hotel must still have the micro_page feature
    const { data: allowed } = await supabase.rpc("client_has_plan_feature", {
      _client_id: page.client_id, _feature: "micro_page",
    });
    if (!allowed) {
      return new Response(JSON.stringify({ error: "This page is currently unavailable." }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Insert lead
    const { error: leadError } = await supabase.from("micro_page_leads").insert({
      micro_page_id: page_id,
      client_id: page.client_id,
      name: name || "",
      email: email || null,
      phone: phone || null,
      check_in: check_in || null,
      check_out: check_out || null,
      guests: guests ? parseInt(guests) : null,
      notes: notes || null,
      source: "form",
    });

    if (leadError) console.error("Lead insert error:", leadError);

    // Also insert as a pending reservation
    if (check_in && check_out) {
      const notesArr = [
        email && `Email: ${email}`,
        phone && `Phone: ${phone}`,
        guests && `Guests: ${guests}`,
        notes,
        "Source: Reservation Form",
      ].filter(Boolean).join("\n");

      const { error: resError } = await supabase.from("reservations").insert({
        client_id: page.client_id,
        guest_name: name || "Guest",
        check_in,
        check_out,
        status: "pending",
        source: "website",
        total_price: 0,
        notes: notesArr,
      });

      if (resError) console.error("Reservation insert error:", resError);
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Form submit error:", e);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
