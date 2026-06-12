
DROP POLICY IF EXISTS "Public can view published micro pages" ON public.micro_pages;

DROP VIEW IF EXISTS public.public_micro_pages;
CREATE VIEW public.public_micro_pages
WITH (security_invoker = true) AS
SELECT id, client_id, custom_path, status, sections, whatsapp_number,
       reservation_config, published_at, created_at, updated_at
FROM public.micro_pages
WHERE status = 'published'::micro_page_status
  AND public.client_has_plan_feature(client_id, 'micro_page');

GRANT SELECT ON public.public_micro_pages TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.user_has_plan_feature(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.client_has_plan_feature(uuid, text) FROM PUBLIC, anon;

REVOKE EXECUTE ON FUNCTION public.log_landing_lead_audit() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user_client() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_room_limit() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_reservation_within_room_limit() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_trial_active() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.client_room_limit(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.client_can_write(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.process_trial_notifications() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
