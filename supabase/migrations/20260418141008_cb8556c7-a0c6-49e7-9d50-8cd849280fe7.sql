-- Enum for lead status (reuse pattern from existing enums)
CREATE TYPE public.landing_lead_status AS ENUM ('new', 'contacted', 'converted', 'archived');

-- Enum for lead source
CREATE TYPE public.landing_lead_source AS ENUM ('chat', 'hero_cta', 'pricing_cta', 'case_study_cta', 'final_cta', 'nav_cta', 'footer_cta', 'other');

CREATE TABLE public.landing_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text,
  company text,
  interest text,
  source public.landing_lead_source NOT NULL DEFAULT 'other',
  conversation jsonb,
  status public.landing_lead_status NOT NULL DEFAULT 'new',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.landing_leads ENABLE ROW LEVEL SECURITY;

-- Public submission (anon + authenticated)
CREATE POLICY "Anyone can submit a landing lead"
  ON public.landing_leads FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Admin management
CREATE POLICY "Admins can view all landing leads"
  ON public.landing_leads FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update landing leads"
  ON public.landing_leads FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete landing leads"
  ON public.landing_leads FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- updated_at trigger
CREATE TRIGGER landing_leads_set_updated_at
  BEFORE UPDATE ON public.landing_leads
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Audit log trigger for new leads
CREATE OR REPLACE FUNCTION public.log_landing_lead_audit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.audit_logs (type, actor, target, action, status, metadata)
  VALUES (
    'conversion',
    COALESCE(NULLIF(NEW.name, ''), 'Anonymous visitor'),
    COALESCE(NULLIF(NEW.email, ''), 'no-email'),
    'Submitted lead via ' || NEW.source::text,
    'success',
    jsonb_build_object(
      'lead_id', NEW.id,
      'source', NEW.source,
      'company', NEW.company,
      'interest', NEW.interest
    )::text
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER landing_leads_audit_log
  AFTER INSERT ON public.landing_leads
  FOR EACH ROW
  EXECUTE FUNCTION public.log_landing_lead_audit();

-- Index for fast filtering
CREATE INDEX idx_landing_leads_status ON public.landing_leads(status);
CREATE INDEX idx_landing_leads_created_at ON public.landing_leads(created_at DESC);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.landing_leads;
ALTER TABLE public.landing_leads REPLICA IDENTITY FULL;