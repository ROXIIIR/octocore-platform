
-- Enums
CREATE TYPE public.inbox_platform AS ENUM ('whatsapp', 'facebook', 'instagram', 'tiktok', 'email', 'other');
CREATE TYPE public.inbox_conv_status AS ENUM ('open', 'pending', 'resolved');
CREATE TYPE public.inbox_msg_direction AS ENUM ('inbound', 'outbound');
CREATE TYPE public.inbox_msg_status AS ENUM ('queued', 'sent', 'delivered', 'read', 'failed');

-- Conversations
CREATE TABLE public.inbox_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL,
  platform inbox_platform NOT NULL DEFAULT 'whatsapp',
  external_id text,
  contact_name text NOT NULL DEFAULT '',
  contact_handle text,
  contact_phone text,
  contact_email text,
  contact_avatar_url text,
  guest_id uuid,
  assigned_to_user_id uuid,
  status inbox_conv_status NOT NULL DEFAULT 'open',
  unread_count integer NOT NULL DEFAULT 0,
  last_message_preview text NOT NULL DEFAULT '',
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_inbox_conv_client ON public.inbox_conversations(client_id, last_message_at DESC);
CREATE INDEX idx_inbox_conv_platform ON public.inbox_conversations(client_id, platform);

ALTER TABLE public.inbox_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners view their conversations" ON public.inbox_conversations FOR SELECT TO authenticated
USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Owners insert their conversations" ON public.inbox_conversations FOR INSERT TO authenticated
WITH CHECK (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Owners update their conversations" ON public.inbox_conversations FOR UPDATE TO authenticated
USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Owners delete their conversations" ON public.inbox_conversations FOR DELETE TO authenticated
USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Admins view all conversations" ON public.inbox_conversations FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_inbox_conv_updated BEFORE UPDATE ON public.inbox_conversations
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Messages
CREATE TABLE public.inbox_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.inbox_conversations(id) ON DELETE CASCADE,
  client_id uuid NOT NULL,
  direction inbox_msg_direction NOT NULL,
  body text NOT NULL DEFAULT '',
  attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  sender_name text NOT NULL DEFAULT '',
  sender_user_id uuid,
  status inbox_msg_status NOT NULL DEFAULT 'sent',
  external_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_inbox_msg_conv ON public.inbox_messages(conversation_id, created_at);

ALTER TABLE public.inbox_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners view their messages" ON public.inbox_messages FOR SELECT TO authenticated
USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Owners insert their messages" ON public.inbox_messages FOR INSERT TO authenticated
WITH CHECK (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Owners update their messages" ON public.inbox_messages FOR UPDATE TO authenticated
USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Owners delete their messages" ON public.inbox_messages FOR DELETE TO authenticated
USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Admins view all messages" ON public.inbox_messages FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Internal notes
CREATE TABLE public.inbox_internal_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.inbox_conversations(id) ON DELETE CASCADE,
  client_id uuid NOT NULL,
  author_user_id uuid,
  author_name text NOT NULL DEFAULT '',
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_inbox_notes_conv ON public.inbox_internal_notes(conversation_id, created_at);

ALTER TABLE public.inbox_internal_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners view their notes" ON public.inbox_internal_notes FOR SELECT TO authenticated
USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Owners insert their notes" ON public.inbox_internal_notes FOR INSERT TO authenticated
WITH CHECK (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Owners delete their notes" ON public.inbox_internal_notes FOR DELETE TO authenticated
USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Admins view all notes" ON public.inbox_internal_notes FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.inbox_conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.inbox_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.inbox_internal_notes;
ALTER TABLE public.inbox_conversations REPLICA IDENTITY FULL;
ALTER TABLE public.inbox_messages REPLICA IDENTITY FULL;
ALTER TABLE public.inbox_internal_notes REPLICA IDENTITY FULL;
