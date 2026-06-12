// Daily cron-triggered function: creates in-app trial notifications
// and (optionally) sends email reminders to affected users.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // 1) Run RPC that inserts notifications and returns created rows
  const { data: created, error } = await supabase.rpc("process_trial_notifications");
  if (error) {
    console.error("process_trial_notifications failed", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const rows = (created ?? []) as Array<{
    out_client_id: string;
    out_kind: string;
    out_user_id: string;
    out_email: string | null;
    out_hotel_name: string | null;
    out_trial_ends_at: string;
  }>;

  // 2) Check email toggle
  const { data: setting } = await supabase
    .from("platform_settings")
    .select("value")
    .eq("key", "trial_email_notifications_enabled")
    .maybeSingle();

  const emailEnabled = String(setting?.value).toLowerCase() === "true";

  let emailsSent = 0;
  let emailErrors = 0;

  if (emailEnabled && rows.length > 0) {
    for (const row of rows) {
      if (!row.out_email) continue;
      const template =
        row.out_kind === "trial_expired" ? "trial-expired" : "trial-expiring-soon";
      try {
        const { error: sendErr } = await supabase.functions.invoke(
          "send-transactional-email",
          {
            body: {
              templateName: template,
              recipientEmail: row.out_email,
              idempotencyKey: `${row.out_kind}-${row.out_client_id}`,
              templateData: {
                hotelName: row.out_hotel_name ?? "your hotel",
                trialEndsAt: row.out_trial_ends_at,
              },
            },
          }
        );
        if (sendErr) {
          emailErrors++;
          console.warn(`email send failed for ${row.out_email}:`, sendErr.message);
        } else {
          emailsSent++;
        }
      } catch (e) {
        emailErrors++;
        console.warn("email send threw", e);
      }
    }
  }

  return new Response(
    JSON.stringify({
      notifications_created: rows.length,
      email_enabled: emailEnabled,
      emails_sent: emailsSent,
      email_errors: emailErrors,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});
