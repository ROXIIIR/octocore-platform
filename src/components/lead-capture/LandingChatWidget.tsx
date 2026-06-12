import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import { MessageSquare, X, Send, Sparkles, Loader2, CheckCircle2 } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { LeadConversation } from "./LeadCaptureContext";

type Msg = { role: "user" | "assistant"; content: string };
type LeadStep = "idle" | "name" | "email" | "phone" | "company" | "interest" | "submitting" | "done";

const SUGGEST_TAG = "[SUGGEST_DEMO]";
const NUDGE_DISMISS_KEY = "octocore_chat_nudge_dismissed";

const emailSchema = z.string().trim().email().max(200);
const nameSchema = z.string().trim().min(2).max(120);

export function LandingChatWidget() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [showNudge, setShowNudge] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [demoSuggested, setDemoSuggested] = useState(false);
  const [leadStep, setLeadStep] = useState<LeadStep>("idle");
  const [lead, setLead] = useState({ name: "", email: "", phone: "", company: "", interest: "" });
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Show nudge after 10s on first session visit
  useEffect(() => {
    const dismissed = sessionStorage.getItem(NUDGE_DISMISS_KEY) === "1";
    if (dismissed || open) return;
    const timer = window.setTimeout(() => setShowNudge(true), 10000);
    return () => window.clearTimeout(timer);
  }, [open]);

  // Auto-scroll on new messages
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, streaming, leadStep]);

  // Refocus input when step changes
  useEffect(() => {
    if (leadStep !== "idle" && leadStep !== "submitting" && leadStep !== "done") {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [leadStep]);

  // Seed greeting when first opened
  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([{
        role: "assistant",
        content: t("chatbot.greeting", "Hi! I'm Octi, your OctoCore guide. Ask me anything about pricing, the AI receptionist, or what setup looks like for your property."),
      }]);
    }
  }, [open, messages.length, t]);

  const dismissNudge = () => {
    setShowNudge(false);
    sessionStorage.setItem(NUDGE_DISMISS_KEY, "1");
  };

  const openChat = () => {
    setOpen(true);
    dismissNudge();
  };

  const pushAssistant = (content: string) => setMessages(prev => [...prev, { role: "assistant", content }]);
  const pushUser = (content: string) => setMessages(prev => [...prev, { role: "user", content }]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;
    const userMsg: Msg = { role: "user", content: trimmed };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setStreaming(true);

    let assistantSoFar = "";
    const upsert = (chunk: string) => {
      assistantSoFar += chunk;
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant" && prev.length > next.length) {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar.replace(SUGGEST_TAG, "").trim() } : m));
        }
        return [...prev, { role: "assistant", content: assistantSoFar.replace(SUGGEST_TAG, "").trim() }];
      });
    };

    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/landing-chat`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: next.map(m => ({ role: m.role, content: m.content })) }),
      });

      if (!resp.ok) {
        if (resp.status === 429) upsert(t("chatbot.rateLimit", "I'm getting a lot of questions right now. Please try again in a moment."));
        else if (resp.status === 402) upsert(t("chatbot.noCredits", "Sorry, I'm temporarily unavailable. Please use the Request Demo button below."));
        else upsert(t("chatbot.error", "Sorry, something went wrong. Please try the Request Demo button."));
        setStreaming(false);
        return;
      }
      if (!resp.body) { setStreaming(false); return; }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let done = false;
      while (!done) {
        const { done: rDone, value } = await reader.read();
        if (rDone) break;
        buffer += decoder.decode(value, { stream: true });

        let idx: number;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line || line.startsWith(":")) continue;
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") { done = true; break; }
          try {
            const parsed = JSON.parse(json);
            const delta = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (delta) upsert(delta);
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }

      if (assistantSoFar.includes(SUGGEST_TAG)) setDemoSuggested(true);
    } catch (e) {
      console.error("Chat stream error:", e);
      upsert(t("chatbot.error", "Sorry, something went wrong. Please try the Request Demo button."));
    } finally {
      setStreaming(false);
    }
  };

  const handleQuickReply = (q: string) => sendMessage(q);

  const startLeadFlow = () => {
    pushAssistant(t("chatbot.lead.start", "Awesome — I'll set that up. First, what's your **full name**?"));
    setLeadStep("name");
  };

  const submitLead = async (finalLead: typeof lead) => {
    setLeadStep("submitting");
    const conversation: LeadConversation = messages.map(m => ({ role: m.role, content: m.content }));
    const lastUser = [...messages].reverse().find(m => m.role === "user");
    try {
      const { error } = await supabase.functions.invoke("landing-lead-submit", {
        body: {
          name: finalLead.name,
          email: finalLead.email,
          phone: finalLead.phone || undefined,
          company: finalLead.company || undefined,
          interest: finalLead.interest || lastUser?.content?.slice(0, 300) || undefined,
          source: "chat",
          conversation,
        },
      });
      if (error) throw error;
      pushAssistant(t("chatbot.lead.done", "🎉 Got it! Our team will reach out within one business day at **{{email}}**. In the meantime, feel free to keep asking me anything.", { email: finalLead.email }));
      setLeadStep("done");
      toast.success(t("leadCapture.successToast", "Thanks! We'll be in touch shortly."));
    } catch (err) {
      console.error("Lead submit failed:", err);
      pushAssistant(t("chatbot.lead.error", "Something went wrong saving your details. Could you try again?"));
      setLeadStep("interest");
    }
  };

  const handleLeadInput = (raw: string) => {
    const value = raw.trim();
    setInput("");
    if (leadStep === "name") {
      const parsed = nameSchema.safeParse(value);
      if (!parsed.success) { pushAssistant(t("chatbot.lead.invalidName", "Please share a name with at least 2 characters.")); return; }
      pushUser(value);
      setLead(l => ({ ...l, name: value }));
      pushAssistant(t("chatbot.lead.askEmail", "Thanks, **{{name}}**! What's the best **email** to reach you?", { name: value }));
      setLeadStep("email");
    } else if (leadStep === "email") {
      const parsed = emailSchema.safeParse(value);
      if (!parsed.success) { pushAssistant(t("chatbot.lead.invalidEmail", "That doesn't look like a valid email. Mind trying again?")); return; }
      pushUser(value);
      setLead(l => ({ ...l, email: value }));
      pushAssistant(t("chatbot.lead.askPhone", "Got it. What's a **phone or WhatsApp** number? (Type *skip* if you'd rather not.)"));
      setLeadStep("phone");
    } else if (leadStep === "phone") {
      const skip = /^skip$/i.test(value);
      pushUser(skip ? t("chatbot.lead.skip", "Skip") : value);
      setLead(l => ({ ...l, phone: skip ? "" : value }));
      pushAssistant(t("chatbot.lead.askCompany", "Which **hotel or company** are you with? (Type *skip* to skip.)"));
      setLeadStep("company");
    } else if (leadStep === "company") {
      const skip = /^skip$/i.test(value);
      pushUser(skip ? t("chatbot.lead.skip", "Skip") : value);
      setLead(l => ({ ...l, company: skip ? "" : value }));
      pushAssistant(t("chatbot.lead.askInterest", "Last one — what are you most **interested in**? (e.g. AI receptionist, micro-page, central inbox. Type *skip* to skip.)"));
      setLeadStep("interest");
    } else if (leadStep === "interest") {
      const skip = /^skip$/i.test(value);
      pushUser(skip ? t("chatbot.lead.skip", "Skip") : value);
      const finalLead = { ...lead, interest: skip ? "" : value };
      setLead(finalLead);
      submitLead(finalLead);
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (leadStep !== "idle" && leadStep !== "done" && leadStep !== "submitting") {
      handleLeadInput(input);
    } else {
      sendMessage(input);
    }
  };

  const quickReplies = [
    t("chatbot.q.pricing", "How much does it cost?"),
    t("chatbot.q.ai", "How does the AI receptionist work?"),
    t("chatbot.q.setup", "How fast can I get set up?"),
  ];

  const placeholder = (() => {
    switch (leadStep) {
      case "name": return t("chatbot.lead.phName", "Your full name");
      case "email": return t("chatbot.lead.phEmail", "you@hotel.com");
      case "phone": return t("chatbot.lead.phPhone", "+40 712 345 678 or 'skip'");
      case "company": return t("chatbot.lead.phCompany", "Your hotel or 'skip'");
      case "interest": return t("chatbot.lead.phInterest", "What you're interested in or 'skip'");
      case "submitting": return t("chatbot.lead.sending", "Sending your details...");
      default: return t("chatbot.inputPh", "Ask anything...");
    }
  })();

  const inputDisabled = streaming || leadStep === "submitting";
  const showCTA = leadStep === "idle" && (demoSuggested || messages.filter(m => m.role === "user").length >= 3);

  return (
    <>
      {/* Nudge tooltip */}
      <AnimatePresence>
        {showNudge && !open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-24 right-6 z-[60] max-w-[260px]"
          >
            <div className="relative rounded-2xl bg-[hsl(220_25%_10%)] border border-[hsl(220_15%_22%)] p-4 pr-9 shadow-xl text-sm text-white">
              <button
                onClick={dismissNudge}
                aria-label="Dismiss"
                className="absolute top-2 right-2 p-1 rounded-md text-muted-foreground hover:bg-white/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
              <div className="flex items-start gap-2">
                <Sparkles className="h-4 w-4 text-hotel-orange mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">{t("chatbot.nudgeTitle", "Need help?")}</p>
                  <p className="text-muted-foreground mt-0.5">{t("chatbot.nudgeBody", "Ask me anything about OctoCore — I'm here 24/7.")}</p>
                  <button onClick={openChat} className="mt-2 text-hotel-orange font-medium hover:underline">
                    {t("chatbot.startChat", "Start chat →")}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating bubble */}
      <button
        onClick={() => (open ? setOpen(false) : openChat())}
        aria-label={open ? "Close chat" : "Open chat"}
        className={cn(
          "fixed bottom-6 right-6 z-[60] h-14 w-14 rounded-full shadow-lg flex items-center justify-center",
          "bg-gradient-orange text-white transition-transform hover:scale-105",
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.div key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <X className="h-6 w-6" />
            </motion.div>
          ) : (
            <motion.div key="msg" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <MessageSquare className="h-6 w-6" />
            </motion.div>
          )}
        </AnimatePresence>
      </button>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 right-4 sm:right-6 z-[59] w-[calc(100vw-2rem)] sm:w-[400px] max-w-[400px] h-[560px] max-h-[calc(100vh-7rem)] rounded-2xl bg-[hsl(220_25%_8%)] border border-[hsl(220_15%_18%)] shadow-2xl flex flex-col overflow-hidden text-white"
          >
            {/* Header */}
            <div className="p-4 border-b border-[hsl(220_15%_18%)] bg-gradient-to-r from-[hsl(25_95%_53%/0.15)] to-[hsl(265_70%_50%/0.15)]">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-gradient-orange flex items-center justify-center font-bold text-white">O</div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold font-display">{t("chatbot.title", "Octi Assistant")}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />
                    {t("chatbot.online", "Online · replies in seconds")}
                  </p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m, i) => (
                <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                  <div className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm",
                    m.role === "user"
                      ? "bg-gradient-orange text-white rounded-br-sm"
                      : "bg-[hsl(220_20%_14%)] text-[hsl(220_10%_85%)] rounded-bl-sm",
                  )}>
                    {m.role === "assistant" ? (
                      <div className="prose prose-sm prose-invert max-w-none [&_p]:my-1 [&_ul]:my-1 [&_li]:my-0">
                        <ReactMarkdown>{m.content || "…"}</ReactMarkdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    )}
                  </div>
                </div>
              ))}
              {(streaming || leadStep === "submitting") && messages[messages.length - 1]?.role === "user" && (
                <div className="flex justify-start">
                  <div className="bg-[hsl(220_20%_14%)] rounded-2xl rounded-bl-sm px-3.5 py-2.5">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  </div>
                </div>
              )}

              {/* Quick replies (only when no user msg yet, no lead flow) */}
              {leadStep === "idle" && messages.filter(m => m.role === "user").length === 0 && !streaming && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {quickReplies.map(q => (
                    <button
                      key={q}
                      onClick={() => handleQuickReply(q)}
                      className="text-xs px-3 py-1.5 rounded-full border border-[hsl(220_15%_22%)] bg-[hsl(220_20%_12%)] hover:bg-[hsl(220_20%_16%)] text-[hsl(220_10%_75%)] transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {/* Inline demo CTA — starts in-chat lead flow */}
              {showCTA && (
                <div className="rounded-xl border border-hotel-orange/40 bg-gradient-to-r from-[hsl(25_95%_53%/0.12)] to-[hsl(265_70%_50%/0.12)] p-3 mt-2">
                  <p className="text-sm font-medium mb-2">{t("chatbot.ctaTitle", "Ready to see OctoCore live?")}</p>
                  <Button onClick={startLeadFlow} size="sm" className="w-full bg-gradient-orange hover:opacity-90 text-white">
                    {t("chatbot.ctaButton", "Request a personalized demo")}
                  </Button>
                </div>
              )}

              {leadStep === "done" && (
                <div className="flex items-center gap-2 text-xs text-green-400 pt-1">
                  <CheckCircle2 className="h-4 w-4" />
                  {t("chatbot.lead.savedHint", "Your details were saved.")}
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={handleSubmitForm}
              className="p-3 border-t border-[hsl(220_15%_18%)] flex gap-2 bg-[hsl(220_25%_7%)]"
            >
              <input
                ref={inputRef}
                type={leadStep === "email" ? "email" : "text"}
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder={placeholder}
                className="flex-1 bg-[hsl(220_20%_12%)] border border-[hsl(220_15%_22%)] rounded-full px-4 py-2 text-sm text-white placeholder:text-muted-foreground focus:outline-none focus:border-hotel-orange"
                disabled={inputDisabled}
              />
              <button
                type="submit"
                disabled={!input.trim() || inputDisabled}
                className="h-10 w-10 rounded-full bg-gradient-orange text-white flex items-center justify-center disabled:opacity-40 hover:scale-105 transition-transform"
                aria-label="Send"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
