
CREATE TYPE public.audit_log_type AS ENUM ('admin_action', 'subscription_change', 'auth_event', 'error', 'conversion');
CREATE TYPE public.audit_log_status AS ENUM ('success', 'warning', 'error');

CREATE TABLE public.audit_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  type audit_log_type NOT NULL,
  actor TEXT NOT NULL DEFAULT 'System',
  target TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  status audit_log_status NOT NULL DEFAULT 'success',
  metadata TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all audit logs"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can create audit logs"
  ON public.audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE INDEX idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_type ON public.audit_logs(type);
