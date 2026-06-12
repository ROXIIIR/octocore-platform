-- Restrict raw micro-page records from anonymous users and expose only safe public fields
DROP POLICY IF EXISTS "Public can view published micro pages" ON public.micro_pages;

CREATE OR REPLACE VIEW public.public_micro_pages AS
SELECT
  id,
  client_id,
  custom_path,
  status,
  sections,
  whatsapp_number,
  published_at,
  created_at,
  updated_at
FROM public.micro_pages
WHERE status = 'published'::public.micro_page_status
  AND public.client_has_plan_feature(client_id, 'micro_page');

GRANT SELECT ON public.public_micro_pages TO anon, authenticated;

-- Public form/chat writes are handled by backend functions with validation and service credentials.
DROP POLICY IF EXISTS "Anyone can submit a landing lead" ON public.landing_leads;
DROP POLICY IF EXISTS "Public can submit leads" ON public.micro_page_leads;
DROP POLICY IF EXISTS "Public can create conversations" ON public.micro_page_conversations;

-- Remove direct API execution from trigger/internal helper functions.
REVOKE EXECUTE ON FUNCTION public.client_can_write(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.client_room_limit(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_room_limit() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_reservation_within_room_limit() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_trial_active() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user_client() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.log_landing_lead_audit() FROM PUBLIC, anon, authenticated;

-- Admin RPCs are called only by signed-in admins and perform their own role checks.
REVOKE EXECUTE ON FUNCTION public.admin_extend_trial(uuid, integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_change_plan(uuid, public.client_plan) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_extend_trial(uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_change_plan(uuid, public.client_plan) TO authenticated;