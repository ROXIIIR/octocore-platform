
-- 1. micro_page_conversations: drop over-permissive policies (writes happen server-side via service role)
DROP POLICY IF EXISTS "Public can update conversations" ON public.micro_page_conversations;
DROP POLICY IF EXISTS "Authenticated can update conversations" ON public.micro_page_conversations;
DROP POLICY IF EXISTS "Authenticated can create conversations" ON public.micro_page_conversations;

-- 2. micro_page_leads: drop unscoped authenticated insert (anon + service-role still work)
DROP POLICY IF EXISTS "Authenticated can submit leads" ON public.micro_page_leads;

-- 3. inbox_internal_notes: add a properly scoped UPDATE policy
CREATE POLICY "Owners update their notes"
ON public.inbox_internal_notes FOR UPDATE
TO authenticated
USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()))
WITH CHECK (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));

-- 4. Realtime channel authorization
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Hotel realtime tenant isolation" ON realtime.messages;
CREATE POLICY "Hotel realtime tenant isolation"
ON realtime.messages
FOR SELECT
TO authenticated
USING (
  CASE
    -- Per-hotel inbox channels: inbox-<clientId>
    WHEN realtime.topic() LIKE 'inbox-%' THEN
      EXISTS (
        SELECT 1 FROM public.clients
        WHERE clients.user_id = auth.uid()
          AND clients.id::text = substring(realtime.topic() FROM 7)
      )
    -- Per-user notification channels: notifications-<userId>
    WHEN realtime.topic() LIKE 'notifications-%' THEN
      auth.uid()::text = substring(realtime.topic() FROM 15)
    -- Admin-only channels
    WHEN realtime.topic() IN ('landing_leads_admin', 'admin_layout_leads') THEN
      public.has_role(auth.uid(), 'admin'::public.app_role)
    ELSE false
  END
);
