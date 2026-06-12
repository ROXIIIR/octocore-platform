import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { MicroPageData, MicroPageSection } from "@/components/micro-page/types";
import { MessageCircle, X, Send, Phone, MapPin, Clock, Star, ChevronUp, ArrowRight } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

export default function PublicMicroPage() {
  const { customPath } = useParams<{ customPath: string }>();
  const [page, setPage] = useState<MicroPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!customPath) return;
    supabase
      .from("public_micro_pages" as any)
      .select("id, client_id, custom_path, status, sections, whatsapp_number, reservation_config, published_at")
      .eq("custom_path", customPath)
      .eq("status", "published")
      .maybeSingle()
      .then(({ data }) => {
        if (data) setPage(data as unknown as MicroPageData);
        else setNotFound(true);
        setLoading(false);
      });
  }, [customPath]);

  if (loading) return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
    </div>
  );

  if (notFound || !page) return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center text-white">
      <div className="text-center space-y-3">
        <h1 className="text-2xl font-bold">Page Not Found</h1>
        <p className="text-white/60">This page doesn't exist or hasn't been published yet.</p>
      </div>
    </div>
  );

  const sections = page.sections.filter(s => s.enabled);
  const hero = sections.find(s => s.id === "hero");
  const contact = sections.find(s => s.id === "contact");
  const reservationCta = sections.find(s => s.id === "reservation_cta");

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      {/* Hero */}
      {hero && <HeroSection section={hero} />}

      {/* Sections */}
      {sections.filter(s => !["hero", "ai_chat"].includes(s.id)).map(s => (
        <SectionRenderer key={s.id} section={s} page={page} />
      ))}

      {/* Sticky CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-40 p-3 bg-gradient-to-t from-[#0a0a0f] via-[#0a0a0f]/95 to-transparent pointer-events-none">
        <div className="pointer-events-auto max-w-lg mx-auto flex gap-2">
          <a href="#reservation" className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 px-4 rounded-xl text-center text-sm transition-colors">
            {reservationCta?.content?.cta_text || "Book Now"}
          </a>
          {page.whatsapp_number && (
            <a href={`https://wa.me/${page.whatsapp_number.replace(/[^0-9]/g, "")}`} target="_blank" rel="noopener noreferrer" className="bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-xl text-sm transition-colors flex items-center gap-1.5">
              <Phone className="h-4 w-4" /> WhatsApp
            </a>
          )}
        </div>
      </div>

      {/* AI Chat */}
      {sections.find(s => s.id === "ai_chat") && <ChatWidget page={page} />}

      {/* Reservation Form */}
      <ReservationForm page={page} />

      <div className="h-20" />
    </div>
  );
}

function HeroSection({ section }: { section: MicroPageSection }) {
  const { title, subtitle, cta_text, image_url } = section.content;
  return (
    <section className="relative min-h-[70vh] flex items-center justify-center px-4 py-20" style={image_url ? { backgroundImage: `linear-gradient(to bottom, rgba(10,10,15,0.6), rgba(10,10,15,0.9)), url(${image_url})`, backgroundSize: "cover", backgroundPosition: "center" } : {}}>
      <div className="text-center max-w-2xl mx-auto space-y-6">
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight">{title || "Welcome"}</h1>
        {subtitle && <p className="text-lg md:text-xl text-white/70">{subtitle}</p>}
        <a href="#reservation" className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold px-8 py-4 rounded-xl text-lg transition-colors">
          {cta_text || "Book Now"} <ArrowRight className="h-5 w-5" />
        </a>
      </div>
    </section>
  );
}

