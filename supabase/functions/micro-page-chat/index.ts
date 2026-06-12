import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function toSSE(content: string): string {
  const chunk = JSON.stringify({
    choices: [{ delta: { content }, finish_reason: null }],
  });
  return `data: ${chunk}\n\n`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, page_id } = await req.json();
    if (!page_id || !messages) {
      return new Response(JSON.stringify({ error: "Missing page_id or messages" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch only published micro page data. Draft/archived pages must never be
    // exposed through the public chat endpoint, even if someone guesses an ID.
    const { data: page, error: pageError } = await supabase
      .from("micro_pages")
      .select("ai_knowledge, ai_settings, reservation_config, sections, client_id")
      .eq("id", page_id)
      .eq("status", "published")
      .single();

    if (pageError || !page) {
      return new Response(JSON.stringify({ error: "Page not found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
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

    const knowledge = page.ai_knowledge || {};
    const settings = page.ai_settings || {};
    const resConfig = page.reservation_config || {};

    // Build system prompt from knowledge base
    const knowledgeText = [
      knowledge.business_description && `About: ${knowledge.business_description}`,
      knowledge.location && `Location: ${knowledge.location}`,
      knowledge.amenities?.length && `Amenities: ${knowledge.amenities.join(", ")}`,
      knowledge.room_types?.length && `Room types: ${knowledge.room_types.join(", ")}`,
      knowledge.pricing_info && `Pricing: ${knowledge.pricing_info}`,
      knowledge.check_in_time && `Check-in: ${knowledge.check_in_time}`,
      knowledge.check_out_time && `Check-out: ${knowledge.check_out_time}`,
      knowledge.policies && `Policies: ${knowledge.policies}`,
      knowledge.faqs?.length && `FAQs:\n${knowledge.faqs.map((f: any) => `Q: ${f.question}\nA: ${f.answer}`).join("\n")}`,
      knowledge.contact_info && `Contact: ${knowledge.contact_info}`,
      knowledge.free_text && `Additional info: ${knowledge.free_text}`,
    ].filter(Boolean).join("\n\n");

    const toneDesc = settings.tone === "professional" ? "professional and polished" : "friendly and warm";
    const styleDesc = settings.style === "short" ? "Keep answers short and concise." : "Provide detailed, helpful answers.";
    const salesDesc = settings.sales_intent === "high"
      ? "Actively guide users toward making a reservation."
      : settings.sales_intent === "low"
        ? "Be helpful without pushing sales."
        : "Gently encourage bookings when appropriate.";

    const systemPrompt = `You are a digital receptionist for a hospitality business. Your tone is ${toneDesc}. ${styleDesc} ${salesDesc}

IMPORTANT RULES:
- ONLY use the information provided below. Do NOT make up information.
- When a guest wants to make a reservation, collect their name, email or phone, check-in date, check-out date, and number of guests. Then use the submit_reservation tool to save their request.
- After submitting, confirm to the guest that their request has been received and will be reviewed shortly.
- Be helpful, clear, and human-like. Not robotic, not pushy.
- LANGUAGE: You are multilingual. Always reply in the same language the guest is writing in. You support Romanian, English, German, Spanish, Russian, Arabic, and any other language the guest uses. If the guest writes in Romanian, reply in Romanian. If they write in English, reply in English. Etc.
- FORMAT: Use short markdown formatting when helpful (bold for emphasis, bullet lists for multiple items). Keep responses concise and scannable.

BUSINESS INFORMATION:
${knowledgeText || "No detailed information provided yet. Politely let the guest know and offer to take their contact details."}`;

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "AI not configured" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const tools = [
      {
        type: "function",
        function: {
          name: "submit_reservation",
          description: "Submit a reservation request when the guest has provided their details (name, dates, and contact info). Call this tool to save the reservation.",
          parameters: {
            type: "object",
            properties: {
              guest_name: { type: "string", description: "Full name of the guest" },
              email: { type: "string", description: "Guest email address" },
              phone: { type: "string", description: "Guest phone number" },
              check_in: { type: "string", description: "Check-in date in YYYY-MM-DD format" },
              check_out: { type: "string", description: "Check-out date in YYYY-MM-DD format" },
              guests_count: { type: "number", description: "Number of guests" },
              notes: { type: "string", description: "Any special requests or notes" },
            },
            required: ["guest_name", "check_in", "check_out"],
          },
        },
      },
    ];

    const aiMessages = [
      { role: "system", content: systemPrompt },
      ...messages,
    ];

    // First call: non-streaming with tools to detect tool calls
    const firstResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: aiMessages,
        tools,
        stream: false,
      }),
    });

    if (!firstResponse.ok) {
      if (firstResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited, please try again later." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (firstResponse.status === 402) {
        return new Response(JSON.stringify({ error: "AI service unavailable." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const t = await firstResponse.text();
      console.error("AI gateway error:", firstResponse.status, t);
      return new Response(JSON.stringify({ error: "AI error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const firstData = await firstResponse.json();
    const choice = firstData.choices?.[0];

    if (!choice) {
      return new Response(JSON.stringify({ error: "No response from AI" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Check for tool calls
    if (choice.message?.tool_calls?.length) {
      const toolCall = choice.message.tool_calls[0];
      if (toolCall.function.name === "submit_reservation") {
        let args: any;
        try {
          args = JSON.parse(toolCall.function.arguments);
        } catch {
          args = {};
        }

        // Insert reservation into the database
        let toolResult = "Reservation request saved successfully.";
        try {
          const { error: insertError } = await supabase.from("reservations").insert({
            client_id: page.client_id,
            guest_name: args.guest_name || "Guest",
            check_in: args.check_in,
            check_out: args.check_out,
            status: "pending",
            source: "website",
            total_price: 0,
            notes: [
              args.email && `Email: ${args.email}`,
              args.phone && `Phone: ${args.phone}`,
              args.guests_count && `Guests: ${args.guests_count}`,
              args.notes,
              "Source: AI Chat",
            ].filter(Boolean).join("\n"),
          });

          if (insertError) {
            console.error("Reservation insert error:", insertError);
            toolResult = "There was an issue saving the reservation, but the request has been noted.";
          }
        } catch (e) {
          console.error("Reservation insert exception:", e);
          toolResult = "There was an issue saving the reservation, but the request has been noted.";
        }

        // Second call: streaming, with tool result so AI can confirm to guest
        const secondResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-3-flash-preview",
            messages: [
              ...aiMessages,
              choice.message,
              {
                role: "tool",
                tool_call_id: toolCall.id,
                content: toolResult,
              },
            ],
            stream: true,
          }),
        });

        if (!secondResponse.ok) {
          // Fallback: send a synthetic confirmation
          const fallbackMsg = toolResult.includes("successfully")
            ? "Your reservation request has been submitted! We will confirm your booking shortly. ✅"
            : "We've noted your request. Our team will get back to you shortly.";
          const body = toSSE(fallbackMsg) + "data: [DONE]\n\n";
          return new Response(body, {
            headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
          });
        }

        return new Response(secondResponse.body, {
          headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
        });
      }
    }

    // No tool call — regular content response. Convert to SSE.
    const content = choice.message?.content || "";
    const body = toSSE(content) + "data: [DONE]\n\n";
    return new Response(body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });

  } catch (e) {
    console.error("chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
