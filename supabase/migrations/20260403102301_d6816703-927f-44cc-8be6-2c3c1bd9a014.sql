CREATE POLICY "Hotel owners can view their own client record"
ON public.clients
FOR SELECT
TO authenticated
USING (user_id = auth.uid());