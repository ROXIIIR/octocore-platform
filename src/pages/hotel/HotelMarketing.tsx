import { useState, useEffect, useCallback, useMemo } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { KPICard } from "@/components/shared/KPICard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus, Megaphone, Sparkles, Send, Trash2, Pencil, Mail, MessageSquare, Smartphone, Bell,
  TrendingUp, Eye, MousePointerClick, BookOpen, Calendar as CalendarIcon, Users, Phone,
} from "lucide-react";
import { useHotelClient } from "@/hooks/useHotelClient";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { logAudit } from "@/lib/audit";
import { useTranslation } from "react-i18next";

type Season = "summer" | "winter" | "easter" | "christmas" | "new_year" | "custom";
type Audience = "all" | "last_season" | "vip" | "inactive";
type Channel = "email" | "sms" | "whatsapp" | "push";
type Status = "draft" | "scheduled" | "sending" | "sent" | "cancelled";

interface Campaign {
  id: string;
  client_id: string;
  name: string;
  season: Season;
  audience: Audience;
  channel: Channel;
  subject: string;
  body: string;
  image_url: string | null;
  cta_label: string | null;
  cta_url: string | null;
  language: string;
  status: Status;
  scheduled_at: string | null;
  sent_at: string | null;
  recipients_count: number;
  created_at: string;
}

interface SendStat {
  campaign_id: string;
  status: string;
  revenue: number;
}

const SEASONS: { v: Season; emoji: string }[] = [
  { v: "summer", emoji: "☀️" },
  { v: "winter", emoji: "❄️" },
  { v: "easter", emoji: "🐰" },
  { v: "christmas", emoji: "🎄" },
  { v: "new_year", emoji: "🎉" },
  { v: "custom", emoji: "✨" },
];

const channelIcon = (c: Channel) => {
  if (c === "email") return Mail;
  if (c === "sms") return Smartphone;
  if (c === "whatsapp") return MessageSquare;
  return Bell;
};

const statusVariant = (s: Status): "default" | "secondary" | "outline" => {
  if (s === "sent") return "default";
  if (s === "scheduled") return "secondary";
  return "outline";
};

const emptyForm = {
  name: "",
  season: "summer" as Season,
  audience: "all" as Audience,
  channel: "email" as Channel,
  subject: "",
  body: "",
  image_url: "",
  cta_label: "Book now",
  cta_url: "",
  language: "ro",
  scheduled_at: "",
};

