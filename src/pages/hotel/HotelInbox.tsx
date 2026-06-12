import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  Search, ArrowLeft, Send, Sparkles, StickyNote, CheckCircle2,
  MessageCircle, Instagram, Facebook, Music2, Mail, Phone, User, Loader2,
} from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useHotelClient } from "@/hooks/useHotelClient";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { useTranslation } from "react-i18next";

type Platform = "whatsapp" | "facebook" | "instagram" | "tiktok" | "email" | "other";
type ConvStatus = "open" | "pending" | "resolved";
type Direction = "inbound" | "outbound";

interface Conversation {
  id: string;
  client_id: string;
  platform: Platform;
  contact_name: string;
  contact_handle: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  guest_id: string | null;
  status: ConvStatus;
  unread_count: number;
  last_message_preview: string;
  last_message_at: string;
}

interface Message {
  id: string;
  conversation_id: string;
  direction: Direction;
  body: string;
  sender_name: string;
  status: string;
  created_at: string;
}

interface Note {
  id: string;
  body: string;
  author_name: string;
  created_at: string;
}

const platformMeta: Record<Platform, { label: string; icon: any; color: string }> = {
  whatsapp:  { label: "WhatsApp",  icon: MessageCircle, color: "text-emerald-500" },
  facebook:  { label: "Messenger", icon: Facebook,      color: "text-blue-500" },
  instagram: { label: "Instagram", icon: Instagram,     color: "text-pink-500" },
  tiktok:    { label: "TikTok",    icon: Music2,        color: "text-foreground" },
  email:     { label: "Email",     icon: Mail,          color: "text-amber-500" },
  other:     { label: "Other",     icon: Mail,          color: "text-muted-foreground" },
};

const initials = (name: string) =>
  name.split(" ").filter(Boolean).slice(0, 2).map(n => n[0]?.toUpperCase()).join("") || "?";

