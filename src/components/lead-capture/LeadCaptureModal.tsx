import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { toast } from "sonner";
import { CheckCircle2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import type { LeadConversation, LeadSource } from "./LeadCaptureContext";

const schema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(120),
  email: z.string().trim().email("Invalid email").max(200),
  phone: z.string().trim().max(60).optional().or(z.literal("")),
  company: z.string().trim().max(200).optional().or(z.literal("")),
  interest: z.string().trim().max(1000).optional().or(z.literal("")),
});

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  source: LeadSource;
  prefilledInterest?: string;
  conversation?: LeadConversation;
};

export function LeadCaptureModal({ open, onOpenChange, source, prefilledInterest, conversation }: Props) {
  const { t } = useTranslation();
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", company: "", interest: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});

  useEffect(() => {
    if (open) {
      setDone(false);
      setErrors({});
      setForm(f => ({ ...f, interest: prefilledInterest ?? f.interest }));
    }
  }, [open, prefilledInterest]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const fieldErrors: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const k = issue.path[0] as keyof typeof form;
        fieldErrors[k] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const { error } = await supabase.functions.invoke("landing-lead-submit", {
        body: { ...parsed.data, source, conversation: conversation ?? null },
      });
      if (error) throw error;
      setDone(true);
      toast.success(t("leadCapture.successToast", "Thanks! We'll be in touch shortly."));
      setForm({ name: "", email: "", phone: "", company: "", interest: "" });
    } catch (err) {
      console.error("Lead submit failed:", err);
      toast.error(t("leadCapture.errorToast", "Something went wrong. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-display">
            {done ? t("leadCapture.successTitle", "We've got your details") : t("leadCapture.title", "Request a Demo")}
          </DialogTitle>
          <DialogDescription>
            {done
              ? t("leadCapture.successDesc", "Our team will reach out within one business day.")
              : t("leadCapture.subtitle", "Tell us about you — we'll set up a personalized OctoCore walkthrough.")}
          </DialogDescription>
        </DialogHeader>

        {done ? (
          <div className="flex flex-col items-center text-center py-6 gap-4">
            <div className="h-14 w-14 rounded-full bg-gradient-orange flex items-center justify-center">
              <CheckCircle2 className="h-7 w-7 text-white" />
            </div>
            <p className="text-sm text-muted-foreground">
              {t("leadCapture.successHint", "Meanwhile, feel free to keep exploring the page.")}
            </p>
            <Button variant="outline" className="mt-2" onClick={() => onOpenChange(false)}>
              {t("common.close", "Close")}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 mt-1">
            <div className="space-y-1.5">
              <Label htmlFor="lead-name">{t("leadCapture.name", "Full name")} *</Label>
              <Input id="lead-name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder={t("leadCapture.namePh", "Maria Popescu")} />
              {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="lead-email">{t("leadCapture.email", "Email")} *</Label>
                <Input id="lead-email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@hotel.com" />
                {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lead-phone">{t("leadCapture.phone", "Phone")}</Label>
                <Input id="lead-phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+40 712 345 678" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lead-company">{t("leadCapture.company", "Hotel / Company")}</Label>
              <Input id="lead-company" value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} placeholder={t("leadCapture.companyPh", "Vila Cochilia")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lead-interest">{t("leadCapture.interest", "What are you interested in?")}</Label>
              <Textarea
                id="lead-interest"
                rows={3}
                value={form.interest}
                onChange={e => setForm({ ...form, interest: e.target.value })}
                placeholder={t("leadCapture.interestPh", "e.g. AI receptionist, micro-page, central inbox...")}
              />
            </div>
            <Button type="submit" disabled={submitting} className="w-full bg-gradient-orange hover:opacity-90 text-white h-11">
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {submitting ? t("leadCapture.sending", "Sending...") : t("leadCapture.submit", "Request Demo")}
            </Button>
            <p className="text-[11px] text-muted-foreground text-center pt-1">
              {t("leadCapture.privacy", "By submitting, you agree we may contact you about OctoCore.")}
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
