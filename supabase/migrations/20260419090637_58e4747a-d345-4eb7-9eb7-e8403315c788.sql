ALTER TABLE public.reservations
  ADD COLUMN IF NOT EXISTS advance_amount numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS advance_paid boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS advance_reference text,
  ADD COLUMN IF NOT EXISTS advance_confirmed_at timestamp with time zone;