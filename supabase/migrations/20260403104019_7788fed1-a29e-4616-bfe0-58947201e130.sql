CREATE POLICY "Hotel owners can insert their messages"
ON public.messages FOR INSERT TO authenticated
WITH CHECK (client_id IN (SELECT id FROM clients WHERE user_id = auth.uid()));