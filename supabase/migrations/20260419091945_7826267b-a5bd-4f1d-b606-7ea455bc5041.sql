-- Per-date pricing & availability overrides for rooms
CREATE TABLE public.room_pricing (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  price NUMERIC NOT NULL DEFAULT 0,
  is_blocked BOOLEAN NOT NULL DEFAULT false,
  min_stay INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (room_id, date)
);

CREATE INDEX idx_room_pricing_room_date ON public.room_pricing(room_id, date);
CREATE INDEX idx_room_pricing_client ON public.room_pricing(client_id);

ALTER TABLE public.room_pricing ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Hotel owners can view their room pricing"
  ON public.room_pricing FOR SELECT TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));

CREATE POLICY "Hotel owners can insert their room pricing"
  ON public.room_pricing FOR INSERT TO authenticated
  WITH CHECK (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));

CREATE POLICY "Hotel owners can update their room pricing"
  ON public.room_pricing FOR UPDATE TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));

CREATE POLICY "Hotel owners can delete their room pricing"
  ON public.room_pricing FOR DELETE TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));

CREATE POLICY "Admins can view all room pricing"
  ON public.room_pricing FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_room_pricing_updated_at
  BEFORE UPDATE ON public.room_pricing
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();