export default function HotelInbox() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { clientId, hotelName, loading: clientLoading } = useHotelClient();
  const isMobile = useIsMobile();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState<"all" | Platform>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | ConvStatus>("all");
  const [reply, setReply] = useState("");
  const [noteText, setNoteText] = useState("");
  const [sending, setSending] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [guestProfile, setGuestProfile] = useState<any | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(
    () => conversations.find(c => c.id === selectedId) || null,
    [conversations, selectedId]
  );

  // Load conversations
  const fetchConversations = useCallback(async () => {
    if (!clientId) return;
    const { data } = await supabase
      .from("inbox_conversations")
      .select("*")
      .eq("client_id", clientId)
      .order("last_message_at", { ascending: false });
    setConversations((data || []) as Conversation[]);
    setLoading(false);
  }, [clientId]);

  useEffect(() => { fetchConversations(); }, [fetchConversations]);

  // Realtime
  useEffect(() => {
    if (!clientId) return;
    const ch = supabase
      .channel(`inbox-${clientId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "inbox_conversations", filter: `client_id=eq.${clientId}` }, fetchConversations)
      .on("postgres_changes", { event: "*", schema: "public", table: "inbox_messages", filter: `client_id=eq.${clientId}` }, (payload: any) => {
        if (selectedId && payload.new?.conversation_id === selectedId) {
          loadMessages(selectedId);
        }
        fetchConversations();
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [clientId, selectedId, fetchConversations]);

  const loadMessages = async (convId: string) => {
    const { data } = await supabase
      .from("inbox_messages")
      .select("*")
      .eq("conversation_id", convId)
      .order("created_at", { ascending: true });
    setMessages((data || []) as Message[]);
    setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }), 50);
  };

  const loadNotes = async (convId: string) => {
    const { data } = await supabase
      .from("inbox_internal_notes")
      .select("*")
      .eq("conversation_id", convId)
      .order("created_at", { ascending: true });
    setNotes((data || []) as Note[]);
  };

  const loadGuest = async (guestId: string | null) => {
    if (!guestId) { setGuestProfile(null); return; }
    const { data } = await supabase
      .from("guests")
      .select("first_name, last_name, email, phone, nationality, total_stays, notes")
      .eq("id", guestId)
      .maybeSingle();
    setGuestProfile(data);
  };

  const handleSelect = async (c: Conversation) => {
    setSelectedId(c.id);
    setSuggestions([]);
    setReply("");
    if (isMobile) setShowDetail(true);
    loadMessages(c.id);
    loadNotes(c.id);
    loadGuest(c.guest_id);
    if (c.unread_count > 0) {
      await supabase.from("inbox_conversations").update({ unread_count: 0 }).eq("id", c.id);
    }
  };

  const handleSend = async () => {
    if (!reply.trim() || !selected) return;
    setSending(true);
    const { error } = await supabase.functions.invoke("inbox-send", {
      body: { conversation_id: selected.id, body: reply.trim(), sender_name: hotelName || "Hotel" },
    });
    setSending(false);
    if (error) { toast.error(error.message); return; }
    setReply("");
    setSuggestions([]);
    loadMessages(selected.id);
    fetchConversations();
  };

  const handleAi = async () => {
    if (!selected) return;
    setAiLoading(true);
    const { data, error } = await supabase.functions.invoke("inbox-ai-suggest", {
      body: {
        messages,
        language: "ro",
        platform: selected.platform,
        hotelName,
      },
    });
    setAiLoading(false);
    if (error) { toast.error(error.message); return; }
    setSuggestions(data?.suggestions || []);
  };

  const addNote = async () => {
    if (!noteText.trim() || !selected) return;
    const { error } = await supabase.from("inbox_internal_notes").insert({
      conversation_id: selected.id,
      client_id: selected.client_id,
      author_user_id: user?.id,
      author_name: user?.email?.split("@")[0] || "Staff",
      body: noteText.trim(),
    });
    if (error) { toast.error(error.message); return; }
    setNoteText("");
    loadNotes(selected.id);
  };

  const setStatus = async (status: ConvStatus) => {
    if (!selected) return;
    await supabase.from("inbox_conversations").update({ status }).eq("id", selected.id);
    fetchConversations();
    toast.success(`Marked as ${status}`);
  };

  const seedMock = async () => {
    if (!clientId) return;
    const samples = [
      { platform: "whatsapp", contact_name: "Maria Popescu", contact_phone: "+40712345678", preview: "Buna ziua, mai aveti camere disponibile pentru weekend?" },
      { platform: "facebook", contact_name: "Andrei Ionescu", contact_handle: "andrei.ionescu", preview: "Hello, do you allow pets in the rooms?" },
      { platform: "instagram", contact_name: "elena_travels", contact_handle: "@elena_travels", preview: "Hi! Loved your photos. What's the best season to visit?" },
      { platform: "tiktok", contact_name: "luca.dx", contact_handle: "@luca.dx", preview: "yo do you guys still have the spa promo?" },
    ];
    for (const s of samples) {
      const { data: conv } = await supabase
        .from("inbox_conversations")
        .insert({
          client_id: clientId,
          platform: s.platform as Platform,
          contact_name: s.contact_name,
          contact_handle: s.contact_handle ?? null,
          contact_phone: s.contact_phone ?? null,
          unread_count: 1,
          last_message_preview: s.preview,
          last_message_at: new Date(Date.now() - Math.random() * 86400000).toISOString(),
        })
        .select()
        .single();
      if (conv) {
        await supabase.from("inbox_messages").insert({
          conversation_id: conv.id,
          client_id: clientId,
          direction: "inbound",
          body: s.preview,
          sender_name: s.contact_name,
          status: "delivered",
        });
      }
    }
    toast.success("Sample conversations added");
    fetchConversations();
  };

  const filtered = conversations.filter(c => {
    if (platformFilter !== "all" && c.platform !== platformFilter) return false;
    if (statusFilter !== "all" && c.status !== statusFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      if (!c.contact_name.toLowerCase().includes(s) &&
          !c.last_message_preview.toLowerCase().includes(s)) return false;
    }
    return true;
  });

  const totalUnread = conversations.reduce((acc, c) => acc + (c.unread_count || 0), 0);

  if (clientLoading || loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  // List panel
  const listPanel = (
    <div className="flex flex-col border-r min-h-0 bg-card">
      <div className="p-3 border-b space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search conversations..."
            className="pl-9 h-10 bg-muted/50 border-0"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Tabs value={statusFilter} onValueChange={v => setStatusFilter(v as any)}>
          <TabsList className="grid grid-cols-4 w-full h-9">
            <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
            <TabsTrigger value="open" className="text-xs">Open</TabsTrigger>
            <TabsTrigger value="pending" className="text-xs">Pending</TabsTrigger>
            <TabsTrigger value="resolved" className="text-xs">Done</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex gap-1 overflow-x-auto -mx-1 px-1 pb-1">
          {(["all", "whatsapp", "facebook", "instagram", "tiktok", "email"] as const).map(p => {
            const active = platformFilter === p;
            const Icon = p === "all" ? null : platformMeta[p as Platform].icon;
            return (
              <button
                key={p}
                onClick={() => setPlatformFilter(p)}
                className={cn(
                  "flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors border",
                  active ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-muted border-border"
                )}
              >
                {Icon && <Icon className="h-3 w-3" />}
                {p === "all" ? "All" : platformMeta[p as Platform].label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground space-y-3">
            <p>No conversations yet.</p>
            <Button variant="outline" size="sm" onClick={seedMock}>Add sample conversations</Button>
          </div>
        ) : filtered.map(c => {
          const meta = platformMeta[c.platform];
          const Icon = meta.icon;
          return (
            <button
              key={c.id}
              onClick={() => handleSelect(c)}
              className={cn(
                "w-full text-left p-3 border-b hover:bg-muted/50 transition-colors flex gap-3 items-start",
                selectedId === c.id && !isMobile && "bg-muted/70"
              )}
            >
              <div className="relative shrink-0">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="text-xs bg-gradient-to-br from-hotel-purple/30 to-hotel-orange/30 text-foreground">
                    {initials(c.contact_name)}
                  </AvatarFallback>
                </Avatar>
                <span className={cn("absolute -bottom-0.5 -right-0.5 rounded-full bg-card p-0.5 border")}>
                  <Icon className={cn("h-3 w-3", meta.color)} />
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className={cn("text-sm truncate", c.unread_count > 0 && "font-semibold")}>{c.contact_name}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {formatDistanceToNow(new Date(c.last_message_at), { addSuffix: false })}
                  </span>
                </div>
                <p className={cn("text-xs truncate", c.unread_count > 0 ? "text-foreground" : "text-muted-foreground")}>
                  {c.last_message_preview}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  {c.status === "resolved" && <Badge variant="outline" className="h-4 text-[9px] px-1">resolved</Badge>}
                  {c.status === "pending" && <Badge variant="outline" className="h-4 text-[9px] px-1">pending</Badge>}
                  {c.unread_count > 0 && (
                    <Badge className="h-4 text-[9px] px-1.5 bg-hotel-purple text-white border-0">{c.unread_count}</Badge>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  // Conversation panel
  const conversationPanel = (
    <div className="flex flex-col min-h-0 bg-background">
      {selected ? (
        <>
          <div className="p-3 md:p-4 border-b flex items-center gap-3 bg-card">
            {isMobile && (
              <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setShowDetail(false)}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <Avatar className="h-9 w-9">
              <AvatarFallback className="text-xs bg-gradient-to-br from-hotel-purple/30 to-hotel-orange/30">
                {initials(selected.contact_name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm truncate">{selected.contact_name}</span>
                <Badge variant="outline" className="h-5 text-[10px] gap-1">
                  {(() => { const I = platformMeta[selected.platform].icon; return <I className={cn("h-3 w-3", platformMeta[selected.platform].color)} />; })()}
                  {platformMeta[selected.platform].label}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {selected.contact_phone || selected.contact_handle || selected.contact_email || "—"}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {selected.status !== "resolved" && (
                <Button variant="ghost" size="sm" className="h-8 gap-1" onClick={() => setStatus("resolved")}>
                  <CheckCircle2 className="h-4 w-4" /><span className="hidden md:inline">Resolve</span>
                </Button>
              )}
              {selected.status === "resolved" && (
                <Button variant="ghost" size="sm" className="h-8" onClick={() => setStatus("open")}>Reopen</Button>
              )}
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-muted/20">
            {messages.map(m => (
              <div key={m.id} className={cn("flex", m.direction === "outbound" ? "justify-end" : "justify-start")}>
                <div className={cn(
                  "max-w-[75%] rounded-2xl px-3.5 py-2 text-sm shadow-sm",
                  m.direction === "outbound"
                    ? "bg-hotel-purple text-white rounded-br-sm"
                    : "bg-card border rounded-bl-sm"
                )}>
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  <div className={cn("text-[10px] mt-1 flex items-center gap-1", m.direction === "outbound" ? "text-white/70" : "text-muted-foreground")}>
                    <span>{formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}</span>
                    {m.direction === "outbound" && <span>· {m.status}</span>}
                  </div>
                </div>
              </div>
            ))}
            {notes.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-dashed">
                <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Internal notes</p>
                {notes.map(n => (
                  <div key={n.id} className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg px-3 py-2 text-xs">
                    <p className="whitespace-pre-wrap">{n.body}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">{n.author_name} · {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {suggestions.length > 0 && (
            <div className="px-3 py-2 border-t bg-muted/30 flex gap-2 overflow-x-auto">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => { setReply(s); setSuggestions([]); }}
                  className="text-xs px-3 py-1.5 rounded-full border bg-card hover:bg-muted whitespace-nowrap max-w-[80%] truncate"
                  title={s}
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <div className="p-3 border-t bg-card space-y-2">
            <Textarea
              value={reply}
              onChange={e => setReply(e.target.value)}
              placeholder={`Reply on ${platformMeta[selected.platform].label}...`}
              rows={2}
              className="resize-none border-0 bg-muted/50 focus-visible:ring-1"
              onKeyDown={e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSend(); }}
            />
            <div className="flex items-center justify-between gap-2">
              <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={handleAi} disabled={aiLoading}>
                {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                AI suggest
              </Button>
              <Button size="sm" className="h-8 gap-1.5 bg-gradient-cta hover:opacity-90" onClick={handleSend} disabled={sending || !reply.trim()}>
                {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                Send
              </Button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground p-8 text-center">
          Select a conversation to start replying
        </div>
      )}
    </div>
  );

  // Right panel: guest profile + notes
  const sidePanel = selected && (
    <div className="border-l bg-card overflow-y-auto p-4 space-y-4">
      <div>
        <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider mb-2">Contact</p>
        <div className="flex items-center gap-3 mb-3">
          <Avatar className="h-12 w-12">
            <AvatarFallback className="bg-gradient-to-br from-hotel-purple/30 to-hotel-orange/30">
              {initials(selected.contact_name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate">{selected.contact_name}</p>
            <p className="text-xs text-muted-foreground capitalize">{selected.platform}</p>
          </div>
        </div>
        <div className="space-y-1.5 text-xs">
          {selected.contact_phone && <div className="flex items-center gap-2"><Phone className="h-3 w-3 text-muted-foreground" />{selected.contact_phone}</div>}
          {selected.contact_email && <div className="flex items-center gap-2"><Mail className="h-3 w-3 text-muted-foreground" />{selected.contact_email}</div>}
          {selected.contact_handle && <div className="flex items-center gap-2"><User className="h-3 w-3 text-muted-foreground" />{selected.contact_handle}</div>}
        </div>
      </div>

      {guestProfile && (
        <div className="border-t pt-4">
          <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider mb-2">Guest profile</p>
          <p className="text-sm font-medium">{guestProfile.first_name} {guestProfile.last_name}</p>
          <p className="text-xs text-muted-foreground">{guestProfile.nationality || "—"} · {guestProfile.total_stays} stays</p>
          {guestProfile.notes && <p className="text-xs mt-2 text-muted-foreground italic">{guestProfile.notes}</p>}
        </div>
      )}

      <div className="border-t pt-4">
        <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider mb-2 flex items-center gap-1">
          <StickyNote className="h-3 w-3" /> Internal notes
        </p>
        <Textarea
          value={noteText}
          onChange={e => setNoteText(e.target.value)}
          placeholder="Add a private note..."
          rows={2}
          className="text-xs resize-none mb-2"
        />
        <Button size="sm" variant="outline" className="w-full h-8" onClick={addNote} disabled={!noteText.trim()}>
          Add note
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Inbox"
        description={`Unified messaging${totalUnread > 0 ? ` · ${totalUnread} unread` : ""}`}
      >
        {conversations.length === 0 && (
          <Button variant="outline" onClick={seedMock}>Add sample conversations</Button>
        )}
      </PageHeader>

      {isMobile ? (
        <div className="rounded-xl border bg-card shadow-premium overflow-hidden" style={{ height: "calc(100vh - 160px)" }}>
          {showDetail ? conversationPanel : listPanel}
        </div>
      ) : (
        <div
          className="grid grid-cols-[320px_1fr_280px] rounded-xl border bg-card shadow-premium overflow-hidden"
          style={{ height: "calc(100vh - 180px)" }}
        >
          {listPanel}
          {conversationPanel}
          {sidePanel || <div className="border-l bg-muted/10" />}
        </div>
      )}
    </div>
  );
}
