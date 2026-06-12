-- 1. Add new enum values (must be committed before they can be used)
ALTER TYPE public.message_channel ADD VALUE IF NOT EXISTS 'ai_bot';
ALTER TYPE public.message_channel ADD VALUE IF NOT EXISTS 'manual';