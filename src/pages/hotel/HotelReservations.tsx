import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Search, Eye, MoreHorizontal, Trash2, BadgeCheck, Bot, Clock } from "lucide-react";
import { TablePagination, paginateArray } from "@/components/shared/TablePagination";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useIsMobile } from "@/hooks/use-mobile";
import { useHotelClient } from "@/hooks/useHotelClient";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { differenceInDays, format } from "date-fns";
import { cn } from "@/lib/utils";
import { useRoomUsage } from "@/hooks/useRoomUsage";
import { OverLimitNotice } from "@/components/shared/OverLimitNotice";

type ReservationStatus = "confirmed" | "pending" | "checked_in" | "checked_out" | "cancelled";
type SourceChannel = "ai_bot" | "manual" | "booking_com" | "airbnb";

interface Reservation {
  id: string;
  client_id: string;
  guest_id: string | null;
  room_id: string | null;
  guest_name: string;
  room_name: string | null;
  check_in: string;
  check_out: string;
  status: ReservationStatus;
  total_price: number;
  source: SourceChannel | null;
  notes: string | null;
  advance_amount: number;
  advance_paid: boolean;
  advance_reference: string | null;
  advance_confirmed_at: string | null;
  created_at: string;
  updated_at: string;
}

interface Room {
  id: string;
  name: string;
  status: string;
}

const emptyForm = {
  guest_name: "",
  room_id: "",
  room_name: "",
  check_in: "",
  check_out: "",
  source: "manual" as SourceChannel,
  total_price: "",
  notes: "",
};

// A chatbot-sourced reservation comes from the AI bot funnel.
const isChatbotSource = (s: SourceChannel | null) => s === "ai_bot";