export default function HotelMarketing() {
  const { t, i18n } = useTranslation();
  const { clientId, hotelName, loading: clientLoading } = useHotelClient();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [sends, setSends] = useState<SendStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [form, setForm] = useState({ ...emptyForm, language: i18n.language || "ro" });
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState<string | null>(null);
  const [tab, setTab] = useState("campaigns");
  const [waOpen, setWaOpen] = useState(false);
  const [waPhone, setWaPhone] = useState("");
  const [waContentSid, setWaContentSid] = useState("");
  const [waContentVars, setWaContentVars] = useState('{"1":"Guest"}');
  const [waSending, setWaSending] = useState(false);

  const openWaTest = () => {
    setWaPhone("");
    setWaContentSid("");
    setWaContentVars('{"1":"Guest"}');
    setWaOpen(true);
  };

  const handleSendWaTest = async () => {
    if (!waPhone.trim()) { toast.error("Phone required"); return; }
    if (!waContentSid.trim()) { toast.error("A WhatsApp approved template is required for first-contact messages."); return; }
    if (!waContentSid.trim().startsWith("HX")) { toast.error("WhatsApp Content Template SID must start with HX."); return; }

    let parsedVars: Record<string, string> | undefined;
    if (waContentVars.trim()) {
      try { parsedVars = JSON.parse(waContentVars); }
      catch { toast.error("Content variables must be valid JSON"); return; }
    }

    setWaSending(true);
    const payload: Record<string, unknown> = {
      to: waPhone.trim(),
      recipient_name: "there",
      contentSid: waContentSid.trim(),
    };
    if (parsedVars) payload.contentVariables = parsedVars;

    const { data, error } = await supabase.functions.invoke("marketing-test-whatsapp", { body: payload });
    setWaSending(false);
    if (error || data?.error) {
      const msg = data?.error || error?.message || "Send failed";
      const hint = data?.code === 63016 ? " — outside 24h window, switch to a Content Template (HX...)" : "";
      toast.error(msg + hint);
      return;
    }
    toast.success(`WhatsApp sent (sid: ${data.sid})`);
    logAudit({ type: "admin_action", action: "Sent WhatsApp test", target: waPhone, metadata: `sid=${data.sid}` });
    setWaOpen(false);
  };


  const fetchAll = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    const [{ data: cs }, { data: ss }] = await Promise.all([
      supabase.from("marketing_campaigns").select("*").eq("client_id", clientId).order("created_at", { ascending: false }),
      supabase.from("marketing_campaign_sends").select("campaign_id, status, revenue").eq("client_id", clientId),
    ]);
    setCampaigns((cs || []) as Campaign[]);
    setSends((ss || []) as SendStat[]);
    setLoading(false);
  }, [clientId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const statsByCampaign = useMemo(() => {
    const map: Record<string, { sent: number; opened: number; clicked: number; converted: number; revenue: number }> = {};
    sends.forEach((s) => {
      const m = map[s.campaign_id] ||= { sent: 0, opened: 0, clicked: 0, converted: 0, revenue: 0 };
      m.sent += 1;
      if (s.status === "opened" || s.status === "clicked" || s.status === "converted") m.opened += 1;
      if (s.status === "clicked" || s.status === "converted") m.clicked += 1;
      if (s.status === "converted") m.converted += 1;
      m.revenue += Number(s.revenue || 0);
    });
    return map;
  }, [sends]);

  const totals = useMemo(() => {
    return Object.values(statsByCampaign).reduce(
      (acc, m) => ({
        sent: acc.sent + m.sent,
        opened: acc.opened + m.opened,
        clicked: acc.clicked + m.clicked,
        converted: acc.converted + m.converted,
        revenue: acc.revenue + m.revenue,
      }),
      { sent: 0, opened: 0, clicked: 0, converted: 0, revenue: 0 },
    );
  }, [statsByCampaign]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, language: i18n.language || "ro" });
    setEditorOpen(true);
  };

  const openEdit = (c: Campaign) => {
    setEditing(c);
    setForm({
      name: c.name, season: c.season, audience: c.audience, channel: c.channel,
      subject: c.subject, body: c.body, image_url: c.image_url || "",
      cta_label: c.cta_label || "", cta_url: c.cta_url || "",
      language: c.language, scheduled_at: c.scheduled_at?.slice(0, 16) || "",
    });
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) return;
    setSaving(true);
    const payload = {
      client_id: clientId,
      name: form.name || `${form.season} campaign`,
      season: form.season,
      audience: form.audience,
      channel: form.channel,
      subject: form.subject,
      body: form.body,
      image_url: form.image_url || null,
      cta_label: form.cta_label || null,
      cta_url: form.cta_url || null,
      language: form.language,
      scheduled_at: form.scheduled_at ? new Date(form.scheduled_at).toISOString() : null,
      status: (form.scheduled_at ? "scheduled" : "draft") as Status,
    };
    let err;
    if (editing) {
      ({ error: err } = await supabase.from("marketing_campaigns").update(payload).eq("id", editing.id));
    } else {
      ({ error: err } = await supabase.from("marketing_campaigns").insert(payload));
    }
    setSaving(false);
    if (err) { toast.error(err.message); return; }
    toast.success(editing ? t("marketing.updated") : t("marketing.created"));
    logAudit({ type: "admin_action", action: editing ? "Updated marketing campaign" : "Created marketing campaign", target: payload.name });
    setEditorOpen(false);
    fetchAll();
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("marketing.deleteConfirm"))) return;
    const { error } = await supabase.from("marketing_campaigns").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success(t("marketing.deleted"));
    fetchAll();
  };

  const handleGenerateAI = async () => {
    setGenerating(true);
    const { data, error } = await supabase.functions.invoke("marketing-ai-generate", {
      body: {
        season: form.season,
        language: form.language,
        hotelName: hotelName || "the hotel",
        audience: form.audience,
        channel: form.channel,
        tone: "warm and premium",
      },
    });
    setGenerating(false);
    if (error || data?.error) { toast.error(data?.error || error?.message || "AI error"); return; }
    setForm((f) => ({
      ...f,
      subject: data.subject || f.subject,
      body: data.body || f.body,
      cta_label: data.cta_label || f.cta_label,
    }));
    toast.success(t("marketing.aiGenerated"));
  };

  const handleSend = async (c: Campaign) => {
    if (!confirm(t("marketing.sendConfirm"))) return;

    const body: any = { campaignId: c.id };
    if (c.channel === "whatsapp") {
      const sid = window.prompt(
        "WhatsApp Content Template SID (HX...)\n\nRequired for WhatsApp first-contact campaign messages.",
        ""
      );
      if (sid === null) return; // user cancelled
      const trimmed = sid.trim();
      if (!trimmed) { toast.error("A WhatsApp approved template is required for first-contact messages."); return; }
      if (!trimmed.startsWith("HX")) { toast.error("WhatsApp Content Template SID must start with HX."); return; }
      body.contentSid = trimmed;
      const varsRaw = window.prompt(
        'Optional ContentVariables JSON (e.g. {"1":"{{guest_name}}","2":"Check-in"}). Leave empty if your template has no variables.',
        ""
      );
      if (varsRaw && varsRaw.trim()) {
        try { body.contentVariables = JSON.parse(varsRaw); }
        catch { toast.error("Invalid JSON for ContentVariables"); return; }
      }
    }

    setSending(c.id);
    const { data, error } = await supabase.functions.invoke("marketing-campaign-send", { body });
    setSending(null);
    if (error || data?.error) { toast.error(data?.error || error?.message || "Send failed"); return; }
    const sent = data?.sent ?? data?.recipients ?? 0;
    const failed = data?.failed ?? 0;
    if (failed > 0) {
      toast.warning(`Sent ${sent}, failed ${failed}${data?.hint ? ` — ${data.hint}` : ""}`);
    } else {
      toast.success(t("marketing.sentTo", { count: sent }));
    }
    logAudit({ type: "admin_action", action: "Sent marketing campaign", target: c.name, metadata: `sent=${sent} failed=${failed}` });
    fetchAll();
  };

  if (clientLoading || loading) {
    return <div className="p-8 text-muted-foreground">{t("common.loading")}</div>;
  }

  const openRate = totals.sent ? Math.round((totals.opened / totals.sent) * 100) : 0;
  const clickRate = totals.sent ? Math.round((totals.clicked / totals.sent) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader title={t("marketing.title")} description={t("marketing.description")}>
        <Button variant="outline" onClick={() => openWaTest()}>
          <MessageSquare className="h-4 w-4 mr-2" /> WhatsApp test
        </Button>
        <Button onClick={openCreate} className="bg-gradient-orange text-white hover:opacity-90">
          <Plus className="h-4 w-4 mr-2" /> {t("marketing.newCampaign")}
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <KPICard title={t("marketing.kpi.sent")} value={totals.sent} icon={Send} />
        <KPICard title={t("marketing.kpi.openRate")} value={`${openRate}%`} icon={Eye} iconColor="bg-hotel-orange/10" iconClassName="text-hotel-orange" />
        <KPICard title={t("marketing.kpi.clickRate")} value={`${clickRate}%`} icon={MousePointerClick} />
        <KPICard title={t("marketing.kpi.revenue")} value={`€${totals.revenue.toFixed(0)}`} icon={TrendingUp} iconColor="bg-green-500/10" iconClassName="text-green-600" />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="campaigns">{t("marketing.tabs.campaigns")}</TabsTrigger>
          <TabsTrigger value="analytics">{t("marketing.tabs.analytics")}</TabsTrigger>
        </TabsList>

        <TabsContent value="campaigns" className="mt-4">
          {campaigns.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title={t("marketing.empty.title")}
              description={t("marketing.empty.description")}
              actionLabel={t("marketing.newCampaign")}
              onAction={openCreate}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {campaigns.map((c) => {
                const Icon = channelIcon(c.channel);
                const stats = statsByCampaign[c.id] || { sent: 0, opened: 0, clicked: 0, converted: 0, revenue: 0 };
                const seasonMeta = SEASONS.find((s) => s.v === c.season);
                return (
                  <div key={c.id} className="rounded-xl border bg-card p-5 shadow-premium hover:shadow-premium-lg transition-shadow flex flex-col">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-2xl">{seasonMeta?.emoji}</span>
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{c.name}</p>
                          <p className="text-xs text-muted-foreground capitalize">
                            {t(`marketing.season.${c.season}`)} · {t(`marketing.audience.${c.audience}`)}
                          </p>
                        </div>
                      </div>
                      <Badge variant={statusVariant(c.status)} className="capitalize shrink-0">
                        {t(`marketing.status.${c.status}`)}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                      <Icon className="h-3.5 w-3.5" />
                      <span className="capitalize">{t(`marketing.channel.${c.channel}`)}</span>
                      {c.scheduled_at && (
                        <>
                          <span>·</span>
                          <CalendarIcon className="h-3.5 w-3.5" />
                          <span>{new Date(c.scheduled_at).toLocaleString()}</span>
                        </>
                      )}
                    </div>

                    {c.subject && <p className="text-sm font-medium line-clamp-1 mb-1">{c.subject}</p>}
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-4 flex-1">{c.body}</p>

                    <div className="grid grid-cols-4 gap-2 mb-4 text-center">
                      <Stat label={t("marketing.kpi.sentShort")} value={stats.sent} />
                      <Stat label={t("marketing.kpi.opens")} value={stats.opened} />
                      <Stat label={t("marketing.kpi.clicks")} value={stats.clicked} />
                      <Stat label={t("marketing.kpi.bookings")} value={stats.converted} />
                    </div>

                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => openEdit(c)}><Pencil className="h-3.5 w-3.5 mr-1" />{t("common.edit")}</Button>
                      <Button
                        size="sm"
                        className="bg-gradient-orange text-white hover:opacity-90 flex-1"
                        disabled={sending === c.id || c.status === "sent"}
                        onClick={() => handleSend(c)}
                      >
                        <Send className="h-3.5 w-3.5 mr-1" />
                        {c.status === "sent" ? t("marketing.alreadySent") : sending === c.id ? t("marketing.sendingNow") : t("marketing.sendNow")}
                      </Button>
                      <Button size="sm" variant="ghost" title="WhatsApp test" onClick={() => openWaTest()}>
                        <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDelete(c.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="mt-4">
          <div className="rounded-xl border bg-card p-5">
            <h3 className="font-semibold mb-4">{t("marketing.analytics.byCampaign")}</h3>
            {campaigns.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("marketing.analytics.empty")}</p>
            ) : (
              <div className="space-y-3">
                {campaigns.map((c) => {
                  const s = statsByCampaign[c.id] || { sent: 0, opened: 0, clicked: 0, converted: 0, revenue: 0 };
                  const open = s.sent ? Math.round((s.opened / s.sent) * 100) : 0;
                  return (
                    <div key={c.id} className="rounded-lg border bg-background p-4">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-medium">{c.name}</p>
                        <Badge variant="outline">{t(`marketing.season.${c.season}`)}</Badge>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
                        <Stat label={t("marketing.kpi.sentShort")} value={s.sent} />
                        <Stat label={t("marketing.kpi.opens")} value={`${s.opened} (${open}%)`} />
                        <Stat label={t("marketing.kpi.clicks")} value={s.clicked} />
                        <Stat label={t("marketing.kpi.bookings")} value={s.converted} />
                        <Stat label={t("marketing.kpi.revenue")} value={`€${s.revenue.toFixed(0)}`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Editor */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? t("marketing.editor.editTitle") : t("marketing.editor.newTitle")}</DialogTitle>
            <DialogDescription>{t("marketing.editor.subtitle")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>{t("marketing.editor.name")}</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("marketing.editor.namePh")} required />
              </div>
              <div>
                <Label>{t("marketing.editor.season")}</Label>
                <Select value={form.season} onValueChange={(v) => setForm({ ...form, season: v as Season })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SEASONS.map((s) => (
                      <SelectItem key={s.v} value={s.v}>{s.emoji} {t(`marketing.season.${s.v}`)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t("marketing.editor.audience")}</Label>
                <Select value={form.audience} onValueChange={(v) => setForm({ ...form, audience: v as Audience })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(["all","last_season","vip","inactive"] as Audience[]).map((a) => (
                      <SelectItem key={a} value={a}>{t(`marketing.audience.${a}`)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t("marketing.editor.channel")}</Label>
                <Select value={form.channel} onValueChange={(v) => setForm({ ...form, channel: v as Channel })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(["email","sms","whatsapp","push"] as Channel[]).map((a) => (
                      <SelectItem key={a} value={a}>{t(`marketing.channel.${a}`)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t("marketing.editor.language")}</Label>
                <Select value={form.language} onValueChange={(v) => setForm({ ...form, language: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[
                      { v: "ro", l: "Română" }, { v: "en", l: "English" }, { v: "es", l: "Español" },
                      { v: "de", l: "Deutsch" }, { v: "ru", l: "Русский" }, { v: "ar", l: "العربية" },
                    ].map((o) => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t("marketing.editor.scheduledAt")}</Label>
                <Input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} />
              </div>
            </div>

            <div className="rounded-lg border-2 border-dashed border-hotel-orange/30 bg-hotel-orange/5 p-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium flex items-center gap-1.5"><Sparkles className="h-4 w-4 text-hotel-orange" />{t("marketing.editor.aiTitle")}</p>
                <p className="text-xs text-muted-foreground">{t("marketing.editor.aiHint")}</p>
              </div>
              <Button type="button" size="sm" disabled={generating} onClick={handleGenerateAI}>
                {generating ? t("marketing.editor.aiLoading") : t("marketing.editor.aiBtn")}
              </Button>
            </div>

            <div>
              <Label>{t("marketing.editor.subject")}</Label>
              <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder={t("marketing.editor.subjectPh")} />
            </div>
            <div>
              <Label>{t("marketing.editor.body")}</Label>
              <Textarea rows={8} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder={t("marketing.editor.bodyPh")} />
              <p className="text-xs text-muted-foreground mt-1">
                {t("marketing.editor.placeholdersHint")} <code className="bg-muted px-1 rounded">{"{{guest_name}}"}</code>, <code className="bg-muted px-1 rounded">{"{{booking_link}}"}</code>
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>{t("marketing.editor.ctaLabel")}</Label>
                <Input value={form.cta_label} onChange={(e) => setForm({ ...form, cta_label: e.target.value })} />
              </div>
              <div>
                <Label>{t("marketing.editor.ctaUrl")}</Label>
                <Input type="url" value={form.cta_url} onChange={(e) => setForm({ ...form, cta_url: e.target.value })} placeholder="https://..." />
              </div>
            </div>
            <div>
              <Label>{t("marketing.editor.imageUrl")}</Label>
              <Input type="url" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="https://..." />
              {form.image_url && <img src={form.image_url} alt="" className="mt-2 max-h-32 rounded border object-cover" />}
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setEditorOpen(false)}>{t("common.cancel")}</Button>
              <Button type="submit" disabled={saving} className="bg-gradient-orange text-white hover:opacity-90">
                {saving ? t("common.saving") : t("common.save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* WhatsApp test dialog */}
      <Dialog open={waOpen} onOpenChange={setWaOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-emerald-600" /> WhatsApp test message
            </DialogTitle>
            <DialogDescription>
              Send a first-contact WhatsApp test via Twilio using your approved Content Template.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Recipient phone (E.164)</Label>
              <Input
                placeholder="+40712345678"
                value={waPhone}
                onChange={(e) => setWaPhone(e.target.value)}
              />
            </div>
            <div className="rounded-md border bg-muted/30 p-2">
              <Label className="text-xs">Message type</Label>
              <Badge variant="outline" className="mt-1">Content Template</Badge>
              <p className="text-[11px] text-muted-foreground mt-1.5">
                First-contact WhatsApp messages require an approved Content Template (HX… SID from Twilio Console).
              </p>
            </div>

            <div>
              <Label>Content SID</Label>
              <Input
                placeholder="HXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                value={waContentSid}
                onChange={(e) => setWaContentSid(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Approved template SID from Twilio Console → Content Template Builder.
              </p>
            </div>
            <div>
              <Label>Content Variables (JSON)</Label>
              <Textarea
                rows={3}
                placeholder='{"1":"Guest name","2":"Check-in date"}'
                value={waContentVars}
                onChange={(e) => setWaContentVars(e.target.value)}
                className="font-mono text-xs"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Map of variable index → value, matching your template placeholders.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setWaOpen(false)}>Cancel</Button>
            <Button
              onClick={handleSendWaTest}
              disabled={waSending}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Send className="h-4 w-4 mr-2" />
              {waSending ? "Sending..." : "Send WhatsApp"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-base font-bold font-display">{value}</p>
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
    </div>
  );
}
