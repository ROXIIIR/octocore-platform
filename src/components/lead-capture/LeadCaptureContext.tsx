import { createContext, useCallback, useContext, useState, ReactNode } from "react";
import { LeadCaptureModal } from "./LeadCaptureModal";

export type LeadSource =
  | "chat"
  | "hero_cta"
  | "pricing_cta"
  | "case_study_cta"
  | "final_cta"
  | "nav_cta"
  | "footer_cta"
  | "other";

export type LeadConversation = Array<{ role: "user" | "assistant"; content: string }>;

type OpenOptions = {
  source: LeadSource;
  prefilledInterest?: string;
  conversation?: LeadConversation;
};

type LeadCaptureContextValue = {
  openLeadModal: (opts: OpenOptions) => void;
};

const LeadCaptureContext = createContext<LeadCaptureContextValue | null>(null);

export function useLeadCapture() {
  const ctx = useContext(LeadCaptureContext);
  if (!ctx) throw new Error("useLeadCapture must be used inside <LeadCaptureProvider>");
  return ctx;
}

export function LeadCaptureProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [opts, setOpts] = useState<OpenOptions>({ source: "other" });

  const openLeadModal = useCallback((next: OpenOptions) => {
    setOpts(next);
    setOpen(true);
  }, []);

  return (
    <LeadCaptureContext.Provider value={{ openLeadModal }}>
      {children}
      <LeadCaptureModal
        open={open}
        onOpenChange={setOpen}
        source={opts.source}
        prefilledInterest={opts.prefilledInterest}
        conversation={opts.conversation}
      />
    </LeadCaptureContext.Provider>
  );
}
