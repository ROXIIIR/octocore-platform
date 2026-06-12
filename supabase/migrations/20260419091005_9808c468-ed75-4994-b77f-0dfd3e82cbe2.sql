UPDATE public.reservations SET source = 'ai_bot'::public.message_channel
  WHERE source IN ('website', 'other');

UPDATE public.reservations SET source = 'manual'::public.message_channel
  WHERE source IN ('email', 'phone');

ALTER TABLE public.reservations
  ALTER COLUMN source SET DEFAULT 'manual'::public.message_channel;