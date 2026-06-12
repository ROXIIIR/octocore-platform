import { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useHotelClient } from "@/hooks/useHotelClient";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const SETTING_KEYS = {
  description: "description",
  star_rating: "star_rating",
  address: "address",
  phone: "phone",
  contact_email: "contact_email",
  website: "website",
  checkin_time: "checkin_time",
  checkout_time: "checkout_time",
  currency: "currency",
  timezone: "timezone",
  notif_new_reservation: "notif_new_reservation",
  notif_cancellation: "notif_cancellation",
  notif_checkin: "notif_checkin",
  notif_checkout: "notif_checkout",
  notif_inbox: "notif_inbox",
  notif_payment: "notif_payment",
};

const DEFAULTS: Record<string, string> = {
  checkin_time: "15:00",
  checkout_time: "11:00",
  currency: "EUR (€)",
  timezone: "Europe/Lisbon (WET)",
  star_rating: "3",
  notif_new_reservation: "true",
  notif_cancellation: "true",
  notif_checkin: "true",
  notif_checkout: "true",
  notif_inbox: "true",
  notif_payment: "true",
};

export default function HotelSettings() {
  const { clientId, hotelName, loading: clientLoading } = useHotelClient();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [hotelNameLocal, setHotelNameLocal] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    const { data } = await supabase.from("hotel_settings").select("key, value").eq("client_id", clientId);
    const map: Record<string, string> = {};
    (data || []).forEach((r: any) => { map[r.key] = r.value; });
    setSettings(map);
    setHotelNameLocal(hotelName || "");
    setLoading(false);
  }, [clientId, hotelName]);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const get = (key: string) => settings[key] ?? DEFAULTS[key] ?? "";
  const set = (key: string, value: string) => setSettings(prev => ({ ...prev, [key]: value }));

  const saveSection = async (section: string, keys: string[]) => {
    if (!clientId) return;
    setSaving(section);

    // If section includes hotel name, update clients table
    if (section === "property") {
      await supabase.from("clients").update({ hotel_name: hotelNameLocal }).eq("id", clientId);
    }

    // Upsert settings
    const rows = keys.map(key => ({
      client_id: clientId,
      key,
      value: settings[key] ?? DEFAULTS[key] ?? "",
    }));

    for (const row of rows) {
      const { data: existing } = await supabase
        .from("hotel_settings")
        .select("id")
        .eq("client_id", clientId)
        .eq("key", row.key)
        .maybeSingle();

      if (existing) {
        await supabase.from("hotel_settings").update({ value: row.value }).eq("id", existing.id);
      } else {
        await supabase.from("hotel_settings").insert(row);
      }
    }

    setSaving(null);
    toast.success("Settings saved");
  };

  if (clientLoading || loading) {
    return <div className="flex items-center justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  const notifKeys = ["notif_new_reservation", "notif_cancellation", "notif_checkin", "notif_checkout", "notif_inbox", "notif_payment"];
  const notifLabels: Record<string, string> = {
    notif_new_reservation: "New reservation",
    notif_cancellation: "Cancellation",
    notif_checkin: "Guest check-in",
    notif_checkout: "Guest check-out",
    notif_inbox: "New inbox message",
    notif_payment: "Payment received",
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Hotel configuration and preferences" />
      <Tabs defaultValue="property" className="space-y-6">
        <TabsList className="flex-wrap">
          <TabsTrigger value="property">Property Profile</TabsTrigger>
          <TabsTrigger value="contact">Contact</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="property">
          <div className="rounded-xl border bg-card p-6 shadow-premium max-w-2xl space-y-5">
            <h3 className="font-semibold font-display">Property Profile</h3>
            <div className="space-y-4">
              <div className="space-y-2"><Label>Hotel Name</Label><Input value={hotelNameLocal} onChange={e => setHotelNameLocal(e.target.value)} /></div>
              <div className="space-y-2"><Label>Description</Label><Textarea value={get("description")} onChange={e => set("description", e.target.value)} rows={3} placeholder="Describe your property..." /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Star Rating</Label><Input value={get("star_rating")} onChange={e => set("star_rating", e.target.value)} type="number" min={1} max={5} /></div>
                <div className="space-y-2"><Label>Address</Label><Input value={get("address")} onChange={e => set("address", e.target.value)} placeholder="123 Main St" /></div>
              </div>
            </div>
            <Button className="bg-gradient-cta hover:opacity-90" disabled={saving === "property"} onClick={() => saveSection("property", ["description", "star_rating", "address"])}>
              {saving === "property" ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="contact">
          <div className="rounded-xl border bg-card p-6 shadow-premium max-w-2xl space-y-5">
            <h3 className="font-semibold font-display">Contact Details</h3>
            <div className="space-y-4">
              <div className="space-y-2"><Label>Phone</Label><Input value={get("phone")} onChange={e => set("phone", e.target.value)} placeholder="+1 555 123 4567" /></div>
              <div className="space-y-2"><Label>Email</Label><Input value={get("contact_email")} onChange={e => set("contact_email", e.target.value)} placeholder="reservations@hotel.com" /></div>
              <div className="space-y-2"><Label>Website</Label><Input value={get("website")} onChange={e => set("website", e.target.value)} placeholder="https://myhotel.com" /></div>
            </div>
            <Button className="bg-gradient-cta hover:opacity-90" disabled={saving === "contact"} onClick={() => saveSection("contact", ["phone", "contact_email", "website"])}>
              {saving === "contact" ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="preferences">
          <div className="rounded-xl border bg-card p-6 shadow-premium max-w-2xl space-y-5">
            <h3 className="font-semibold font-display">Preferences</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Default Check-in Time</Label><Input value={get("checkin_time")} onChange={e => set("checkin_time", e.target.value)} type="time" /></div>
                <div className="space-y-2"><Label>Default Check-out Time</Label><Input value={get("checkout_time")} onChange={e => set("checkout_time", e.target.value)} type="time" /></div>
              </div>
              <div className="space-y-2"><Label>Currency</Label><Input value={get("currency")} onChange={e => set("currency", e.target.value)} /></div>
              <div className="space-y-2"><Label>Timezone</Label><Input value={get("timezone")} onChange={e => set("timezone", e.target.value)} /></div>
            </div>
            <Button className="bg-gradient-cta hover:opacity-90" disabled={saving === "preferences"} onClick={() => saveSection("preferences", ["checkin_time", "checkout_time", "currency", "timezone"])}>
              {saving === "preferences" ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="notifications">
          <div className="rounded-xl border bg-card p-6 shadow-premium max-w-2xl space-y-5">
            <h3 className="font-semibold font-display">Notification Preferences</h3>
            <div className="space-y-4">
              {notifKeys.map(key => (
                <div key={key} className="flex items-center justify-between">
                  <Label>{notifLabels[key]}</Label>
                  <Switch checked={get(key) !== "false"} onCheckedChange={v => set(key, v ? "true" : "false")} />
                </div>
              ))}
            </div>
            <Button className="bg-gradient-cta hover:opacity-90" disabled={saving === "notifications"} onClick={() => saveSection("notifications", notifKeys)}>
              {saving === "notifications" ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
