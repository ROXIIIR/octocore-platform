-- 1. Add trial_ends_at to clients
ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS trial_ends_at timestamptz;

-- 2. Update self-registration trigger to set a 7-day trial
CREATE OR REPLACE FUNCTION public.handle_new_user_client()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.clients (user_id, hotel_name, owner_name, email, status, plan, trial_ends_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'hotel_name', 'My Hotel'),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    'trialing',
    'starter',
    now() + interval '7 days'
  );

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'hotel_owner')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

-- 3. Ensure trigger is attached on auth.users (idempotent)
DROP TRIGGER IF EXISTS on_auth_user_created_client ON auth.users;
CREATE TRIGGER on_auth_user_created_client
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_client();

-- 4. Helper: is a client allowed to write right now?
CREATE OR REPLACE FUNCTION public.client_can_write(_client_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN _client_id IS NULL THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.clients
      WHERE id = _client_id
        AND status <> 'suspended'
        AND (
          status <> 'trialing'
          OR trial_ends_at IS NULL
          OR trial_ends_at > now()
        )
    )
  END
$$;

-- 5. Enforcement trigger fn — blocks writes for expired trials / suspended accounts.
--    Admins bypass via has_role.
CREATE OR REPLACE FUNCTION public.enforce_trial_active()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _client_id uuid;
  _status public.client_status;
  _ends timestamptz;
BEGIN
  -- Admins always allowed
  IF public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  _client_id := COALESCE(NEW.client_id, OLD.client_id);
  IF _client_id IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  SELECT status, trial_ends_at INTO _status, _ends
  FROM public.clients WHERE id = _client_id;

  IF _status = 'suspended' THEN
    RAISE EXCEPTION 'Account suspended. Contact support to restore access.'
      USING ERRCODE = 'check_violation';
  END IF;

  IF _status = 'trialing' AND _ends IS NOT NULL AND _ends < now() THEN
    RAISE EXCEPTION 'Your free trial has expired. Please upgrade your subscription to continue.'
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

-- 6. Attach enforcement triggers to all tenant-owned writable tables
DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'reservations','rooms','room_pricing','guests','hotel_settings',
    'marketing_campaigns','marketing_campaign_sends',
    'micro_pages','micro_page_leads',
    'inbox_conversations','inbox_messages','inbox_internal_notes',
    'messages'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_enforce_trial_active ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER trg_enforce_trial_active
       BEFORE INSERT OR UPDATE OR DELETE ON public.%I
       FOR EACH ROW EXECUTE FUNCTION public.enforce_trial_active()', t);
  END LOOP;
END $$;

-- 7. Backfill: mark existing "Vila Cochilia" (any old trialing client) as active.
--    Keeps current plan, clears trial_ends_at since they're now paid/comped.
UPDATE public.clients
SET status = 'active', trial_ends_at = NULL
WHERE status = 'trialing' AND created_at < now() - interval '7 days';

-- 8. Admin RPC: extend trial by N days (creates one if none exists)
CREATE OR REPLACE FUNCTION public.admin_extend_trial(_client_id uuid, _days integer)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _new_ends timestamptz;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Only admins can extend trials' USING ERRCODE = '42501';
  END IF;
  IF _days IS NULL OR _days <= 0 OR _days > 365 THEN
    RAISE EXCEPTION 'Days must be between 1 and 365' USING ERRCODE = '22023';
  END IF;

  UPDATE public.clients
  SET
    status = 'trialing',
    trial_ends_at = GREATEST(COALESCE(trial_ends_at, now()), now()) + (_days || ' days')::interval,
    updated_at = now()
  WHERE id = _client_id
  RETURNING trial_ends_at INTO _new_ends;

  IF _new_ends IS NULL THEN
    RAISE EXCEPTION 'Client not found' USING ERRCODE = 'P0002';
  END IF;

  RETURN _new_ends;
END;
$$;

-- 9. Admin RPC: change a client's plan
CREATE OR REPLACE FUNCTION public.admin_change_plan(_client_id uuid, _plan public.client_plan)
RETURNS public.client_plan
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Only admins can change plans' USING ERRCODE = '42501';
  END IF;

  UPDATE public.clients
  SET plan = _plan, updated_at = now()
  WHERE id = _client_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Client not found' USING ERRCODE = 'P0002';
  END IF;

  RETURN _plan;
END;
$$;