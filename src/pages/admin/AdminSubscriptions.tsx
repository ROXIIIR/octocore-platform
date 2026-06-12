import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { pricingPlans } from "@/data/mock-data";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CreditCard, TrendingUp, Users, Loader2 } from "lucide-react";
import { TablePagination, paginateArray } from "@/components/shared/TablePagination";
import { KPICard } from "@/components/shared/KPICard";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";

type Client = Tables<"clients">;
const PLAN_PRICES: Record<string, number> = { starter: 29, pro: 79, business: 149 };

export default function AdminSubscriptions() {
  const { t } = useTranslation();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [planFilter, setPlanFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    const fetch = async () => {
      const { data, error } = await supabase.from("clients").select("*").order("created_at", { ascending: false });
      if (error) toast.error("Failed to load subscription data");
      else setClients(data || []);
      setLoading(false);
    };
    fetch();
  }, []);

  const activeSubs = clients.filter(c => c.status === "active").length;
  const trialingSubs = clients.filter(c => c.status === "trialing").length;
  const pastDueSubs = clients.filter(c => c.status === "past_due").length;
  const mrr = clients.filter(c => c.status === "active").reduce((sum, c) => sum + (PLAN_PRICES[c.plan] || 0), 0);

  const planCounts = {
    starter: clients.filter(c => c.plan === "starter" && c.status !== "suspended").length,
    pro: clients.filter(c => c.plan === "pro" && c.status !== "suspended").length,
    business: clients.filter(c => c.plan === "business" && c.status !== "suspended").length,
  };
  const totalNonSuspended = planCounts.starter + planCounts.pro + planCounts.business;

  const filtered = clients.filter(c => {
    const matchesPlan = planFilter === "all" || c.plan === planFilter;
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    return matchesPlan && matchesStatus;
  });

  useEffect(() => { setCurrentPage(1); }, [planFilter, statusFilter]);

  const paginatedItems = paginateArray(filtered, currentPage, pageSize);

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  };

  if (loading) {
    return <div className="flex items-center justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("admin.subscriptions.title")} description={t("admin.subscriptions.description")} />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard icon={Users} title={t("admin.subscriptions.activeSubs")} value={activeSubs} change={`${clients.length} ${t("admin.subscriptions.totalClients")}`} changeType="neutral" />
        <KPICard icon={CreditCard} title={t("dashboard.admin.mrr")} value={`€${mrr.toLocaleString()}`} change={t("admin.subscriptions.fromActive", { count: activeSubs })} changeType="positive" iconColor="bg-hotel-orange/10 dark:bg-hotel-orange/20" iconClassName="text-hotel-orange" />
        <KPICard icon={TrendingUp} title={t("admin.subscriptions.trialsActive")} value={trialingSubs} change={trialingSubs > 0 ? t("admin.subscriptions.convertToPaid") : t("admin.subscriptions.noneCurrently")} changeType="neutral" />
        <KPICard icon={CreditCard} title={t("admin.subscriptions.pastDue")} value={pastDueSubs} change={pastDueSubs > 0 ? t("admin.subscriptions.requireAction", { count: pastDueSubs }) : t("admin.subscriptions.allGood")} changeType={pastDueSubs > 0 ? "negative" : "positive"} iconColor="bg-destructive/10 dark:bg-destructive/20" iconClassName="text-destructive" />
      </div>

      <div>
        <h2 className="text-lg font-semibold font-display mb-4">{t("admin.subscriptions.activePlans")}</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {pricingPlans.map(plan => {
            const key = plan.name.toLowerCase() as keyof typeof planCounts;
            const count = planCounts[key] || 0;
            return (
              <div key={plan.name} className={cn("rounded-xl border bg-card p-5 shadow-premium", plan.highlighted && "border-hotel-purple")}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold font-display">{plan.name}</h3>
                  <span className="text-2xl font-bold font-display">€{plan.price}</span>
                </div>
                <p className="text-sm text-muted-foreground mb-3">{count} {count !== 1 ? t("admin.subscriptions.subscribersPlural") : t("admin.subscriptions.subscribers")}</p>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full bg-hotel-purple transition-all" style={{ width: `${totalNonSuspended > 0 ? (count / totalNonSuspended) * 100 : 0}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-semibold font-display">{t("admin.subscriptions.allSubscriptions")}</h2>
          <div className="flex gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder={t("common.status")} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("admin.clients.allStatus")}</SelectItem>
                <SelectItem value="active">{t("admin.clients.active")}</SelectItem>
                <SelectItem value="trialing">{t("admin.clients.trialing")}</SelectItem>
                <SelectItem value="past_due">{t("admin.clients.pastDue")}</SelectItem>
                <SelectItem value="suspended">{t("admin.clients.suspended")}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={planFilter} onValueChange={setPlanFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder={t("admin.clients.plan")} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("admin.clients.allPlans")}</SelectItem>
                <SelectItem value="starter">Starter</SelectItem>
                <SelectItem value="pro">Pro</SelectItem>
                <SelectItem value="business">Business</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="rounded-xl border bg-card shadow-premium overflow-hidden">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              {clients.length === 0 ? t("admin.subscriptions.noSubs") : t("admin.subscriptions.noMatch")}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("admin.subscriptions.client")}</TableHead>
                  <TableHead>{t("admin.subscriptions.owner")}</TableHead>
                  <TableHead>{t("admin.subscriptions.plan")}</TableHead>
                  <TableHead>{t("admin.subscriptions.amount")}</TableHead>
                  <TableHead>{t("common.status")}</TableHead>
                  <TableHead>{t("admin.subscriptions.since")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedItems.map(c => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.hotel_name}</TableCell>
                    <TableCell><div><span className="text-sm">{c.owner_name}</span><br /><span className="text-xs text-muted-foreground">{c.email}</span></div></TableCell>
                    <TableCell><span className="capitalize text-sm">{c.plan}</span></TableCell>
                    <TableCell className="font-medium">€{PLAN_PRICES[c.plan] || 0}/mo</TableCell>
                    <TableCell><StatusBadge status={c.status} /></TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(c.created_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
        <TablePagination totalItems={filtered.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
      </div>
    </div>
  );
}
