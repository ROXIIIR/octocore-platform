import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/shared/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { logAudit } from "@/lib/audit";

const DEFAULT_SETTINGS: Record<string, string> = {
  platform_name: "OctoCore", support_email: "support@octocore.io", default_language: "English",
  maintenance_mode: "false", logo_url: "", favicon_url: "", primary_color: "#7C3AED", accent_color: "#F97316",
  currency: "EUR", trial_duration: "14", auto_suspend: "true", payment_reminders: "true",
  notif_new_signup: "true", notif_upgrade: "true", notif_payment_failed: "true", notif_trial_expiring: "true", notif_suspended: "true",
};

export default function AdminSettings() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<Record<string, string>>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    const { data, error } = await supabase.from("platform_settings").select("*");
    if (error) { toast.error("Failed to load settings"); }
    else if (data) {
      const loaded = { ...DEFAULT_SETTINGS };
      data.forEach((row: { key: string; value: string }) => { loaded[row.key] = row.value; });
      setSettings(loaded);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const update = (key: string, value: string) => setSettings(s => ({ ...s, [key]: value }));

  const saveSection = async (sectionName: string, keys: string[]) => {
    setSaving(sectionName);
    const upserts = keys.map(key => ({ key, value: settings[key] ?? DEFAULT_SETTINGS[key] ?? "" }));
    for (const item of upserts) {
      const { data: existing } = await supabase.from("platform_settings").select("id").eq("key", item.key).maybeSingle();
      if (existing) await supabase.from("platform_settings").update({ value: item.value }).eq("key", item.key);
      else await supabase.from("platform_settings").insert(item);
    }
    logAudit({ type: "admin_action", action: `Updated ${sectionName} settings`, target: "Platform Settings", metadata: keys.join(", ") });
    toast.success(`${sectionName} settings saved`);
    setSaving(null);
  };

  if (loading) {
    return <div className="flex items-center justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("admin.settings.title")} description={t("admin.settings.description")} />

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList>
          <TabsTrigger value="general">{t("admin.settings.general")}</TabsTrigger>
          <TabsTrigger value="branding">{t("admin.settings.branding")}</TabsTrigger>
          <TabsTrigger value="billing">{t("admin.settings.billingConfig")}</TabsTrigger>
          <TabsTrigger value="notifications">{t("admin.settings.notifications")}</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <div className="rounded-xl border bg-card p-6 shadow-premium max-w-2xl space-y-5">
            <h3 className="font-semibold font-display">{t("admin.settings.generalConfig")}</h3>
            <div className="space-y-4">
              <div className="space-y-2"><Label>{t("admin.settings.platformName")}</Label><Input value={settings.platform_name} onChange={e => update("platform_name", e.target.value)} /></div>
              <div className="space-y-2"><Label>{t("admin.settings.supportEmail")}</Label><Input value={settings.support_email} onChange={e => update("support_email", e.target.value)} /></div>
              <div className="space-y-2"><Label>{t("admin.settings.defaultLanguage")}</Label><Input value={settings.default_language} onChange={e => update("default_language", e.target.value)} /></div>
              <div className="flex items-center justify-between">
                <div><Label>{t("admin.settings.maintenanceMode")}</Label><p className="text-xs text-muted-foreground">{t("admin.settings.maintenanceDesc")}</p></div>
                <Switch checked={settings.maintenance_mode === "true"} onCheckedChange={v => update("maintenance_mode", v ? "true" : "false")} />
              </div>
            </div>
            <Button className="bg-gradient-cta hover:opacity-90" disabled={saving === "General"} onClick={() => saveSection("General", ["platform_name", "support_email", "default_language", "maintenance_mode"])}>
              {saving === "General" && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}{t("admin.settings.saveChanges")}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="branding">
          <div className="rounded-xl border bg-card p-6 shadow-premium max-w-2xl space-y-5">
            <h3 className="font-semibold font-display">{t("admin.settings.platformBranding")}</h3>
            <div className="space-y-4">
              <div className="space-y-2"><Label>{t("admin.settings.logoUrl")}</Label><Input placeholder="https://..." value={settings.logo_url} onChange={e => update("logo_url", e.target.value)} /></div>
              <div className="space-y-2"><Label>{t("admin.settings.faviconUrl")}</Label><Input placeholder="https://..." value={settings.favicon_url} onChange={e => update("favicon_url", e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>{t("admin.settings.primaryColor")}</Label><div className="flex gap-2"><Input value={settings.primary_color} onChange={e => update("primary_color", e.target.value)} /><div className="h-9 w-9 rounded-md border shrink-0" style={{ backgroundColor: settings.primary_color }} /></div></div>
                <div className="space-y-2"><Label>{t("admin.settings.accentColor")}</Label><div className="flex gap-2"><Input value={settings.accent_color} onChange={e => update("accent_color", e.target.value)} /><div className="h-9 w-9 rounded-md border shrink-0" style={{ backgroundColor: settings.accent_color }} /></div></div>
              </div>
            </div>
            <Button className="bg-gradient-cta hover:opacity-90" disabled={saving === "Branding"} onClick={() => saveSection("Branding", ["logo_url", "favicon_url", "primary_color", "accent_color"])}>
              {saving === "Branding" && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}{t("admin.settings.saveChanges")}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="billing">
          <div className="rounded-xl border bg-card p-6 shadow-premium max-w-2xl space-y-5">
            <h3 className="font-semibold font-display">{t("admin.settings.billingConfiguration")}</h3>
            <div className="space-y-4">
              <div className="space-y-2"><Label>{t("admin.settings.currency")}</Label><Input value={settings.currency} onChange={e => update("currency", e.target.value)} /></div>
              <div className="space-y-2"><Label>{t("admin.settings.trialDuration")}</Label><Input type="number" value={settings.trial_duration} onChange={e => update("trial_duration", e.target.value)} /></div>
              <div className="flex items-center justify-between"><div><Label>{t("admin.settings.autoSuspend")}</Label><p className="text-xs text-muted-foreground">{t("admin.settings.autoSuspendDesc")}</p></div><Switch checked={settings.auto_suspend === "true"} onCheckedChange={v => update("auto_suspend", v ? "true" : "false")} /></div>
              <div className="flex items-center justify-between"><div><Label>{t("admin.settings.paymentReminders")}</Label><p className="text-xs text-muted-foreground">{t("admin.settings.paymentRemindersDesc")}</p></div><Switch checked={settings.payment_reminders === "true"} onCheckedChange={v => update("payment_reminders", v ? "true" : "false")} /></div>
            </div>
            <Button className="bg-gradient-cta hover:opacity-90" disabled={saving === "Billing"} onClick={() => saveSection("Billing", ["currency", "trial_duration", "auto_suspend", "payment_reminders"])}>
              {saving === "Billing" && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}{t("admin.settings.saveChanges")}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="notifications">
          <div className="rounded-xl border bg-card p-6 shadow-premium max-w-2xl space-y-5">
            <h3 className="font-semibold font-display">{t("admin.settings.notificationSettings")}</h3>
            <div className="space-y-4">
              {[
                { key: "notif_new_signup", label: t("admin.settings.newSignup") },
                { key: "notif_upgrade", label: t("admin.settings.subUpgrade") },
                { key: "notif_payment_failed", label: t("admin.settings.paymentFailed") },
                { key: "notif_trial_expiring", label: t("admin.settings.trialExpiring") },
                { key: "notif_suspended", label: t("admin.settings.clientSuspended") },
              ].map(n => (
                <div key={n.key} className="flex items-center justify-between">
                  <Label>{n.label}</Label>
                  <Switch checked={settings[n.key] === "true"} onCheckedChange={v => update(n.key, v ? "true" : "false")} />
                </div>
              ))}
              <div className="border-t pt-4 mt-2">
                <div className="flex items-center justify-between">
                  <div className="pr-4">
                    <Label>Email trial expiry reminders</Label>
                    <p className="text-xs text-muted-foreground mt-1">
                      Send an email to hotel owners 2 days before, and on the day their trial expires. In-app notifications are always sent. Requires email infrastructure to be configured.
                    </p>
                  </div>
                  <Switch
                    checked={settings.trial_email_notifications_enabled === "true"}
                    onCheckedChange={v => update("trial_email_notifications_enabled", v ? "true" : "false")}
                  />
                </div>
              </div>
            </div>
            <Button className="bg-gradient-cta hover:opacity-90" disabled={saving === "Notifications"} onClick={() => saveSection("Notifications", ["notif_new_signup", "notif_upgrade", "notif_payment_failed", "notif_trial_expiring", "notif_suspended", "trial_email_notifications_enabled"])}>
              {saving === "Notifications" && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}{t("admin.settings.saveChanges")}
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