function SectionRenderer({ section, page }: { section: MicroPageSection; page: MicroPageData }) {
  const { id, content } = section;

  if (id === "about") return (
    <section className="px-4 py-16 max-w-3xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">About Us</h2>
      <p className="text-white/70 leading-relaxed whitespace-pre-line">{content.text}</p>
    </section>
  );

  if (id === "rooms") return (
    <section className="px-4 py-16 max-w-5xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Rooms & Offers</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {(content.items || []).map((item: any, i: number) => (
          <div key={i} className="rounded-xl border border-white/10 bg-white/5 p-5 space-y-2">
            <h3 className="font-semibold text-lg">{item.name}</h3>
            <p className="text-white/60 text-sm">{item.description}</p>
            {item.price && <p className="text-orange-400 font-semibold">{item.price}</p>}
          </div>
        ))}
      </div>
    </section>
  );

  if (id === "amenities") return (
    <section className="px-4 py-16 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Amenities</h2>
      <div className="flex flex-wrap gap-3">
        {(content.items || []).map((item: string, i: number) => (
          <span key={i} className="px-4 py-2 rounded-full border border-white/10 bg-white/5 text-sm flex items-center gap-2">
            <Star className="h-3.5 w-3.5 text-orange-400" /> {item}
          </span>
        ))}
      </div>
    </section>
  );

  if (id === "gallery") return (
    <section className="px-4 py-16 max-w-5xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Gallery</h2>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {(content.images || []).map((url: string, i: number) => (
          <img key={i} src={url} alt="" className="rounded-xl w-full h-48 object-cover" loading="lazy" />
        ))}
      </div>
    </section>
  );

  if (id === "policies") return (
    <section className="px-4 py-16 max-w-3xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Policies</h2>
      <p className="text-white/70 leading-relaxed whitespace-pre-line">{content.text}</p>
    </section>
  );

  if (id === "faq") return (
    <section className="px-4 py-16 max-w-3xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">FAQ</h2>
      <div className="space-y-4">
        {(content.items || []).map((item: any, i: number) => (
          <div key={i} className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="font-semibold mb-1">{item.question}</h3>
            <p className="text-white/60 text-sm">{item.answer}</p>
          </div>
        ))}
      </div>
    </section>
  );

  if (id === "contact") return (
    <section className="px-4 py-16 max-w-3xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Contact</h2>
      <div className="space-y-3">
        {content.address && <p className="flex items-center gap-2 text-white/70"><MapPin className="h-4 w-4 text-orange-400" /> {content.address}</p>}
        {content.phone && <p className="flex items-center gap-2 text-white/70"><Phone className="h-4 w-4 text-orange-400" /> {content.phone}</p>}
        {content.email && <p className="flex items-center gap-2 text-white/70">✉ {content.email}</p>}
      </div>
    </section>
  );

  if (id === "reservation_cta") return (
    <section className="px-4 py-20 text-center" id="reservation">
      <div className="max-w-lg mx-auto space-y-4">
        <h2 className="text-3xl font-bold">{content.title || "Ready to Book?"}</h2>
        <p className="text-white/60">{content.subtitle}</p>
      </div>
    </section>
  );

  return null;
}

function ReservationForm({ page }: { page: MicroPageData }) {
  const config = page.reservation_config;
  const [form, setForm] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const update = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await supabase.functions.invoke("micro-page-form-submit", {
        body: {
          page_id: page.id,
          name: form.name || "",
          email: form.email || null,
          phone: form.phone || null,
          check_in: form.check_in || null,
          check_out: form.check_out || null,
          guests: form.guests || null,
          notes: form.notes || null,
        },
      });
      if (res.error) { toast.error("Failed to submit"); setSubmitting(false); return; }
      setSubmitted(true);
    } catch {
      toast.error("Failed to submit");
    }
    setSubmitting(false);
  };

  if (submitted) return (
    <section className="px-4 py-12 max-w-lg mx-auto text-center" id="reservation-form">
      <div className="rounded-xl border border-white/10 bg-white/5 p-8">
        <h3 className="text-xl font-bold mb-2">Thank You!</h3>
        <p className="text-white/60">{config.confirmation_message}</p>
      </div>
    </section>
  );

  return (
    <section className="px-4 py-12 max-w-lg mx-auto" id="reservation-form">
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <h3 className="text-xl font-bold mb-4">Request a Reservation</h3>
        <form onSubmit={handleSubmit} className="space-y-3">
          {config.fields.includes("name") && (
            <input type="text" placeholder="Your Name *" required={config.required.includes("name")} value={form.name || ""} onChange={e => update("name", e.target.value)} className="w-full rounded-lg bg-white/10 border border-white/10 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500" />
          )}
          {config.fields.includes("email") && (
            <input type="email" placeholder="Email" required={config.required.includes("email")} value={form.email || ""} onChange={e => update("email", e.target.value)} className="w-full rounded-lg bg-white/10 border border-white/10 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500" />
          )}
          {config.fields.includes("phone") && (
            <input type="tel" placeholder="Phone" required={config.required.includes("phone")} value={form.phone || ""} onChange={e => update("phone", e.target.value)} className="w-full rounded-lg bg-white/10 border border-white/10 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500" />
          )}
          {config.fields.includes("dates") && (
            <div className="grid grid-cols-2 gap-2">
              <input type="date" required={config.required.includes("dates")} value={form.check_in || ""} onChange={e => update("check_in", e.target.value)} className="w-full rounded-lg bg-white/10 border border-white/10 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-orange-500" />
              <input type="date" required={config.required.includes("dates")} value={form.check_out || ""} onChange={e => update("check_out", e.target.value)} className="w-full rounded-lg bg-white/10 border border-white/10 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-orange-500" />
            </div>
          )}
          {config.fields.includes("guests") && (
            <input type="number" min="1" placeholder="Number of guests" required={config.required.includes("guests")} value={form.guests || ""} onChange={e => update("guests", e.target.value)} className="w-full rounded-lg bg-white/10 border border-white/10 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500" />
          )}
          {config.fields.includes("notes") && (
            <textarea placeholder="Special requests..." value={form.notes || ""} onChange={e => update("notes", e.target.value)} rows={3} className="w-full rounded-lg bg-white/10 border border-white/10 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none" />
          )}
          <button type="submit" disabled={submitting} className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-50">
            {submitting ? "Submitting..." : "Submit Request"}
          </button>
        </form>
      </div>
    </section>
  );
}

