import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { KPICard } from "@/components/shared/KPICard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageHeader } from "@/components/shared/PageHeader";
import { Users, CreditCard, TrendingUp, TrendingDown, AlertTriangle, Activity, Loader2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";

type Client = Tables<"clients">;

const PLAN_PRICES: Record<string, number> = { starter: 29, pro: 79, business: 149 };

export default function AdminDashboard() {
  const { t } = useTranslation();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data, error } = await supabase.from("clients").select("*").order("created_at", { ascending: false });
      if (error) toast.error("Failed to load dashboard data");
      else setClients(data || []);
      setLoading(false);
    };
    fetch();
  }, []);

  const totalClients = clients.length;
  const activeSubs = clients.filter(c => c.status === "active").length;
  const trialClients = clients.filter(c => c.status === "trialing").length;
  const suspendedClients = clients.filter(c => c.status === "suspended").length;
  const pastDueClients = clients.filter(c => c.status === "past_due").length;
  const mrr = clients.filter(c => c.status === "active").reduce((sum, c) => sum + (PLAN_PRICES[c.plan] || 0), 0);

  const starterCount = clients.filter(c => c.plan === "starter" && c.status !== "suspended").length;
  const proCount = clients.filter(c => c.plan === "pro" && c.status !== "suspended").length;
  const businessCount = clients.filter(c => c.plan === "business" && c.status !== "suspended").length;

  const planDistribution = [
    { name: "Starter", value: starterCount, color: "hsl(25, 95%, 53%)" },
    { name: "Pro", value: proCount, color: "hsl(265, 70%, 50%)" },
    { name: "Business", value: businessCount, color: "hsl(230, 25%, 12%)" },
  ];

  const mrrTrend = (() => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const now = new Date();
    const trendData: { month: string; mrr: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = months[d.getMonth()];
      const endOfMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      const activeByThen = clients.filter(c => {
        const created = new Date(c.created_at);
        return created <= endOfMonth && c.status !== "suspended";
      });
      const monthMrr = activeByThen.reduce((sum, c) => sum + (PLAN_PRICES[c.plan] || 0), 0);
      trendData.push({ month: label, mrr: monthMrr });
    }
    return trendData;
  })();

  const recentClients = clients.slice(0, 5);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("dashboard.admin.title")} description={t("dashboard.admin.description")} />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard icon={Users} title={t("dashboard.admin.totalClients")} value={totalClients} change={`${activeSubs} ${t("admin.clients.active").toLowerCase()}`} changeType="positive" />
        <KPICard icon={CreditCard} title={t("dashboard.admin.activeSubs")} value={activeSubs} change={`${trialClients} ${t("admin.clients.trialing").toLowerCase()}`} changeType="positive" iconColor="bg-hotel-orange/10 dark:bg-hotel-orange/20" iconClassName="text-hotel-orange" />
        <KPICard icon={TrendingUp} title={t("dashboard.admin.mrr")} value={`€${mrr.toLocaleString()}`} change={`${activeSubs} ${t("admin.clients.active").toLowerCase()}`} changeType="positive" />
        <KPICard icon={TrendingDown} title={t("admin.subscriptions.pastDue")} value={pastDueClients} change={pastDueClients > 0 ? t("admin.subscriptions.requireAction", { count: pastDueClients }) : t("admin.subscriptions.allGood")} changeType={pastDueClients > 0 ? "negative" : "positive"} iconColor="bg-destructive/10 dark:bg-destructive/20" iconClassName="text-destructive" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border bg-card p-5 shadow-premium">
          <h3 className="font-semibold font-display mb-4">{t("dashboard.admin.mrrChart")}</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={mrrTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(230, 15%, 92%)" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="hsl(230, 10%, 46%)" />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(230, 10%, 46%)" tickFormatter={v => `€${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: number) => [`€${v.toLocaleString()}`, t("dashboard.admin.mrr")]} />
              <Bar dataKey="mrr" fill="hsl(265, 70%, 50%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-premium">
          <h3 className="font-semibold font-display mb-4">{t("dashboard.admin.planDist")}</h3>
          {totalClients === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">{t("admin.clients.noClients")}</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={planDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value" paddingAngle={3}>
                    {planDistribution.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-4 mt-2">
                {planDistribution.map(p => (
                  <div key={p.name} className="flex items-center gap-1.5 text-xs">
                    <div className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                    <span className="text-muted-foreground">{p.name} ({p.value})</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-xl border bg-card p-5 shadow-premium">
          <h3 className="font-semibold font-display mb-4">{t("dashboard.admin.recentActivity")}</h3>
          {recentClients.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("admin.clients.noClients")}</p>
          ) : (
            <div className="space-y-3">
              {recentClients.map(c => (
                <div key={c.id} className="flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{c.hotel_name}</p>
                    <p className="text-xs text-muted-foreground">{c.owner_name}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={c.status} />
                    <span className="text-xs text-muted-foreground capitalize">{c.plan}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-premium">
          <h3 className="font-semibold font-display mb-4">{t("dashboard.admin.clientOverview")}</h3>
          <div className="space-y-3">
            {recentClients.map(c => (
              <div key={c.id} className="flex items-start gap-3 text-sm">
                <Activity className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <div className="flex-1">
                  <p>{c.hotel_name} — <span className="capitalize">{c.plan}</span></p>
                  <p className="text-xs text-muted-foreground">{new Date(c.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-xl border bg-card p-5 shadow-premium text-center">
          <AlertTriangle className="h-5 w-5 text-hotel-warning mx-auto mb-2" />
          <p className="text-2xl font-bold font-display">{suspendedClients}</p>
          <p className="text-xs text-muted-foreground">{t("dashboard.admin.suspended")}</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-premium text-center">
          <Activity className="h-5 w-5 text-hotel-info mx-auto mb-2" />
          <p className="text-2xl font-bold font-display">{trialClients}</p>
          <p className="text-xs text-muted-foreground">{t("dashboard.admin.activeTrials")}</p>
        </div>
        <div className="rounded-xl border bg-card p-5 shadow-premium text-center">
          <TrendingUp className="h-5 w-5 text-hotel-success mx-auto mb-2" />
          <p className="text-2xl font-bold font-display">99.9%</p>
          <p className="text-xs text-muted-foreground">{t("dashboard.admin.uptime")}</p>
        </div>
      </div>
    </div>
  );
}
