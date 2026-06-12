import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { logAudit } from "@/lib/audit";
import { Loader2, Clock, Sparkles } from "lucide-react";

type ClientPlan = "starter" | "pro" | "business";

interface Client {
  id: string;
  hotel_name: string;
  plan: string;
  trial_ends_at?: string | null;
}

export function ExtendTrialDialog({
  client,
  open,
  onOpenChange,
  onSuccess,
}: {
  client: Client | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSuccess: () => void;
}) {
  const [days, setDays] = useState(7);
  const [saving, setSaving] = useState(false);

  const handleExtend = async () => {
    if (!client) return;
    if (days < 1 || days > 365) {
      toast.error("Days must be between 1 and 365");
      return;
    }
    setSaving(true);
    // RPC not in generated types yet — cast through unknown.
    const { data, error } = await (supabase as unknown as {
      rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: string | null; error: { message: string } | null }>;
    }).rpc("admin_extend_trial", { _client_id: client.id, _days: days });

    setSaving(false);
    if (error) {
      toast.error(error.message || "Failed to extend trial");
      return;
    }
    toast.success(`Trial extended by ${days} day${days === 1 ? "" : "s"}`);
    logAudit({
      type: "admin_action",
      action: `Extended trial by ${days} day${days === 1 ? "" : "s"}`,
      target: client.hotel_name,
      metadata: `New trial end: ${data}`,
    });
    onSuccess();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <Clock className="h-5 w-5 text-hotel-purple" />
            Extend trial
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Extend the trial for <span className="font-medium text-foreground">{client?.hotel_name}</span>.
            Current end: <span className="font-medium text-foreground">
              {client?.trial_ends_at ? new Date(client.trial_ends_at).toLocaleDateString() : "—"}
            </span>
          </p>
          <div className="space-y-2">
            <Label htmlFor="extend-days">Add days</Label>
            <Input
              id="extend-days"
              type="number"
              min={1}
              max={365}
              value={days}
              onChange={(e) => setDays(parseInt(e.target.value || "0", 10))}
            />
            <div className="flex gap-2 flex-wrap pt-1">
              {[7, 14, 30].map((n) => (
                <Button key={n} type="button" variant="outline" size="sm" onClick={() => setDays(n)}>
                  +{n} days
                </Button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleExtend} disabled={saving} className="bg-gradient-cta hover:opacity-90">
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Extend
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ChangePlanDialog({
  client,
  open,
  onOpenChange,
  onSuccess,
}: {
  client: Client | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSuccess: () => void;
}) {
  const [plan, setPlan] = useState<ClientPlan>((client?.plan as ClientPlan) || "starter");
  const [saving, setSaving] = useState(false);

  const handleChange = async () => {
    if (!client) return;
    setSaving(true);
    const { error } = await (supabase as unknown as {
      rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
    }).rpc("admin_change_plan", { _client_id: client.id, _plan: plan });

    setSaving(false);
    if (error) {
      toast.error(error.message || "Failed to change plan");
      return;
    }
    toast.success(`Plan changed to ${plan}`);
    logAudit({
      type: "subscription_change",
      action: `Changed plan from ${client.plan} to ${plan}`,
      target: client.hotel_name,
      metadata: `Previous: ${client.plan}, New: ${plan}`,
    });
    onSuccess();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (v && client) setPlan(client.plan as ClientPlan); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-hotel-purple" />
            Change plan
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Change the plan for <span className="font-medium text-foreground">{client?.hotel_name}</span>.
            Current: <span className="font-medium text-foreground capitalize">{client?.plan}</span>
          </p>
          <div className="space-y-2">
            <Label>New plan</Label>
            <Select value={plan} onValueChange={(v) => setPlan(v as ClientPlan)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="starter">Starter — €29/mo</SelectItem>
                <SelectItem value="pro">Pro — €79/mo</SelectItem>
                <SelectItem value="business">Business — €149/mo</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button
            onClick={handleChange}
            disabled={saving || plan === client?.plan}
            className="bg-gradient-cta hover:opacity-90"
          >
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Change plan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
