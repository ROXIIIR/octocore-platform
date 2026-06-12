CREATE OR REPLACE FUNCTION public.client_has_plan_feature(_client_id uuid, _feature text)
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE _plan text; _rank int; _required int;
BEGIN
  IF _client_id IS NULL OR _feature IS NULL THEN RETURN false; END IF;
  SELECT plan::text INTO _plan FROM public.clients WHERE id = _client_id;
  IF _plan IS NULL THEN RETURN false; END IF;
  _rank := CASE _plan WHEN 'starter' THEN 0 WHEN 'pro' THEN 1 WHEN 'business' THEN 2 ELSE -1 END;
  _required := CASE _feature
    WHEN 'dashboard' THEN 0 WHEN 'inbox' THEN 0 WHEN 'reservations' THEN 0
    WHEN 'calendar' THEN 0 WHEN 'rooms' THEN 0 WHEN 'guests' THEN 0
    WHEN 'reports' THEN 0 WHEN 'settings' THEN 0 WHEN 'subscription' THEN 0
    WHEN 'marketing' THEN 1 WHEN 'micro_page' THEN 1 WHEN 'advanced_reports' THEN 1
    WHEN 'api_access' THEN 2 ELSE 99
  END;
  RETURN _rank >= _required;
END;
$$;

CREATE OR REPLACE FUNCTION public.user_has_plan_feature(_user_id uuid, _feature text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.client_has_plan_feature(
    (SELECT id FROM public.clients WHERE user_id = _user_id LIMIT 1),
    _feature
  )
$$;

CREATE OR REPLACE FUNCTION public.client_room_limit(_client_id uuid)
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT CASE (SELECT plan::text FROM public.clients WHERE id = _client_id)
    WHEN 'starter' THEN 10 WHEN 'pro' THEN 25 WHEN 'business' THEN 2147483647 ELSE 0
  END
$$;

CREATE OR REPLACE FUNCTION public.enforce_room_limit()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE _count int; _limit int;
BEGIN
  SELECT COUNT(*) INTO _count FROM public.rooms WHERE client_id = NEW.client_id;
  SELECT public.client_room_limit(NEW.client_id) INTO _limit;
  IF _count >= _limit THEN
    RAISE EXCEPTION 'Room limit reached (% of % rooms). Upgrade your plan to add more rooms.', _count, _limit
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_room_limit_trg ON public.rooms;
CREATE TRIGGER enforce_room_limit_trg
BEFORE INSERT ON public.rooms
FOR EACH ROW EXECUTE FUNCTION public.enforce_room_limit();

DROP POLICY IF EXISTS "Hotel owners can insert campaigns" ON public.marketing_campaigns;
CREATE POLICY "Hotel owners can insert campaigns"
ON public.marketing_campaigns FOR INSERT TO authenticated
WITH CHECK (
  client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid())
  AND public.client_has_plan_feature(client_id, 'marketing')
);

DROP POLICY IF EXISTS "Hotel owners can update their campaigns" ON public.marketing_campaigns;
CREATE POLICY "Hotel owners can update their campaigns"
ON public.marketing_campaigns FOR UPDATE TO authenticated
USING (
  client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid())
  AND public.client_has_plan_feature(client_id, 'marketing')
);

DROP POLICY IF EXISTS "Hotel owners insert their sends" ON public.marketing_campaign_sends;
CREATE POLICY "Hotel owners insert their sends"
ON public.marketing_campaign_sends FOR INSERT TO authenticated
WITH CHECK (
  client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid())
  AND public.client_has_plan_feature(client_id, 'marketing')
);

DROP POLICY IF EXISTS "Hotel owners can insert their micro page" ON public.micro_pages;
CREATE POLICY "Hotel owners can insert their micro page"
ON public.micro_pages FOR INSERT TO authenticated
WITH CHECK (
  client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid())
  AND public.client_has_plan_feature(client_id, 'micro_page')
);

DROP POLICY IF EXISTS "Hotel owners can update their micro page" ON public.micro_pages;
CREATE POLICY "Hotel owners can update their micro page"
ON public.micro_pages FOR UPDATE TO authenticated
USING (
  client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid())
  AND public.client_has_plan_feature(client_id, 'micro_page')
);

DROP POLICY IF EXISTS "Public can view published micro pages" ON public.micro_pages;
CREATE POLICY "Public can view published micro pages"
ON public.micro_pages FOR SELECT TO anon
USING (
  status = 'published'::micro_page_status
  AND public.client_has_plan_feature(client_id, 'micro_page')
);