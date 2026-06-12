
-- Create enums
CREATE TYPE public.micro_page_status AS ENUM ('draft', 'published');
CREATE TYPE public.lead_status AS ENUM ('new', 'contacted', 'converted');
CREATE TYPE public.lead_source AS ENUM ('chat', 'form', 'whatsapp');

-- Micro pages table
CREATE TABLE public.micro_pages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  custom_path TEXT NOT NULL,
  status public.micro_page_status NOT NULL DEFAULT 'draft',
  sections JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_knowledge JSONB NOT NULL DEFAULT '{}'::jsonb,
  ai_settings JSONB NOT NULL DEFAULT '{"tone":"friendly","style":"detailed","sales_intent":"medium"}'::jsonb,
  reservation_config JSONB NOT NULL DEFAULT '{"fields":["name","email","phone","dates","guests","notes"],"required":["name","email","dates"],"confirmation_message":"Thank you! We will confirm your request shortly."}'::jsonb,
  whatsapp_number TEXT,
  published_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT micro_pages_custom_path_unique UNIQUE (custom_path),
  CONSTRAINT micro_pages_client_unique UNIQUE (client_id)
);

-- Leads table
CREATE TABLE public.micro_page_leads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  micro_page_id UUID NOT NULL REFERENCES public.micro_pages(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  email TEXT,
  phone TEXT,
  check_in DATE,
  check_out DATE,
  guests INTEGER,
  notes TEXT,
  source public.lead_source NOT NULL DEFAULT 'form',
  status public.lead_status NOT NULL DEFAULT 'new',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Chat conversations table
CREATE TABLE public.micro_page_conversations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  micro_page_id UUID NOT NULL REFERENCES public.micro_pages(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Triggers for updated_at
CREATE TRIGGER update_micro_pages_updated_at BEFORE UPDATE ON public.micro_pages FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_micro_page_leads_updated_at BEFORE UPDATE ON public.micro_page_leads FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_micro_page_conversations_updated_at BEFORE UPDATE ON public.micro_page_conversations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable RLS
ALTER TABLE public.micro_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.micro_page_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.micro_page_conversations ENABLE ROW LEVEL SECURITY;

-- micro_pages policies
CREATE POLICY "Hotel owners can view their micro page" ON public.micro_pages FOR SELECT TO authenticated USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Hotel owners can insert their micro page" ON public.micro_pages FOR INSERT TO authenticated WITH CHECK (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Hotel owners can update their micro page" ON public.micro_pages FOR UPDATE TO authenticated USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Hotel owners can delete their micro page" ON public.micro_pages FOR DELETE TO authenticated USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Admins can view all micro pages" ON public.micro_pages FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Public can view published micro pages" ON public.micro_pages FOR SELECT TO anon USING (status = 'published');

-- micro_page_leads policies
CREATE POLICY "Hotel owners can view their leads" ON public.micro_page_leads FOR SELECT TO authenticated USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Hotel owners can update their leads" ON public.micro_page_leads FOR UPDATE TO authenticated USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Hotel owners can delete their leads" ON public.micro_page_leads FOR DELETE TO authenticated USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));
CREATE POLICY "Admins can view all leads" ON public.micro_page_leads FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Public can submit leads" ON public.micro_page_leads FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Authenticated can submit leads" ON public.micro_page_leads FOR INSERT TO authenticated WITH CHECK (true);

-- micro_page_conversations policies
CREATE POLICY "Hotel owners can view their conversations" ON public.micro_page_conversations FOR SELECT TO authenticated USING (micro_page_id IN (SELECT id FROM public.micro_pages WHERE client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid())));
CREATE POLICY "Admins can view all conversations" ON public.micro_page_conversations FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Public can create conversations" ON public.micro_page_conversations FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Public can update conversations" ON public.micro_page_conversations FOR UPDATE TO anon USING (true);
CREATE POLICY "Authenticated can create conversations" ON public.micro_page_conversations FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update conversations" ON public.micro_page_conversations FOR UPDATE TO authenticated USING (true);

-- Index for fast path lookup
CREATE INDEX idx_micro_pages_custom_path ON public.micro_pages (custom_path);
CREATE INDEX idx_micro_page_leads_client_id ON public.micro_page_leads (client_id);
CREATE INDEX idx_micro_page_conversations_session ON public.micro_page_conversations (session_id);
