-- Create new enum with desired values
CREATE TYPE public.room_type_new AS ENUM ('single', 'double', 'twin', 'triple', 'quadruple', 'apartment');

-- Drop default to allow type change
ALTER TABLE public.rooms ALTER COLUMN type DROP DEFAULT;

-- Convert column with mapping for old values
ALTER TABLE public.rooms
  ALTER COLUMN type TYPE public.room_type_new
  USING (
    CASE type::text
      WHEN 'single' THEN 'single'
      WHEN 'double' THEN 'double'
      WHEN 'twin' THEN 'twin'
      WHEN 'suite' THEN 'apartment'
      WHEN 'deluxe' THEN 'apartment'
      WHEN 'family' THEN 'quadruple'
      WHEN 'penthouse' THEN 'apartment'
      ELSE 'double'
    END
  )::public.room_type_new;

-- Drop old enum and rename new one
DROP TYPE public.room_type;
ALTER TYPE public.room_type_new RENAME TO room_type;

-- Restore default
ALTER TABLE public.rooms ALTER COLUMN type SET DEFAULT 'double'::public.room_type;