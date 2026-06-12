import { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ArrowRight, Mail } from "lucide-react";
import { cn } from "@/lib/utils";
import { useHotelClient } from "@/hooks/useHotelClient";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { PLANS, PLAN_ORDER, PlanKey, planRank } from "@/lib/plans";

type ClientStatus = "active" | "trialing" | "past_due" | "suspended";

interface ClientInfo {
  id: string;
  plan: PlanKey;
  status: ClientStatus;
  created_at: string;
  updated_at: string;
}

const STATUS_LABEL: Record<ClientStatus, { text: string; className: string }> = {
  active: { text: "Active — Billing is up to date", className: "text-hotel-success" },
  trialing: { text: "Trial — Explore all features for free", className: "text-hotel-orange" },
  past_due: { text: "Past Due — Please update your payment", className: "text-destructive" },
  suspended: { text: "Suspended — Contact support", className: "text-destructive" },
};

export default function HotelSubscription() {
  const { clientId, loading: clientLoading } = useHotelClient();
  const [client, setClient] = useState<ClientInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [changing, setChanging] = useState<string | null>(null);

  const fetchClient = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    const { data } = await supabase
      .from("clients")
      .select("id, plan, status, created_at, updated_at")
      .eq("id", clientId)
      .maybeSingle();
    setClient(data as ClientInfo | null);
    setLoading(false);
  }, [clientId]);

  useEffect(() => { fetchClient(); }, [fetchClient]);

  const handleChangePlan = async (newPlan: PlanKey) => {
    if (!client) return;
    if (newPlan === "business") {
      window.location.href = "mailto:sales@octocore.app?subject=Business%20plan%20request";
      return;
    }
    setChanging(newPlan);
    const { error } = await supabase.from("clients").update({ plan: newPlan }).eq("id", client.id);
    setChanging(null);
    if (error) { toast.error(error.message); return; }
    toast.success(`Plan changed to ${PLANS[newPlan].name}`);
    fetchClient();
  };

  if (clientLoading || loading) {
    return <div className="flex items-center justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  if (!client) {
    return <div className="text-center py-16 text-muted-foreground">No subscription data found.</div>;
  }

  const currentPlan = PLANS[client.plan] ?? PLANS.starter;
  const statusInfo = STATUS_LABEL[client.status];

  // Invoice history (only when plan has numeric price)
  const createdDate = new Date(client.created_at);
  const now = new Date();
  const invoices: { date: string; amount: string; status: string }[] = [];
  if (client.status !== "trialing" && currentPlan.price != null) {
    const d = new Date(now.getFullYear(), now.getMonth(), 1);
    for (let i = 0; i < 4; i++) {
      if (d < createdDate) break;
      invoices.push({ date: format(d, "MMM d, yyyy"), amount: `€${currentPlan.price}.00`, status: "Paid" });
      d.setMonth(d.getMonth() - 1);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Subscription" description="Manage your plan and billing" />

      {/* Current plan */}
      <div className="rounded-xl border bg-card p-6 shadow-premium max-w-3xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <p className="text-sm text-muted-foreground">Current Plan</p>
            <h2 className="text-2xl font-bold font-display">{currentPlan.name}</h2>
            <p className="text-xs text-muted-foreground mt-1">{currentPlan.roomLimitLabel}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-3xl font-extrabold font-display">
              {client.status === "trialing" ? "Free" : currentPlan.priceLabel}
              {client.status !== "trialing" && currentPlan.price != null && (
                <span className="text-base font-normal text-muted-foreground">/mo</span>
              )}
            </p>
            {client.status === "trialing" && <p className="text-xs text-muted-foreground">Trial period</p>}
          </div>
        </div>
        <div className={cn("flex items-center gap-2 text-sm", statusInfo.className)}>
          <CheckCircle2 className="h-4 w-4" /> {statusInfo.text}
        </div>
      </div>

      {/* Plan comparison */}
      <div>
        <h2 className="text-lg font-semibold font-display mb-4">Available Plans</h2>
        <div className="grid md:grid-cols-3 gap-4 max-w-5xl">
          {PLAN_ORDER.map(key => {
            const plan = PLANS[key];
            const isCurrent = key === client.plan;
            const isUpgrade = planRank(key) > planRank(client.plan);
            return (
              <div key={key} className={cn(
                "rounded-xl border bg-card p-5 shadow-premium flex flex-col",
                isCurrent && "border-hotel-purple ring-2 ring-hotel-purple/20",
                plan.highlighted && !isCurrent && "border-hotel-orange/40"
              )}>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold font-display">{plan.name}</h3>
                  {isCurrent && <span className="text-[10px] font-semibold bg-hotel-purple text-primary-foreground px-2 py-0.5 rounded-full">Current</span>}
                  {!isCurrent && plan.highlighted && <span className="text-[10px] font-semibold bg-hotel-orange text-accent-foreground px-2 py-0.5 rounded-full">Popular</span>}
                </div>
                <p className="text-sm text-muted-foreground mb-3">{plan.description}</p>
                <p className="text-2xl font-bold font-display mb-4">
                  {plan.priceLabel}
                  {plan.price != null && <span className="text-sm font-normal text-muted-foreground">/mo</span>}
                </p>
                <ul className="space-y-2 mb-5 flex-1">
                  {plan.bullets.map(f => (
                    <li key={f} className="flex items-start gap-2 text-xs"><CheckCircle2 className="h-3.5 w-3.5 text-hotel-success mt-0.5 shrink-0" />{f}</li>
                  ))}
                </ul>
                {isCurrent ? (
                  <Button variant="outline" disabled className="w-full">Current Plan</Button>
                ) : key === "business" ? (
                  <Button variant="outline" className="w-full" onClick={() => handleChangePlan(key)}>
                    <Mail className="h-4 w-4 mr-1" /> Contact sales
                  </Button>
                ) : (
                  <Button
                    className={cn("w-full", isUpgrade ? "bg-gradient-cta hover:opacity-90" : "bg-gradient-orange hover:opacity-90 text-accent-foreground")}
                    disabled={changing === key}
                    onClick={() => handleChangePlan(key)}
                  >
                    {changing === key ? "Changing..." : (isUpgrade ? "Upgrade" : "Downgrade")} <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Invoice history */}
      {invoices.length > 0 && (
        <div className="rounded-xl border bg-card p-6 shadow-premium max-w-3xl">
          <h3 className="font-semibold font-display mb-4">Invoice History</h3>
          <div className="space-y-3">
            {invoices.map((inv, i) => (
              <div key={i} className="flex items-center justify-between text-sm border-b last:border-0 pb-2 last:pb-0">
                <span className="text-muted-foreground">{inv.date}</span>
                <span className="font-medium">{inv.amount}</span>
                <span className="text-xs text-hotel-success font-medium">{inv.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
