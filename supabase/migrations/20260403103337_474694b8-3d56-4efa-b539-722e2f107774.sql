CREATE TABLE public.hotel_settings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  key text NOT NULL,
  value text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (client_id, key)
);

ALTER TABLE public.hotel_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Hotel owners can view their settings"
ON public.hotel_settings FOR SELECT TO authenticated
USING (client_id IN (SELECT id FROM clients WHERE user_id = auth.uid()));

CREATE POLICY "Hotel owners can insert their settings"
ON public.hotel_settings FOR INSERT TO authenticated
WITH CHECK (client_id IN (SELECT id FROM clients WHERE user_id = auth.uid()));

CREATE POLICY "Hotel owners can update their settings"
ON public.hotel_settings FOR UPDATE TO authenticated
USING (client_id IN (SELECT id FROM clients WHERE user_id = auth.uid()));

CREATE POLICY "Admins can view all settings"
ON public.hotel_settings FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_hotel_settings_updated_at
BEFORE UPDATE ON public.hotel_settings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();