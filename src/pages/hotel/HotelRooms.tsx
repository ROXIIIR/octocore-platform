import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Search, BedDouble, Pencil, Trash2, CalendarRange, Lock } from "lucide-react";
import { useHotelClient } from "@/hooks/useHotelClient";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Constants } from "@/integrations/supabase/types";
import { usePlan } from "@/hooks/usePlan";
import { Link } from "react-router-dom";
import { OverLimitNotice } from "@/components/shared/OverLimitNotice";

type RoomStatus = "available" | "occupied" | "maintenance" | "cleaning";
type RoomType = "single" | "double" | "twin" | "triple" | "quadruple" | "apartment";

interface Room {
  id: string;
  name: string;
  type: RoomType;
  status: RoomStatus;
  capacity: number;
  price_per_night: number;
  floor: number | null;
  amenities: string[] | null;
  notes: string | null;
}

const roomTypes = Constants.public.Enums.room_type;
const roomStatuses = Constants.public.Enums.room_status;

const emptyForm = { name: "", type: "double" as RoomType, capacity: 2, price_per_night: 0, floor: 1, amenities: "", notes: "" };

export default function HotelRooms() {
  const navigate = useNavigate();
  const { clientId, loading: clientLoading } = useHotelClient();
  const { roomLimit, config: planConfig, loading: planLoading } = usePlan();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const atLimit = !planLoading && rooms.length >= roomLimit;
  const limitLabel = roomLimit === Infinity ? "Unlimited" : roomLimit;

  const fetchRooms = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    const { data } = await supabase.from("rooms").select("id, name, type, status, capacity, price_per_night, floor, amenities, notes").eq("client_id", clientId).order("name");
    setRooms((data || []) as Room[]);
    setLoading(false);
  }, [clientId]);

  useEffect(() => { fetchRooms(); }, [fetchRooms]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) return;
    if (rooms.length >= roomLimit) {
      toast.error(`Your ${planConfig?.name ?? ""} plan is limited to ${limitLabel} rooms. Upgrade to add more.`);
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("rooms").insert({
      client_id: clientId,
      name: form.name,
      type: form.type,
      capacity: form.capacity,
      price_per_night: form.price_per_night,
      floor: form.floor,
      amenities: form.amenities ? form.amenities.split(",").map(s => s.trim()).filter(Boolean) : [],
      notes: form.notes || null,
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Room added");
    setAddOpen(false);
    setForm(emptyForm);
    fetchRooms();
  };

  const handleDelete = async (e: React.MouseEvent, r: Room) => {
    e.stopPropagation();
    if (!confirm(`Delete room "${r.name}"?`)) return;
    const { error } = await supabase.from("rooms").delete().eq("id", r.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Room deleted");
    fetchRooms();
  };

  const handleStatusChange = async (r: Room, newStatus: RoomStatus) => {
    const { error } = await supabase.from("rooms").update({ status: newStatus }).eq("id", r.id);
    if (error) { toast.error(error.message); return; }
    toast.success(`Status changed to ${newStatus}`);
    fetchRooms();
  };

  const filtered = rooms.filter(r => {
    const matchesSearch = r.name.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "all" || r.type === typeFilter;
    return matchesSearch && matchesType;
  });

  if (clientLoading || loading) {
    return <div className="flex items-center justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Rooms" description={planLoading ? "Room inventory and availability management" : `Room inventory and availability management · ${rooms.length}/${limitLabel} rooms used`}>
        {atLimit ? (
          <Button asChild variant="outline" className="border-hotel-orange text-hotel-orange">
            <Link to="/hotel/subscription"><Lock className="h-4 w-4 mr-2" />Upgrade to add more</Link>
          </Button>
        ) : (
          <Dialog open={addOpen} onOpenChange={o => { setAddOpen(o); if (!o) setForm(emptyForm); }}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-orange hover:opacity-90 text-accent-foreground"><Plus className="h-4 w-4 mr-2" />Add Room</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle className="font-display">Add Room</DialogTitle></DialogHeader>
              <form className="space-y-4" onSubmit={handleAdd}>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Room Name</Label><Input placeholder="Suite 204" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required /></div>
                  <div className="space-y-2"><Label>Type</Label>
                    <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v as RoomType }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{roomTypes.map(t => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-2"><Label>Capacity</Label><Input type="number" min={1} value={form.capacity} onChange={e => setForm(f => ({ ...f, capacity: +e.target.value }))} /></div>
                  <div className="space-y-2"><Label>Default price (€)</Label><Input type="number" min={0} step="0.01" value={form.price_per_night} onChange={e => setForm(f => ({ ...f, price_per_night: +e.target.value }))} /></div>
                  <div className="space-y-2"><Label>Floor</Label><Input type="number" value={form.floor} onChange={e => setForm(f => ({ ...f, floor: +e.target.value }))} /></div>
                </div>
                <p className="text-xs text-muted-foreground -mt-2">The default price is used as a fallback when no calendar override exists for a date. Configure dynamic pricing after creating the room.</p>
                <div className="space-y-2"><Label>Amenities (comma-separated)</Label><Input placeholder="WiFi, TV, Mini Bar" value={form.amenities} onChange={e => setForm(f => ({ ...f, amenities: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Notes</Label><Textarea placeholder="Any notes..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>
                <Button type="submit" className="w-full bg-gradient-cta hover:opacity-90" disabled={saving}>{saving ? "Saving..." : "Add Room"}</Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </PageHeader>

      {rooms.length > roomLimit ? (
        <OverLimitNotice
          count={rooms.length}
          limit={roomLimit}
          planName={planConfig?.name ?? null}
          blockedAction="rooms and reservations"
        />
      ) : atLimit && (
        <div className="rounded-xl border border-hotel-orange/40 bg-hotel-orange/5 p-4 flex items-start gap-3">
          <Lock className="h-5 w-5 text-hotel-orange shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-medium text-sm">Room limit reached on the {planConfig?.name} plan</p>
            <p className="text-xs text-muted-foreground">
              You're using {rooms.length} of {limitLabel} rooms.{" "}
              <Link to="/hotel/subscription" className="text-hotel-orange font-medium underline">Upgrade your plan</Link> to add more rooms.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search rooms..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-[140px]"><SelectValue placeholder="Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {roomTypes.map(t => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <BedDouble className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="text-lg font-medium">{rooms.length === 0 ? "No rooms yet" : "No rooms match your filters"}</p>
          <p className="text-sm mt-1">{rooms.length === 0 ? "Add your first room to get started." : "Try changing your search or filter."}</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(r => (
            <div
              key={r.id}
              className="rounded-xl border bg-card p-5 shadow-premium hover:shadow-premium-lg transition-shadow cursor-pointer"
              onClick={() => navigate(`/hotel/rooms/${r.id}`)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-hotel-purple-light p-2.5"><BedDouble className="h-5 w-5 text-hotel-purple" /></div>
                  <div><h3 className="font-semibold font-display">{r.name}</h3><p className="text-xs text-muted-foreground capitalize">{r.type}{r.floor ? ` · Floor ${r.floor}` : ""}</p></div>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Capacity: {r.capacity}</span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-hotel-purple bg-hotel-purple-light px-2 py-1 rounded-full">
                  <CalendarRange className="h-3 w-3" />Dynamic pricing
                </span>
              </div>
              {r.amenities && r.amenities.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-3">
                  {r.amenities.slice(0, 3).map(a => <span key={a} className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{a}</span>)}
                  {r.amenities.length > 3 && <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">+{r.amenities.length - 3}</span>}
                </div>
              )}
              <div className="flex gap-2 mt-4 pt-3 border-t" onClick={e => e.stopPropagation()}>
                <Button variant="outline" size="sm" className="flex-1" onClick={() => navigate(`/hotel/rooms/${r.id}`)}>
                  <Pencil className="h-3.5 w-3.5 mr-1.5" />Edit
                </Button>
                <Select value={r.status} onValueChange={v => handleStatusChange(r, v as RoomStatus)}>
                  <SelectTrigger className="flex-1 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>{roomStatuses.map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                </Select>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={(e) => handleDelete(e, r)}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