function ChatWidget({ page }: { page: MicroPageData }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    { role: "assistant", content: "Hello! 👋 I'm the digital receptionist. How can I help you today?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages]);

  const sendMessage = async (text?: string) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput("");
    const userMsg = { role: "user" as const, content: msg };
    const newMsgs = [...messages, userMsg];
    setMessages(newMsgs);
    setLoading(true);

    try {
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/micro-page-chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: newMsgs.slice(1), page_id: page.id }),
      });

      if (!resp.ok) throw new Error("Failed");

      const reader = resp.body?.getReader();
      const decoder = new TextDecoder();
      let assistantContent = "";

      setMessages(prev => [...prev, { role: "assistant", content: "" }]);

      if (reader) {
        let buffer = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let nl: number;
          while ((nl = buffer.indexOf("\n")) !== -1) {
            let line = buffer.slice(0, nl);
            buffer = buffer.slice(nl + 1);
            if (line.endsWith("\r")) line = line.slice(0, -1);
            if (!line.startsWith("data: ")) continue;
            const json = line.slice(6).trim();
            if (json === "[DONE]") break;
            try {
              const parsed = JSON.parse(json);
              const delta = parsed.choices?.[0]?.delta?.content;
              if (delta) {
                assistantContent += delta;
                setMessages(prev => prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantContent } : m));
              }
            } catch {}
          }
        }
      }
    } catch {
      setMessages(prev => [...prev, { role: "assistant", content: "Sorry, I'm having trouble right now. Please try again." }]);
    }
    setLoading(false);
  };

  const quickActions = [
    "Check availability",
    "Ask about rooms",
    "Amenities",
    "Contact info",
  ];

  return (
    <>
      {/* Toggle */}
      <button onClick={() => setOpen(!open)} className="fixed bottom-20 right-4 z-50 h-14 w-14 rounded-full bg-orange-500 hover:bg-orange-600 text-white shadow-xl flex items-center justify-center transition-all">
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>

      {/* Chat Panel */}
      {open && (
        <div className="fixed bottom-36 right-4 z-50 w-[340px] max-w-[calc(100vw-2rem)] rounded-2xl border border-white/10 bg-[#12121a] shadow-2xl flex flex-col" style={{ height: 460 }}>
          <div className="p-4 border-b border-white/10">
            <p className="font-semibold text-sm">Digital Receptionist</p>
            <p className="text-xs text-white/50">Ask me anything about our property</p>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${m.role === "user" ? "bg-orange-500 text-white" : "bg-white/10 text-white/90"}`}>
                  {m.content ? (
                    m.role === "assistant" ? (
                      <div className="prose prose-sm prose-invert max-w-none [&>p]:m-0 [&>p+p]:mt-1.5 [&>ul]:my-1 [&>ul]:pl-4 [&>ol]:my-1 [&>ol]:pl-4 [&>li]:my-0.5 [&_strong]:text-white [&_a]:text-orange-400">
                        <ReactMarkdown>{m.content}</ReactMarkdown>
                      </div>
                    ) : m.content
                  ) : (loading && i === messages.length - 1 ? (
                    <span className="flex items-center gap-1 py-1">
                      <span className="h-2 w-2 rounded-full bg-white/60 animate-bounce [animation-delay:0ms]" />
                      <span className="h-2 w-2 rounded-full bg-white/60 animate-bounce [animation-delay:150ms]" />
                      <span className="h-2 w-2 rounded-full bg-white/60 animate-bounce [animation-delay:300ms]" />
                    </span>
                  ) : "")}
                </div>
              </div>
            ))}
          </div>

          {messages.length <= 2 && (
            <div className="px-3 pb-2 flex flex-wrap gap-1.5">
              {quickActions.map(a => (
                <button key={a} onClick={() => sendMessage(a)} className="text-xs px-3 py-1.5 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-white/70 transition-colors">{a}</button>
              ))}
            </div>
          )}

          <div className="p-3 border-t border-white/10">
            <form onSubmit={e => { e.preventDefault(); sendMessage(); }} className="flex gap-2">
              <input value={input} onChange={e => setInput(e.target.value)} placeholder="Type a message..." className="flex-1 rounded-lg bg-white/10 border border-white/10 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-orange-500" />
              <button type="submit" disabled={loading || !input.trim()} className="h-9 w-9 rounded-lg bg-orange-500 hover:bg-orange-600 flex items-center justify-center text-white disabled:opacity-50 transition-colors">
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
