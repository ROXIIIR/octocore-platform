DROP VIEW IF EXISTS public.public_micro_pages;

CREATE OR REPLACE VIEW public.public_micro_pages
WITH (security_invoker = true) AS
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

DROP POLICY IF EXISTS "Public can view published micro pages" ON public.micro_pages;
CREATE POLICY "Public can view published micro pages"
ON public.micro_pages FOR SELECT TO anon
USING (
  status = 'published'::public.micro_page_status
  AND public.client_has_plan_feature(client_id, 'micro_page')
);

REVOKE SELECT (ai_knowledge, ai_settings, reservation_config) ON public.micro_pages FROM anon;
GRANT SELECT ON public.public_micro_pages TO anon, authenticated;