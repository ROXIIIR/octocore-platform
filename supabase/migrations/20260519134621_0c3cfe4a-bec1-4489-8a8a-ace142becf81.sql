-- Block creating new reservations when client is over the plan room limit
CREATE OR REPLACE FUNCTION public.enforce_reservation_within_room_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _count int; _limit int;
BEGIN
  SELECT COUNT(*) INTO _count FROM public.rooms WHERE client_id = NEW.client_id;
  SELECT public.client_room_limit(NEW.client_id) INTO _limit;
  IF _count > _limit THEN
    RAISE EXCEPTION 'Cannot create reservation: your hotel has % rooms but your current plan allows only %. Remove rooms or upgrade your plan to continue.', _count, _limit
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_reservation_room_limit ON public.reservations;
CREATE TRIGGER enforce_reservation_room_limit
BEFORE INSERT ON public.reservations
FOR EACH ROW EXECUTE FUNCTION public.enforce_reservation_within_room_limit();

-- Make sure room limit trigger is attached too (idempotent)
DROP TRIGGER IF EXISTS enforce_room_limit_trigger ON public.rooms;
CREATE TRIGGER enforce_room_limit_trigger
BEFORE INSERT ON public.rooms
FOR EACH ROW EXECUTE FUNCTION public.enforce_room_limit();