export default function HotelReservations() {
  const { clientId, loading: clientLoading } = useHotelClient();
  const roomUsage = useRoomUsage();
  const isMobile = useIsMobile();

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selected, setSelected] = useState<Reservation | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);

  // Advance confirmation dialog state
  const [advanceTarget, setAdvanceTarget] = useState<Reservation | null>(null);
  const [advanceMode, setAdvanceMode] = useState<"amount" | "percent">("amount");
  const [advanceAmount, setAdvanceAmount] = useState<string>("");
  const [advancePercent, setAdvancePercent] = useState<string>("30");
  const [advanceReference, setAdvanceReference] = useState<string>("");
  const [advanceSaving, setAdvanceSaving] = useState(false);

  const fetchData = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    const [resRes, roomsRes] = await Promise.all([
      supabase.from("reservations").select("*").eq("client_id", clientId).order("check_in", { ascending: false }),
      supabase.from("rooms").select("id, name, status").eq("client_id", clientId).order("name"),
    ]);
    setReservations((resRes.data || []) as Reservation[]);
    setRooms((roomsRes.data || []) as Room[]);
    setLoading(false);
  }, [clientId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filtered = reservations.filter(r => {
    const matchesSearch = r.guest_name.toLowerCase().includes(search.toLowerCase()) || r.id.toLowerCase().includes(search.toLowerCase());
    let matchesStatus = true;
    if (statusFilter === "awaiting_advance") {
      matchesStatus = isChatbotSource(r.source) && !r.advance_paid && r.status !== "cancelled" && r.status !== "checked_out";
    } else if (statusFilter !== "all") {
      matchesStatus = r.status === statusFilter;
    }
    return matchesSearch && matchesStatus;
  });

  useEffect(() => { setCurrentPage(1); }, [search, statusFilter]);

  const paginatedItems = paginateArray(filtered, currentPage, pageSize);

  const awaitingCount = reservations.filter(r =>
    isChatbotSource(r.source) && !r.advance_paid && r.status !== "cancelled" && r.status !== "checked_out"
  ).length;

  const nightsCount = (checkIn: string, checkOut: string) => {
    if (!checkIn || !checkOut) return 0;
    return Math.max(differenceInDays(new Date(checkOut), new Date(checkIn)), 0);
  };

  // ---------- CREATE ----------
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) return;
    if (roomUsage.overLimit) {
      toast.error(
        `Your hotel has ${roomUsage.count} rooms but the ${roomUsage.planName ?? "current"} plan allows only ${roomUsage.roomLimit}. Remove rooms or upgrade your plan to add new reservations.`
      );
      return;
    }
    if (!form.guest_name || !form.check_in || !form.check_out) {
      toast.error("Please fill in guest name, check-in, and check-out dates.");
      return;
    }
    const selectedRoom = rooms.find(r => r.id === form.room_id);
    const { error } = await supabase.from("reservations").insert({
      client_id: clientId,
      guest_name: form.guest_name,
      room_id: form.room_id || null,
      room_name: selectedRoom?.name || null,
      check_in: form.check_in,
      check_out: form.check_out,
      source: form.source as SourceChannel,
      total_price: parseFloat(form.total_price) || 0,
      notes: form.notes || null,
      status: "pending" as ReservationStatus,
    });
    if (error) { toast.error(error.message); return; }
    toast.success("Reservation created");
    setCreateOpen(false);
    setForm(emptyForm);
    fetchData();
  };

  // ---------- EDIT ----------
  const openEdit = (r: Reservation) => {
    setForm({
      guest_name: r.guest_name,
      room_id: r.room_id || "",
      room_name: r.room_name || "",
      check_in: r.check_in,
      check_out: r.check_out,
      source: (r.source || "manual") as SourceChannel,
      total_price: String(r.total_price || 0),
      notes: r.notes || "",
    });
    setSelected(r);
    setEditOpen(true);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const selectedRoom = rooms.find(r => r.id === form.room_id);
    const { error } = await supabase.from("reservations").update({
      guest_name: form.guest_name,
      room_id: form.room_id || null,
      room_name: selectedRoom?.name || form.room_name || null,
      check_in: form.check_in,
      check_out: form.check_out,
      source: form.source as SourceChannel,
      total_price: parseFloat(form.total_price) || 0,
      notes: form.notes || null,
    }).eq("id", selected.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Reservation updated");
    setEditOpen(false);
    setSelected(null);
    fetchData();
  };

  // ---------- STATUS CHANGES ----------
  const updateStatus = async (r: Reservation, newStatus: ReservationStatus) => {
    const { error } = await supabase.from("reservations").update({ status: newStatus }).eq("id", r.id);
    if (error) { toast.error(error.message); return; }

    if (r.room_id) {
      if (newStatus === "checked_in") {
        await supabase.from("rooms").update({ status: "occupied" as any }).eq("id", r.room_id);
      } else if (newStatus === "checked_out" || newStatus === "cancelled") {
        await supabase.from("rooms").update({ status: "available" as any }).eq("id", r.room_id);
      }
    }

    toast.success(`Reservation ${newStatus.replace("_", " ")}`);
    setSelected(null);
    fetchData();
  };

  // ---------- DELETE ----------
  const handleDelete = async (r: Reservation) => {
    if (!confirm(`Delete reservation for ${r.guest_name}? This cannot be undone.`)) return;
    const { error } = await supabase.from("reservations").delete().eq("id", r.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Reservation deleted");
    setSelected(null);
    fetchData();
  };

  // ---------- ADVANCE PAYMENT ----------
  const openAdvanceDialog = (r: Reservation) => {
    setAdvanceTarget(r);
    setAdvanceMode("amount");
    setAdvanceAmount(r.advance_amount > 0 ? String(r.advance_amount) : "");
    setAdvancePercent("30");
    setAdvanceReference(r.advance_reference || "");
  };

  const computedAdvance = (() => {
    if (!advanceTarget) return 0;
    if (advanceMode === "amount") return parseFloat(advanceAmount) || 0;
    const pct = parseFloat(advancePercent) || 0;
    return Math.round(((advanceTarget.total_price || 0) * pct) / 100 * 100) / 100;
  })();

  const handleConfirmAdvance = async () => {
    if (!advanceTarget) return;
    if (computedAdvance <= 0) {
      toast.error("Enter a valid advance amount.");
      return;
    }
    setAdvanceSaving(true);
    const { error } = await supabase.from("reservations").update({
      advance_amount: computedAdvance,
      advance_paid: true,
      advance_reference: advanceReference || null,
      advance_confirmed_at: new Date().toISOString(),
    }).eq("id", advanceTarget.id);
    setAdvanceSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`Advance of €${computedAdvance.toLocaleString()} confirmed`);
    setAdvanceTarget(null);
    if (selected?.id === advanceTarget.id) setSelected(null);
    fetchData();
  };

  const handleRevertAdvance = async (r: Reservation) => {
    if (!confirm("Mark advance as unpaid? This clears the confirmation.")) return;
    const { error } = await supabase.from("reservations").update({
      advance_paid: false,
      advance_confirmed_at: null,
    }).eq("id", r.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Advance reverted to unpaid");
    if (selected?.id === r.id) setSelected(null);
    fetchData();
  };

  if (clientLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const sourceLabels: Record<SourceChannel, string> = {
    ai_bot: "AI Bot",
    manual: "Manual",
    booking_com: "Booking.com",
    airbnb: "Airbnb",
  };

  // ---------- FORM FIELDS (shared between create & edit) ----------
  const formFields = (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Guest Name *</Label>
          <Input value={form.guest_name} onChange={e => setForm(f => ({ ...f, guest_name: e.target.value }))} placeholder="John Doe" className="min-h-[44px]" />
        </div>
        <div className="space-y-2">
          <Label>Room</Label>
          <Select value={form.room_id} onValueChange={v => setForm(f => ({ ...f, room_id: v }))}>
            <SelectTrigger className="min-h-[44px]"><SelectValue placeholder="Select room" /></SelectTrigger>
            <SelectContent>
              {rooms.map(r => (
                <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Check-in *</Label>
          <Input type="date" value={form.check_in} onChange={e => setForm(f => ({ ...f, check_in: e.target.value }))} className="min-h-[44px]" />
        </div>
        <div className="space-y-2">
          <Label>Check-out *</Label>
          <Input type="date" value={form.check_out} onChange={e => setForm(f => ({ ...f, check_out: e.target.value }))} className="min-h-[44px]" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Source</Label>
          <Select value={form.source} onValueChange={v => setForm(f => ({ ...f, source: v as SourceChannel }))}>
            <SelectTrigger className="min-h-[44px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(sourceLabels).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Total Price (€)</Label>
          <Input type="number" min="0" step="0.01" value={form.total_price} onChange={e => setForm(f => ({ ...f, total_price: e.target.value }))} placeholder="0" className="min-h-[44px]" />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Notes</Label>
        <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Special requests, allergies, etc." rows={2} />
      </div>
    </>
  );

  // ---------- ACTION BUTTONS for a reservation ----------
  const actionButtons = (r: Reservation) => {
    const actions: { label: string; status: ReservationStatus; show: boolean }[] = [
      { label: "Confirm", status: "confirmed", show: r.status === "pending" },
      { label: "Check In", status: "checked_in", show: r.status === "confirmed" },
      { label: "Check Out", status: "checked_out", show: r.status === "checked_in" },
      { label: "Cancel", status: "cancelled", show: ["pending", "confirmed"].includes(r.status) },
    ];
    return actions.filter(a => a.show);
  };

  const AdvanceBadge = ({ r }: { r: Reservation }) => {
    if (r.advance_paid) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-hotel-success/15 text-hotel-success">
          <BadgeCheck className="h-3 w-3" />€{Number(r.advance_amount).toLocaleString()} paid
        </span>
      );
    }
    if (isChatbotSource(r.source) && r.status !== "cancelled" && r.status !== "checked_out") {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-hotel-orange/15 text-hotel-orange">
          <Clock className="h-3 w-3" />Awaiting advance
        </span>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader title="Reservations" description="Manage all bookings and stays">
        <Dialog
          open={createOpen}
          onOpenChange={o => {
            if (o && roomUsage.overLimit) {
              toast.error(
                `You're over your ${roomUsage.planName ?? "current"} plan limit (${roomUsage.count}/${roomUsage.roomLimit} rooms). Upgrade or remove rooms to create new reservations.`
              );
              return;
            }
            setCreateOpen(o);
            if (!o) setForm(emptyForm);
          }}
        >
          <DialogTrigger asChild>
            <Button
              className="bg-gradient-orange hover:opacity-90 text-accent-foreground w-full sm:w-auto min-h-[44px] disabled:opacity-50"
              disabled={roomUsage.overLimit}
              title={roomUsage.overLimit ? "Upgrade your plan to add new reservations" : undefined}
            >
              <Plus className="h-4 w-4 mr-2" />New Reservation
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg mx-4 sm:mx-auto">
            <DialogHeader><DialogTitle className="font-display">Create Reservation</DialogTitle></DialogHeader>
            <form className="space-y-4" onSubmit={handleCreate}>
              {formFields}
              <Button type="submit" className="w-full min-h-[44px] bg-gradient-cta hover:opacity-90">Create Reservation</Button>
            </form>
          </DialogContent>
        </Dialog>
      </PageHeader>

      {roomUsage.overLimit && (
        <OverLimitNotice
          count={roomUsage.count}
          limit={roomUsage.roomLimit}
          planName={roomUsage.planName}
          blockedAction="reservations"
        />
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search reservations..." className="pl-9 min-h-[44px]" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[200px] min-h-[44px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="awaiting_advance">
              Awaiting advance{awaitingCount > 0 ? ` (${awaitingCount})` : ""}
            </SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="checked_in">Checked In</SelectItem>
            <SelectItem value="checked_out">Checked Out</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 && !loading ? (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-lg font-medium">No reservations found</p>
          <p className="text-sm mt-1">Create your first reservation to get started.</p>
        </div>
      ) : isMobile ? (
        <div className="space-y-3">
          {paginatedItems.map(r => (
            <div key={r.id} onClick={() => setSelected(r)} className="rounded-xl border bg-card p-4 shadow-premium active:scale-[0.98] transition-transform cursor-pointer">
              <div className="flex items-start justify-between mb-2">
                <div className="min-w-0">
                  <p className="font-medium text-sm flex items-center gap-1.5">
                    {r.guest_name}
                    {isChatbotSource(r.source) && <Bot className="h-3 w-3 text-hotel-purple shrink-0" />}
                  </p>
                  <p className="text-xs text-muted-foreground">{r.room_name || "No room"}</p>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{nightsCount(r.check_in, r.check_out)} night{nightsCount(r.check_in, r.check_out) !== 1 ? "s" : ""}</span>
                <span>{r.check_in} → {r.check_out}</span>
              </div>
              <div className="flex items-center justify-between mt-2 pt-2 border-t">
                <AdvanceBadge r={r} />
                <span className="font-semibold text-sm">€{Number(r.total_price).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border bg-card shadow-premium overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Guest</TableHead>
                <TableHead>Room</TableHead>
                <TableHead>Check-in</TableHead>
                <TableHead>Check-out</TableHead>
                <TableHead>Nights</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Advance</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedItems.map(r => (
                <TableRow key={r.id} className="cursor-pointer" onClick={() => setSelected(r)}>
                  <TableCell className="font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      {r.guest_name}
                      {isChatbotSource(r.source) && (
                        <Bot className="h-3.5 w-3.5 text-hotel-purple" aria-label="Chatbot booking" />
                      )}
                    </span>
                  </TableCell>
                  <TableCell>{r.room_name || "—"}</TableCell>
                  <TableCell className="text-sm">{r.check_in}</TableCell>
                  <TableCell className="text-sm">{r.check_out}</TableCell>
                  <TableCell>{nightsCount(r.check_in, r.check_out)}</TableCell>
                  <TableCell><StatusBadge status={r.status} /></TableCell>
                  <TableCell className="text-sm">{sourceLabels[(r.source || "manual") as SourceChannel]}</TableCell>
                  <TableCell><AdvanceBadge r={r} /></TableCell>
                  <TableCell className="font-medium">€{Number(r.total_price).toLocaleString()}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={e => e.stopPropagation()}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setSelected(r); }}>
                          <Eye className="h-4 w-4 mr-2" />View
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openEdit(r); }}>
                          Edit
                        </DropdownMenuItem>
                        {!r.advance_paid ? (
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openAdvanceDialog(r); }}>
                            <BadgeCheck className="h-4 w-4 mr-2" />Confirm advance
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); handleRevertAdvance(r); }}>
                            <Clock className="h-4 w-4 mr-2" />Revert advance
                          </DropdownMenuItem>
                        )}
                        {actionButtons(r).map(a => (
                          <DropdownMenuItem
                            key={a.status}
                            className={a.status === "cancelled" ? "text-destructive" : ""}
                            onClick={(e) => { e.stopPropagation(); updateStatus(r, a.status); }}
                          >
                            {a.label}
                          </DropdownMenuItem>
                        ))}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive" onClick={(e) => { e.stopPropagation(); handleDelete(r); }}>
                          <Trash2 className="h-4 w-4 mr-2" />Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <TablePagination totalItems={filtered.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />

      {/* VIEW DETAIL DIALOG */}
      <Dialog open={!!selected && !editOpen} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-2xl mx-4 sm:mx-auto">
          <DialogHeader><DialogTitle className="font-display">Reservation Details</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-xs text-muted-foreground">Guest</p><p className="text-sm font-medium">{selected.guest_name}</p></div>
                <div><p className="text-xs text-muted-foreground">Room</p><p className="text-sm">{selected.room_name || "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">Check-in</p><p className="text-sm">{selected.check_in}</p></div>
                <div><p className="text-xs text-muted-foreground">Check-out</p><p className="text-sm">{selected.check_out}</p></div>
                <div><p className="text-xs text-muted-foreground">Nights</p><p className="text-sm">{nightsCount(selected.check_in, selected.check_out)}</p></div>
                <div><p className="text-xs text-muted-foreground">Status</p><StatusBadge status={selected.status} /></div>
                <div><p className="text-xs text-muted-foreground">Source</p><p className="text-sm">{sourceLabels[(selected.source || "manual") as SourceChannel]}</p></div>
                <div><p className="text-xs text-muted-foreground">Total</p><p className="text-sm font-bold">€{Number(selected.total_price).toLocaleString()}</p></div>
              </div>

              {/* Advance payment section */}
              <div className={cn(
                "rounded-lg border p-4",
                selected.advance_paid ? "bg-hotel-success/5 border-hotel-success/30" : "bg-muted/30"
              )}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Advance payment</p>
                    {selected.advance_paid ? (
                      <>
                        <p className="text-sm font-semibold flex items-center gap-1.5 mt-0.5">
                          <BadgeCheck className="h-4 w-4 text-hotel-success" />
                          €{Number(selected.advance_amount).toLocaleString()} confirmed
                        </p>
                        {selected.advance_confirmed_at && (
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            on {format(new Date(selected.advance_confirmed_at), "PPp")}
                          </p>
                        )}
                        {selected.advance_reference && (
                          <p className="text-xs text-muted-foreground mt-1">Ref: {selected.advance_reference}</p>
                        )}
                      </>
                    ) : (
                      <p className="text-sm mt-0.5">
                        {isChatbotSource(selected.source)
                          ? "Awaiting bank transfer verification."
                          : "No advance recorded."}
                      </p>
                    )}
                  </div>
                  {selected.advance_paid ? (
                    <Button variant="outline" size="sm" onClick={() => handleRevertAdvance(selected)}>
                      Revert
                    </Button>
                  ) : (
                    <Button size="sm" className="bg-gradient-cta hover:opacity-90" onClick={() => openAdvanceDialog(selected)}>
                      <BadgeCheck className="h-4 w-4 mr-1.5" />Confirm advance
                    </Button>
                  )}
                </div>
              </div>

              {selected.notes && (
                <div><p className="text-xs text-muted-foreground mb-1">Notes</p><p className="text-sm">{selected.notes}</p></div>
              )}
              <div className="flex flex-col sm:flex-row gap-2 flex-wrap">
                {actionButtons(selected).map(a => (
                  <Button
                    key={a.status}
                    size="sm"
                    variant={a.status === "cancelled" ? "outline" : "default"}
                    className={
                      a.status === "cancelled"
                        ? "text-destructive min-h-[44px] sm:min-h-0"
                        : "bg-gradient-cta hover:opacity-90 min-h-[44px] sm:min-h-0"
                    }
                    onClick={() => updateStatus(selected, a.status)}
                  >
                    {a.label}
                  </Button>
                ))}
                <Button variant="outline" size="sm" className="min-h-[44px] sm:min-h-0" onClick={() => openEdit(selected)}>Edit</Button>
                <Button variant="outline" size="sm" className="text-destructive min-h-[44px] sm:min-h-0" onClick={() => handleDelete(selected)}>
                  <Trash2 className="h-4 w-4 mr-2" />Delete
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* EDIT DIALOG */}
      <Dialog open={editOpen} onOpenChange={o => { setEditOpen(o); if (!o) { setSelected(null); setForm(emptyForm); } }}>
        <DialogContent className="max-w-lg mx-4 sm:mx-auto">
          <DialogHeader><DialogTitle className="font-display">Edit Reservation</DialogTitle></DialogHeader>
          <form className="space-y-4" onSubmit={handleEdit}>
            {formFields}
            <Button type="submit" className="w-full min-h-[44px] bg-gradient-cta hover:opacity-90">Save Changes</Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* ADVANCE PAYMENT DIALOG */}
      <Dialog open={!!advanceTarget} onOpenChange={o => { if (!o) setAdvanceTarget(null); }}>
        <DialogContent className="max-w-md mx-4 sm:mx-auto">
          <DialogHeader>
            <DialogTitle className="font-display">Confirm advance payment</DialogTitle>
          </DialogHeader>
          {advanceTarget && (
            <div className="space-y-4">
              <div className="rounded-lg bg-muted/40 p-3 text-sm">
                <p className="font-medium">{advanceTarget.guest_name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {advanceTarget.check_in} → {advanceTarget.check_out} · Total €{Number(advanceTarget.total_price).toLocaleString()}
                </p>
              </div>

              <div className="space-y-2">
                <Label>Advance type</Label>
                <div className="flex rounded-lg border overflow-hidden">
                  {(["amount", "percent"] as const).map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setAdvanceMode(m)}
                      className={cn(
                        "flex-1 px-3 py-2 text-xs font-medium capitalize",
                        advanceMode === m ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                      )}
                    >
                      {m === "amount" ? "Fixed amount (€)" : "% of total"}
                    </button>
                  ))}
                </div>
              </div>

              {advanceMode === "amount" ? (
                <div className="space-y-2">
                  <Label>Amount received (€) *</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={advanceAmount}
                    onChange={e => setAdvanceAmount(e.target.value)}
                    placeholder="0.00"
                    className="min-h-[44px]"
                    autoFocus
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>Percentage of total *</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={advancePercent}
                      onChange={e => setAdvancePercent(e.target.value)}
                      className="min-h-[44px]"
                      autoFocus
                    />
                    <span className="text-sm text-muted-foreground">%</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Calculated: <span className="font-semibold text-foreground">€{computedAdvance.toLocaleString()}</span>
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <Label>Bank reference (optional)</Label>
                <Input
                  value={advanceReference}
                  onChange={e => setAdvanceReference(e.target.value)}
                  placeholder="Transaction ID, IBAN ref, etc."
                  className="min-h-[44px]"
                />
                <p className="text-[11px] text-muted-foreground">
                  Verify the bank statement first, then mark the advance as confirmed below.
                </p>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setAdvanceTarget(null)} disabled={advanceSaving}>Cancel</Button>
            <Button
              className="bg-gradient-cta hover:opacity-90"
              onClick={handleConfirmAdvance}
              disabled={advanceSaving || computedAdvance <= 0}
            >
              <BadgeCheck className="h-4 w-4 mr-1.5" />
              {advanceSaving ? "Saving..." : `Confirm €${computedAdvance.toLocaleString()}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
