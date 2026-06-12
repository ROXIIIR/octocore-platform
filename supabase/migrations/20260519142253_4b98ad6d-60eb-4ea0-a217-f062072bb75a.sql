
-- Extensions for scheduling
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  kind text NOT NULL,
  title text NOT NULL,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON public.notifications(user_id, created_at DESC);

-- Prevent duplicate trial notifications per client/kind
CREATE UNIQUE INDEX IF NOT EXISTS uniq_notifications_client_trial_kind
  ON public.notifications(client_id, kind)
  WHERE kind IN ('trial_2_days', 'trial_expired');

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "Users update own notifications"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users delete own notifications"
  ON public.notifications FOR DELETE
  USING (auth.uid() = user_id);

-- Function that scans trialing clients and creates trial notifications.
CREATE OR REPLACE FUNCTION public.process_trial_notifications()
RETURNS TABLE(client_id uuid, kind text, user_id uuid, email text, hotel_name text, trial_ends_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  WITH targets AS (
    SELECT
      c.id AS client_id,
      c.user_id,
      c.email,
      c.hotel_name,
      c.trial_ends_at,
      CASE
        WHEN c.trial_ends_at <= now() THEN 'trial_expired'
        WHEN c.trial_ends_at <= now() + interval '2 days' THEN 'trial_2_days'
        ELSE NULL
      END AS kind
    FROM public.clients c
    WHERE c.status = 'trialing'
      AND c.trial_ends_at IS NOT NULL
      AND c.user_id IS NOT NULL
      AND c.trial_ends_at <= now() + interval '2 days'
  ),
  inserted AS (
    INSERT INTO public.notifications (client_id, user_id, kind, title, body, link)
    SELECT
      t.client_id,
      t.user_id,
      t.kind,
      CASE t.kind
        WHEN 'trial_expired' THEN 'Your free trial has expired'
        ELSE 'Your free trial ends soon'
      END,
      CASE t.kind
        WHEN 'trial_expired' THEN 'Upgrade now to keep creating and editing data.'
        ELSE 'You have 2 days left. Upgrade to keep full access without interruption.'
      END,
      '/hotel/subscription'
    FROM targets t
    WHERE t.kind IS NOT NULL
    ON CONFLICT (client_id, kind) WHERE kind IN ('trial_2_days', 'trial_expired') DO NOTHING
    RETURNING notifications.client_id, notifications.kind, notifications.user_id
  )
  SELECT i.client_id, i.kind, i.user_id, t.email, t.hotel_name, t.trial_ends_at
  FROM inserted i
  JOIN targets t ON t.client_id = i.client_id AND t.kind = i.kind;
END;
$$;

-- Platform setting toggle for optional email
INSERT INTO public.platform_settings (key, value)
VALUES ('trial_email_notifications_enabled', 'false'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- Schedule daily processing at 09:00 UTC
SELECT cron.schedule(
  'process-trial-notifications-daily',
  '0 9 * * *',
  $$ SELECT public.process_trial_notifications(); $$
);
