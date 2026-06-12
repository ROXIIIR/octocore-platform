import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, ChevronDown, ChevronRight, Loader2 } from "lucide-react";
import { TablePagination, paginateArray } from "@/components/shared/TablePagination";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";

type AuditLog = Tables<"audit_logs">;

export default function AdminAuditTrail() {
  const { t } = useTranslation();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    const fetch = async () => {
      const { data, error } = await supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(200);
      if (error) toast.error("Failed to load audit logs");
      else setLogs(data || []);
      setLoading(false);
    };
    fetch();
  }, []);

  const filtered = logs.filter(log => {
    const matchesSearch = log.action.toLowerCase().includes(search.toLowerCase()) || log.target.toLowerCase().includes(search.toLowerCase()) || log.actor.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "all" || log.type === typeFilter;
    return matchesSearch && matchesType;
  });

  useEffect(() => { setCurrentPage(1); }, [search, typeFilter]);

  const formatTimestamp = (ts: string) => {
    const d = new Date(ts);
    return d.toLocaleString(undefined, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  };

  const renderTable = (items: AuditLog[]) => {
    const paginated = paginateArray(items, currentPage, pageSize);
    return (
      <>
        <div className="rounded-xl border bg-card shadow-premium overflow-hidden">
          {items.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">
              {logs.length === 0 ? t("admin.audit.noLogs") : t("admin.audit.noMatch")}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8"></TableHead>
                  <TableHead>{t("admin.audit.timestamp")}</TableHead>
                  <TableHead>{t("admin.audit.type")}</TableHead>
                  <TableHead>{t("admin.audit.actor")}</TableHead>
                  <TableHead>{t("admin.audit.action")}</TableHead>
                  <TableHead>{t("admin.audit.target")}</TableHead>
                  <TableHead>{t("common.status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginated.map(log => (
                  <>
                    <TableRow key={log.id} className="cursor-pointer" onClick={() => setExpandedRow(expandedRow === log.id ? null : log.id)}>
                      <TableCell>
                        {expandedRow === log.id ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground whitespace-nowrap">{formatTimestamp(log.created_at)}</TableCell>
                      <TableCell><span className="text-xs font-medium capitalize px-2 py-0.5 rounded bg-muted">{log.type.replace(/_/g, " ")}</span></TableCell>
                      <TableCell className="text-sm">{log.actor}</TableCell>
                      <TableCell className="text-sm">{log.action}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{log.target}</TableCell>
                      <TableCell><StatusBadge status={log.status} /></TableCell>
                    </TableRow>
                    {expandedRow === log.id && (
                      <TableRow key={`${log.id}-detail`}>
                        <TableCell colSpan={7} className="bg-muted/30">
                          <div className="p-3 text-sm">
                            <p className="text-xs text-muted-foreground mb-1">{t("admin.audit.metadata")}</p>
                            <p className="font-mono text-xs bg-background rounded p-2 border">{log.metadata || "—"}</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
        <TablePagination totalItems={items.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
      </>
    );
  };

  if (loading) {
    return <div className="flex items-center justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  const errorCount = filtered.filter(l => l.type === "error").length;
  const adminCount = filtered.filter(l => l.type === "admin_action").length;
  const subsCount = filtered.filter(l => l.type === "subscription_change").length;

  return (
    <div className="space-y-6">
      <PageHeader title={t("admin.audit.title")} description={t("admin.audit.description")} />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder={t("admin.audit.searchLogs")} className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder={t("admin.audit.type")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.audit.allTypes")}</SelectItem>
            <SelectItem value="admin_action">{t("admin.audit.adminActions")}</SelectItem>
            <SelectItem value="subscription_change">{t("admin.audit.subscriptions")}</SelectItem>
            <SelectItem value="auth_event">{t("admin.audit.authEvents")}</SelectItem>
            <SelectItem value="error">{t("admin.audit.errors")}</SelectItem>
            <SelectItem value="conversion">{t("admin.audit.conversions")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="all" onValueChange={() => setCurrentPage(1)}>
        <TabsList>
          <TabsTrigger value="all">{t("admin.audit.all")} ({filtered.length})</TabsTrigger>
          <TabsTrigger value="errors">{t("admin.audit.errors")} ({errorCount})</TabsTrigger>
          <TabsTrigger value="admin">Admin ({adminCount})</TabsTrigger>
          <TabsTrigger value="subs">{t("admin.audit.subscriptions")} ({subsCount})</TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="mt-4">{renderTable(filtered)}</TabsContent>
        <TabsContent value="errors" className="mt-4">{renderTable(filtered.filter(l => l.type === "error"))}</TabsContent>
        <TabsContent value="admin" className="mt-4">{renderTable(filtered.filter(l => l.type === "admin_action"))}</TabsContent>
        <TabsContent value="subs" className="mt-4">{renderTable(filtered.filter(l => l.type === "subscription_change"))}</TabsContent>
      </Tabs>
    </div>
  );
}
