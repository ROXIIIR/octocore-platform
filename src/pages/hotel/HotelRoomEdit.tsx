import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, BedDouble, CalendarRange, Save, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useHotelClient } from "@/hooks/useHotelClient";
import { toast } from "sonner";
import { Constants } from "@/integrations/supabase/types";
import { RoomPricingCalendar } from "@/components/rooms/RoomPricingCalendar";

type RoomType = "single" | "double" | "twin" | "triple" | "quadruple" | "apartment";

const roomTypes = Constants.public.Enums.room_type;

export default function HotelRoomEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { clientId, loading: clientLoading } = useHotelClient();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<"details" | "pricing">("details");

  const [form, setForm] = useState({
    name: "",
    type: "double" as RoomType,
    capacity: 2,
    price_per_night: 0,
    floor: 1,
    amenities: "",
    notes: "",
  });

  const fetchRoom = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    const { data, error } = await supabase.from("rooms").select("*").eq("id", id).maybeSingle();
    setLoading(false);
    if (error || !data) { toast.error("Room not found"); navigate("/hotel/rooms"); return; }
    setForm({
      name: data.name,
      type: data.type as RoomType,
      capacity: data.capacity,
      price_per_night: Number(data.price_per_night),
      floor: data.floor ?? 1,
      amenities: (data.amenities || []).join(", "),
      notes: data.notes || "",
    });
  }, [id, navigate]);

  useEffect(() => { fetchRoom(); }, [fetchRoom]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    const { error } = await supabase.from("rooms").update({
      name: form.name,
      type: form.type,
      capacity: form.capacity,
      price_per_night: form.price_per_night,
      floor: form.floor,
      amenities: form.amenities ? form.amenities.split(",").map(s => s.trim()).filter(Boolean) : [],
      notes: form.notes || null,
    }).eq("id", id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Room updated");
  };

  const handleDelete = async () => {
    if (!id) return;
    if (!confirm(`Delete room "${form.name}"? This will also remove all pricing overrides.`)) return;
    const { error } = await supabase.from("rooms").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Room deleted");
    navigate("/hotel/rooms");
  };

  if (clientLoading || loading) {
    return <div className="flex items-center justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/hotel/rooms")}><ArrowLeft className="h-4 w-4" /></Button>
          <div className="rounded-lg bg-hotel-purple-light p-2.5"><BedDouble className="h-5 w-5 text-hotel-purple" /></div>
          <div>
            <h1 className="text-2xl font-bold font-display">{form.name || "Untitled room"}</h1>
            <p className="text-sm text-muted-foreground capitalize">{form.type} · Floor {form.floor} · Capacity {form.capacity}</p>
          </div>
        </div>
        <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={handleDelete}>
          <Trash2 className="h-4 w-4 mr-1.5" />Delete room
        </Button>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as "details" | "pricing")}>
        <TabsList className="grid w-full sm:w-auto grid-cols-2">
          <TabsTrigger value="details" className="gap-2"><BedDouble className="h-4 w-4" />Details</TabsTrigger>
          <TabsTrigger value="pricing" className="gap-2"><CalendarRange className="h-4 w-4" />Pricing</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="mt-6">
          <form onSubmit={handleSave} className="rounded-xl border bg-card p-6 shadow-premium space-y-5 max-w-3xl">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Room Name</Label>
                <Input placeholder="Suite 204" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v as RoomType }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{roomTypes.map(t => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-2"><Label>Capacity</Label><Input type="number" min={1} value={form.capacity} onChange={e => setForm(f => ({ ...f, capacity: +e.target.value }))} /></div>
              <div className="space-y-2"><Label>Floor</Label><Input type="number" value={form.floor} onChange={e => setForm(f => ({ ...f, floor: +e.target.value }))} /></div>
              <div className="space-y-2">
                <Label>Default price (€)</Label>
                <Input type="number" min={0} step="0.01" value={form.price_per_night} onChange={e => setForm(f => ({ ...f, price_per_night: +e.target.value }))} />
              </div>
            </div>
            <p className="text-xs text-muted-foreground -mt-2">
              The default price is a fallback. Prices set in the <button type="button" onClick={() => setTab("pricing")} className="text-primary underline">Pricing calendar</button> always override it.
            </p>
            <div className="space-y-2"><Label>Amenities (comma-separated)</Label><Input placeholder="WiFi, TV, Mini Bar" value={form.amenities} onChange={e => setForm(f => ({ ...f, amenities: e.target.value }))} /></div>
            <div className="space-y-2"><Label>Notes</Label><Textarea placeholder="Any notes..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={3} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => navigate("/hotel/rooms")}>Cancel</Button>
              <Button type="submit" disabled={saving} className="bg-gradient-cta hover:opacity-90">
                <Save className="h-4 w-4 mr-1.5" />{saving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </form>
        </TabsContent>

        <TabsContent value="pricing" className="mt-6">
          {clientId && id && (
            <RoomPricingCalendar roomId={id} clientId={clientId} basePrice={form.price_per_night} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
