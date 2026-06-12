-- Enums
CREATE TYPE public.campaign_season AS ENUM ('summer','winter','easter','christmas','new_year','custom');
CREATE TYPE public.campaign_audience AS ENUM ('all','last_season','vip','inactive');
CREATE TYPE public.campaign_channel AS ENUM ('email','sms','whatsapp','push');
CREATE TYPE public.campaign_status AS ENUM ('draft','scheduled','sending','sent','cancelled');
CREATE TYPE public.campaign_send_status AS ENUM ('pending','sent','opened','clicked','converted','failed');

-- Campaigns
CREATE TABLE public.marketing_campaigns (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID NOT NULL,
  name TEXT NOT NULL,
  season campaign_season NOT NULL DEFAULT 'custom',
  audience campaign_audience NOT NULL DEFAULT 'all',
  channel campaign_channel NOT NULL DEFAULT 'email',
  subject TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  cta_label TEXT,
  cta_url TEXT,
  language TEXT NOT NULL DEFAULT 'ro',
  status campaign_status NOT NULL DEFAULT 'draft',
  scheduled_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  recipients_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.marketing_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Hotel owners can view their campaigns" ON public.marketing_campaigns
  FOR SELECT TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));

CREATE POLICY "Hotel owners can insert campaigns" ON public.marketing_campaigns
  FOR INSERT TO authenticated
  WITH CHECK (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));

CREATE POLICY "Hotel owners can update their campaigns" ON public.marketing_campaigns
  FOR UPDATE TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));

CREATE POLICY "Hotel owners can delete their campaigns" ON public.marketing_campaigns
  FOR DELETE TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));

CREATE POLICY "Admins can view all campaigns" ON public.marketing_campaigns
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_marketing_campaigns_updated_at
  BEFORE UPDATE ON public.marketing_campaigns
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Sends
CREATE TABLE public.marketing_campaign_sends (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id UUID NOT NULL,
  client_id UUID NOT NULL,
  guest_id UUID,
  recipient_email TEXT,
  recipient_phone TEXT,
  recipient_name TEXT NOT NULL DEFAULT '',
  status campaign_send_status NOT NULL DEFAULT 'pending',
  sent_at TIMESTAMPTZ,
  opened_at TIMESTAMPTZ,
  clicked_at TIMESTAMPTZ,
  converted_at TIMESTAMPTZ,
  reservation_id UUID,
  revenue NUMERIC NOT NULL DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_campaign_sends_campaign ON public.marketing_campaign_sends(campaign_id);
CREATE INDEX idx_campaign_sends_client ON public.marketing_campaign_sends(client_id);

ALTER TABLE public.marketing_campaign_sends ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Hotel owners view their sends" ON public.marketing_campaign_sends
  FOR SELECT TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));

CREATE POLICY "Hotel owners insert their sends" ON public.marketing_campaign_sends
  FOR INSERT TO authenticated
  WITH CHECK (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));

CREATE POLICY "Hotel owners update their sends" ON public.marketing_campaign_sends
  FOR UPDATE TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));

CREATE POLICY "Hotel owners delete their sends" ON public.marketing_campaign_sends
  FOR DELETE TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE user_id = auth.uid()));

CREATE POLICY "Admins view all sends" ON public.marketing_campaign_sends
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_marketing_campaign_sends_updated_at
  BEFORE UPDATE ON public.marketing_campaign_sends
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();