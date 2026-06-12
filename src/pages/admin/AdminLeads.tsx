import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TablePagination, paginateArray } from "@/components/shared/TablePagination";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import { Search, Loader2, Mail, Phone, Building2, Clock, MessageCircle } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";

type Lead = Tables<"landing_leads">;
type ChatTurn = { role: "user" | "assistant"; content: string };

const SOURCE_LABELS: Record<string, string> = {
  chat: "Chat widget",
  hero_cta: "Hero CTA",
  pricing_cta: "Pricing CTA",
  case_study_cta: "Case study CTA",
  final_cta: "Final CTA",
  nav_cta: "Navigation CTA",
  footer_cta: "Footer CTA",
  other: "Other",
};

export default function AdminLeads() {
  const { t } = useTranslation();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selected, setSelected] = useState<Lead | null>(null);
  const [notes, setNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  // Initial load
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("landing_leads")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) toast.error("Failed to load leads");
      else setLeads(data ?? []);
      setLoading(false);
    })();
  }, []);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel("landing_leads_admin")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "landing_leads" }, (payload) => {
        const lead = payload.new as Lead;
        setLeads(prev => [lead, ...prev.filter(l => l.id !== lead.id)]);
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "landing_leads" }, (payload) => {
        const lead = payload.new as Lead;
        setLeads(prev => prev.map(l => (l.id === lead.id ? lead : l)));
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "landing_leads" }, (payload) => {
        const id = (payload.old as Lead).id;
        setLeads(prev => prev.filter(l => l.id !== id));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  useEffect(() => { setPage(1); }, [search, statusFilter, sourceFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter(l => {
      if (statusFilter !== "all" && l.status !== statusFilter) return false;
      if (sourceFilter !== "all" && l.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        (l.company ?? "").toLowerCase().includes(q) ||
        (l.interest ?? "").toLowerCase().includes(q)
      );
    });
  }, [leads, search, statusFilter, sourceFilter]);

  const paginated = paginateArray(filtered, page, pageSize);

  const counts = useMemo(() => ({
    total: leads.length,
    new: leads.filter(l => l.status === "new").length,
    contacted: leads.filter(l => l.status === "contacted").length,
    converted: leads.filter(l => l.status === "converted").length,
  }), [leads]);

  const openDetails = (lead: Lead) => {
    setSelected(lead);
    setNotes(lead.notes ?? "");
  };

  const updateStatus = async (status: Lead["status"]) => {
    if (!selected) return;
    const { error } = await supabase.from("landing_leads").update({ status }).eq("id", selected.id);
    if (error) { toast.error("Failed to update status"); return; }
    setSelected({ ...selected, status });
    toast.success(`Marked as ${status}`);
  };

  const saveNotes = async () => {
    if (!selected) return;
    setSavingNotes(true);
    const { error } = await supabase.from("landing_leads").update({ notes }).eq("id", selected.id);
    setSavingNotes(false);
    if (error) { toast.error("Failed to save notes"); return; }
    setSelected({ ...selected, notes });
    toast.success("Notes saved");
  };

  const deleteLead = async () => {
    if (!selected) return;
    if (!confirm("Delete this lead?")) return;
    const { error } = await supabase.from("landing_leads").delete().eq("id", selected.id);
    if (error) { toast.error("Failed to delete"); return; }
    setSelected(null);
    toast.success("Lead deleted");
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
      year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
    });

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin.leads.title", "Leads")}
        description={t("admin.leads.description", "Landing page chatbot and demo requests.")}
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: t("admin.leads.kpi.total", "Total"), value: counts.total },
          { label: t("admin.leads.kpi.new", "New"), value: counts.new, accent: "text-hotel-orange" },
          { label: t("admin.leads.kpi.contacted", "Contacted"), value: counts.contacted, accent: "text-hotel-info" },
          { label: t("admin.leads.kpi.converted", "Converted"), value: counts.converted, accent: "text-hotel-success" },
        ].map(k => (
          <div key={k.label} className="rounded-xl border bg-card p-4">
            <p className="text-xs text-muted-foreground">{k.label}</p>
            <p className={`text-2xl font-bold font-display mt-1 ${k.accent ?? ""}`}>{k.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t("admin.leads.searchPh", "Search by name, email, company...")}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full md:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.leads.allStatus", "All status")}</SelectItem>
            <SelectItem value="new">New</SelectItem>
            <SelectItem value="contacted">Contacted</SelectItem>
            <SelectItem value="converted">Converted</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sourceFilter} onValueChange={setSourceFilter}>
          <SelectTrigger className="w-full md:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.leads.allSources", "All sources")}</SelectItem>
            {Object.entries(SOURCE_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-card shadow-premium overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading leads...
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-sm text-muted-foreground">
            {leads.length === 0
              ? t("admin.leads.empty", "No leads yet — they'll appear here as visitors submit them.")
              : t("admin.leads.noMatch", "No leads match your filters.")}
          </div>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="md:hidden divide-y">
              {paginated.map(lead => (
                <button key={lead.id} onClick={() => openDetails(lead)} className="block w-full text-left p-4 hover:bg-muted/40 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{lead.name || "(no name)"}</p>
                      <p className="text-xs text-muted-foreground truncate">{lead.email}</p>
                      {lead.company && <p className="text-xs text-muted-foreground truncate">{lead.company}</p>}
                    </div>
                    <StatusBadge status={lead.status} />
                  </div>
                  <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
                    <span>{SOURCE_LABELS[lead.source] ?? lead.source}</span>
                    <span>{formatDate(lead.created_at)}</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Received</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map(lead => (
                    <TableRow key={lead.id} className="cursor-pointer" onClick={() => openDetails(lead)}>
                      <TableCell className="font-medium">{lead.name || "(no name)"}</TableCell>
                      <TableCell className="text-muted-foreground">{lead.email}</TableCell>
                      <TableCell className="text-muted-foreground">{lead.company ?? "—"}</TableCell>
                      <TableCell><span className="text-xs px-2 py-0.5 rounded bg-muted">{SOURCE_LABELS[lead.source] ?? lead.source}</span></TableCell>
                      <TableCell><StatusBadge status={lead.status} /></TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(lead.created_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </div>

      {filtered.length > 0 && (
        <TablePagination
          totalItems={filtered.length}
          currentPage={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
        />
      )}

      {/* Details drawer */}
      <Sheet open={!!selected} onOpenChange={(v) => !v && setSelected(null)}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  {selected.name || "(no name)"}
                  <StatusBadge status={selected.status} />
                </SheetTitle>
                <SheetDescription>
                  {SOURCE_LABELS[selected.source] ?? selected.source} · {formatDate(selected.created_at)}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-4 mt-6">
                <div className="grid gap-2 text-sm">
                  <div className="flex items-start gap-2"><Mail className="h-4 w-4 text-muted-foreground mt-0.5" /><a href={`mailto:${selected.email}`} className="text-foreground hover:underline">{selected.email}</a></div>
                  {selected.phone && <div className="flex items-start gap-2"><Phone className="h-4 w-4 text-muted-foreground mt-0.5" /><a href={`tel:${selected.phone}`} className="text-foreground hover:underline">{selected.phone}</a></div>}
                  {selected.company && <div className="flex items-start gap-2"><Building2 className="h-4 w-4 text-muted-foreground mt-0.5" /><span>{selected.company}</span></div>}
                  <div className="flex items-start gap-2"><Clock className="h-4 w-4 text-muted-foreground mt-0.5" /><span>{formatDate(selected.created_at)}</span></div>
                </div>

                {selected.interest && (
                  <div>
                    <h4 className="text-sm font-semibold mb-1.5">Interest</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap rounded-lg bg-muted/40 p-3">{selected.interest}</p>
                  </div>
                )}

                {Array.isArray(selected.conversation) && (selected.conversation as unknown as ChatTurn[]).length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold mb-1.5 flex items-center gap-1.5"><MessageCircle className="h-4 w-4" /> Chat transcript</h4>
                    <div className="rounded-lg border bg-muted/30 p-3 space-y-2 max-h-72 overflow-y-auto">
                      {(selected.conversation as unknown as ChatTurn[]).map((turn, i) => (
                        <div key={i} className={`text-xs ${turn.role === "user" ? "text-foreground" : "text-muted-foreground"}`}>
                          <span className="font-semibold uppercase tracking-wide mr-1">{turn.role === "user" ? "Visitor" : "Octi"}:</span>
                          {turn.content}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="text-sm font-semibold mb-1.5">Status</h4>
                  <div className="flex flex-wrap gap-2">
                    {(["new", "contacted", "converted", "archived"] as const).map(s => (
                      <Button
                        key={s}
                        size="sm"
                        variant={selected.status === s ? "default" : "outline"}
                        onClick={() => updateStatus(s)}
                        className={selected.status === s ? "bg-gradient-orange text-white hover:opacity-90" : ""}
                      >
                        {s}
                      </Button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-semibold mb-1.5">Internal notes</h4>
                  <Textarea rows={4} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Add internal notes..." />
                  <div className="flex justify-end mt-2">
                    <Button size="sm" onClick={saveNotes} disabled={savingNotes} className="bg-gradient-orange text-white hover:opacity-90">
                      {savingNotes && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
                      Save notes
                    </Button>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <Button variant="destructive" size="sm" onClick={deleteLead}>Delete lead</Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
