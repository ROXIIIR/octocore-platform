import { useState, useMemo, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight, CalendarDays, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface PricingEntry {
  date: string; // YYYY-MM-DD
  price: number;
  is_blocked: boolean;
  min_stay: number;
}

interface Props {
  roomId: string;
  clientId: string;
  basePrice: number;
}

const fmt = (d: Date) => d.toISOString().slice(0, 10);
const sameDay = (a: string, b: string) => a === b;
const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

export function RoomPricingCalendar({ roomId, clientId, basePrice }: Props) {
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const [entries, setEntries] = useState<Record<string, PricingEntry>>({});
  const [loading, setLoading] = useState(true);
  const [selection, setSelection] = useState<string[]>([]);
  const [dragStart, setDragStart] = useState<string | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkPrice, setBulkPrice] = useState("");
  const [bulkBlocked, setBulkBlocked] = useState(false);
  const [bulkMinStay, setBulkMinStay] = useState("1");
  const [saving, setSaving] = useState(false);

  const monthStart = useMemo(() => new Date(cursor.getFullYear(), cursor.getMonth(), 1), [cursor]);
  const monthEnd = useMemo(() => new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0), [cursor]);

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    // fetch a window: current month +/- 1 to limit payload
    const from = new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1);
    const to = new Date(cursor.getFullYear(), cursor.getMonth() + 2, 0);
    const { data, error } = await supabase
      .from("room_pricing")
      .select("date, price, is_blocked, min_stay")
      .eq("room_id", roomId)
      .gte("date", fmt(from))
      .lte("date", fmt(to));
    if (error) { toast.error(error.message); setLoading(false); return; }
    const map: Record<string, PricingEntry> = {};
    (data || []).forEach((e) => { map[e.date] = e as PricingEntry; });
    setEntries(map);
    setLoading(false);
  }, [roomId, cursor]);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  // Build calendar grid (start on Monday)
  const grid = useMemo(() => {
    const days: { date: Date; inMonth: boolean }[] = [];
    const firstDow = (monthStart.getDay() + 6) % 7; // Mon=0
    const start = new Date(monthStart);
    start.setDate(start.getDate() - firstDow);
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      days.push({ date: d, inMonth: d.getMonth() === monthStart.getMonth() });
    }
    return days;
  }, [monthStart]);

  const toggleDay = (dateStr: string, e: React.MouseEvent) => {
    if (e.shiftKey && selection.length > 0) {
      const last = selection[selection.length - 1];
      const [a, b] = [last, dateStr].sort();
      const range: string[] = [];
      const d = new Date(a); const end = new Date(b);
      while (d <= end) { range.push(fmt(d)); d.setDate(d.getDate() + 1); }
      setSelection(Array.from(new Set([...selection, ...range])));
    } else {
      setSelection((s) => s.includes(dateStr) ? s.filter(x => x !== dateStr) : [...s, dateStr]);
    }
  };

  const onMouseDown = (dateStr: string) => setDragStart(dateStr);
  const onMouseEnter = (dateStr: string) => {
    if (!dragStart) return;
    const [a, b] = [dragStart, dateStr].sort();
    const range: string[] = [];
    const d = new Date(a); const end = new Date(b);
    while (d <= end) { range.push(fmt(d)); d.setDate(d.getDate() + 1); }
    setSelection(range);
  };
  const onMouseUp = () => setDragStart(null);

  const openBulk = () => {
    if (selection.length === 0) { toast.info("Select dates first (click or drag)"); return; }
    // pre-fill from first selected
    const first = entries[selection[0]];
    setBulkPrice(first?.price ? String(first.price) : String(basePrice || ""));
    setBulkBlocked(first?.is_blocked || false);
    setBulkMinStay(String(first?.min_stay || 1));
    setBulkOpen(true);
  };

  const applyBulk = async () => {
    if (selection.length === 0) return;
    setSaving(true);
    const price = parseFloat(bulkPrice) || 0;
    const minStay = Math.max(1, parseInt(bulkMinStay, 10) || 1);
    const rows = selection.map(date => ({
      room_id: roomId,
      client_id: clientId,
      date,
      price,
      is_blocked: bulkBlocked,
      min_stay: minStay,
    }));
    const { error } = await supabase.from("room_pricing").upsert(rows, { onConflict: "room_id,date" });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`Updated ${selection.length} day(s)`);
    setBulkOpen(false);
    setSelection([]);
    fetchEntries();
  };

  const clearOverrides = async () => {
    if (selection.length === 0) { toast.info("Select dates first"); return; }
    if (!confirm(`Clear pricing overrides for ${selection.length} day(s)?`)) return;
    const { error } = await supabase.from("room_pricing").delete().eq("room_id", roomId).in("date", selection);
    if (error) { toast.error(error.message); return; }
    toast.success("Overrides cleared");
    setSelection([]);
    fetchEntries();
  };

  const monthLabel = cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  return (
    <div className="space-y-4" onMouseUp={onMouseUp} onMouseLeave={onMouseUp}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}><ChevronLeft className="h-4 w-4" /></Button>
          <h3 className="text-lg font-semibold font-display capitalize min-w-[160px] text-center">{monthLabel}</h3>
          <Button variant="outline" size="icon" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}><ChevronRight className="h-4 w-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => { const d = new Date(); d.setDate(1); setCursor(d); }}>Today</Button>
        </div>
        <div className="flex items-center gap-2">
          {selection.length > 0 && (
            <span className="text-xs text-muted-foreground inline-flex items-center gap-2 bg-muted px-3 py-1.5 rounded-full">
              {selection.length} day{selection.length === 1 ? "" : "s"} selected
              <button onClick={() => setSelection([])} className="hover:text-foreground"><X className="h-3 w-3" /></button>
            </span>
          )}
          <Button variant="outline" size="sm" onClick={clearOverrides} disabled={selection.length === 0}>Clear overrides</Button>
          <Button size="sm" className="bg-gradient-cta hover:opacity-90" onClick={openBulk} disabled={selection.length === 0}>
            <CalendarDays className="h-4 w-4 mr-1.5" />Edit selected
          </Button>
        </div>
      </div>

      <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-4">
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-card border" />Default ({basePrice ? `€${basePrice}` : "—"})</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-hotel-purple-light border border-hotel-purple/30" />Override</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-accent/20 border border-accent/40" />Weekend</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-destructive/20 border border-destructive/40" />Blocked</span>
        <span className="hidden sm:inline">· Click to toggle, Shift-click for range, or drag to select.</span>
      </div>

      <div className="rounded-xl border bg-card overflow-hidden select-none">
        <div className="grid grid-cols-7 bg-muted/40">
          {weekDays.map(d => <div key={d} className="px-2 py-2 text-xs font-medium text-muted-foreground text-center">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {loading ? (
            <div className="col-span-7 py-20 flex items-center justify-center"><div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>
          ) : grid.map(({ date, inMonth }) => {
            const ds = fmt(date);
            const entry = entries[ds];
            const selected = selection.includes(ds);
            const weekend = isWeekend(date);
            const isToday = sameDay(ds, fmt(new Date()));
            const displayPrice = entry?.price ?? basePrice;
            return (
              <button
                key={ds}
                type="button"
                onMouseDown={() => onMouseDown(ds)}
                onMouseEnter={() => onMouseEnter(ds)}
                onClick={(e) => { if (!dragStart) toggleDay(ds, e); }}
                className={[
                  "relative h-20 border-t border-r p-1.5 text-left transition-colors",
                  !inMonth && "bg-muted/20 opacity-50",
                  weekend && inMonth && !entry && "bg-accent/10",
                  entry && !entry.is_blocked && "bg-hotel-purple-light/60",
                  entry?.is_blocked && "bg-destructive/15",
                  selected && "ring-2 ring-primary ring-inset z-10",
                  "hover:bg-muted/50",
                ].filter(Boolean).join(" ")}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs ${isToday ? "font-bold text-primary" : "text-muted-foreground"}`}>{date.getDate()}</span>
                  {entry?.min_stay && entry.min_stay > 1 && (
                    <span className="text-[9px] px-1 rounded bg-foreground/10 text-foreground">{entry.min_stay}n</span>
                  )}
                </div>
                <div className="mt-2 text-sm font-semibold">
                  {entry?.is_blocked ? (
                    <span className="text-destructive text-xs">Blocked</span>
                  ) : (
                    <span className={entry ? "text-hotel-purple" : "text-foreground/80"}>€{displayPrice || 0}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">Edit {selection.length} day{selection.length === 1 ? "" : "s"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Price per night (€)</Label>
              <Input type="number" min={0} step="0.01" value={bulkPrice} onChange={e => setBulkPrice(e.target.value)} disabled={bulkBlocked} />
            </div>
            <div className="space-y-2">
              <Label>Minimum stay (nights)</Label>
              <Input type="number" min={1} value={bulkMinStay} onChange={e => setBulkMinStay(e.target.value)} />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label className="cursor-pointer">Block these dates</Label>
                <p className="text-xs text-muted-foreground">Mark as unavailable for booking</p>
              </div>
              <Switch checked={bulkBlocked} onCheckedChange={setBulkBlocked} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkOpen(false)}>Cancel</Button>
            <Button onClick={applyBulk} disabled={saving} className="bg-gradient-cta hover:opacity-90">{saving ? "Saving..." : "Apply"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
