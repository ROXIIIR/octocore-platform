
DROP FUNCTION IF EXISTS public.process_trial_notifications();

CREATE OR REPLACE FUNCTION public.process_trial_notifications()
RETURNS TABLE(out_client_id uuid, out_kind text, out_user_id uuid, out_email text, out_hotel_name text, out_trial_ends_at timestamptz)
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

REVOKE EXECUTE ON FUNCTION public.process_trial_notifications() FROM PUBLIC, anon, authenticated;
