import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useHotelClient } from "@/hooks/useHotelClient";
import { supabase } from "@/integrations/supabase/client";
import { addDays, format, startOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, addWeeks, subWeeks, addMonths, subMonths } from "date-fns";

interface Room {
  id: string;
  name: string;
  type: string;
}

interface Reservation {
  id: string;
  guest_name: string;
  room_id: string | null;
  room_name: string | null;
  check_in: string;
  check_out: string;
  status: string;
}

const statusColors: Record<string, string> = {
  checked_in: "bg-hotel-purple text-primary-foreground",
  confirmed: "bg-hotel-success text-primary-foreground",
  pending: "bg-hotel-orange text-accent-foreground",
  checked_out: "bg-muted text-muted-foreground",
  cancelled: "bg-destructive/20 text-destructive",
};

export default function HotelCalendar() {
  const { clientId, loading: clientLoading } = useHotelClient();
  const [view, setView] = useState<"month" | "week">("week");
  const [anchor, setAnchor] = useState(new Date());
  const [rooms, setRooms] = useState<Room[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);

  const days = view === "week"
    ? Array.from({ length: 14 }, (_, i) => addDays(startOfWeek(anchor, { weekStartsOn: 1 }), i))
    : eachDayOfInterval({ start: startOfMonth(anchor), end: endOfMonth(anchor) });

  const rangeStart = format(days[0], "yyyy-MM-dd");
  const rangeEnd = format(addDays(days[days.length - 1], 1), "yyyy-MM-dd");

  const fetchData = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    const [roomsRes, resRes] = await Promise.all([
      supabase.from("rooms").select("id, name, type").eq("client_id", clientId).order("name"),
      supabase.from("reservations")
        .select("id, guest_name, room_id, room_name, check_in, check_out, status")
        .eq("client_id", clientId)
        .lte("check_in", rangeEnd)
        .gte("check_out", rangeStart)
        .not("status", "eq", "cancelled"),
    ]);
    setRooms((roomsRes.data || []) as Room[]);
    setReservations((resRes.data || []) as Reservation[]);
    setLoading(false);
  }, [clientId, rangeStart, rangeEnd]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const navigate = (dir: -1 | 1) => {
    setAnchor(prev => view === "week"
      ? (dir === 1 ? addWeeks(prev, 2) : subWeeks(prev, 2))
      : (dir === 1 ? addMonths(prev, 1) : subMonths(prev, 1))
    );
  };

  const headerLabel = view === "week"
    ? `${format(days[0], "MMM d")} – ${format(days[days.length - 1], "MMM d, yyyy")}`
    : format(anchor, "MMMM yyyy");

  if (clientLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Calendar" description="Visual room planning and availability">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => navigate(-1)}><ChevronLeft className="h-4 w-4" /></Button>
          <span className="text-sm font-medium min-w-[180px] text-center">{headerLabel}</span>
          <Button variant="outline" size="icon" onClick={() => navigate(1)}><ChevronRight className="h-4 w-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => setAnchor(new Date())} className="text-xs">Today</Button>
          <div className="flex rounded-lg border overflow-hidden ml-2">
            {(["week", "month"] as const).map(v => (
              <button key={v} onClick={() => setView(v)} className={cn("px-3 py-1.5 text-xs font-medium capitalize", view === v ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>{v}</button>
            ))}
          </div>
        </div>
      </PageHeader>

      {rooms.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-lg font-medium">No rooms found</p>
          <p className="text-sm mt-1">Add rooms first to see them on the calendar.</p>
        </div>
      ) : (
        <div className="rounded-xl border bg-card shadow-premium overflow-hidden">
          <div className="overflow-x-auto">
            <div style={{ minWidth: `${140 + days.length * 60}px` }}>
              {/* Header */}
              <div className="grid border-b" style={{ gridTemplateColumns: `140px repeat(${days.length}, 1fr)` }}>
                <div className="p-3 border-r bg-muted/30 text-xs font-medium text-muted-foreground">Room</div>
                {days.map(d => {
                  const dateStr = format(d, "yyyy-MM-dd");
                  const todayHighlight = isToday(d);
                  return (
                    <div key={dateStr} className={cn("p-2 text-center border-r bg-muted/30", todayHighlight && "bg-hotel-purple-light")}>
                      <p className="text-[10px] text-muted-foreground">{format(d, "EEE")}</p>
                      <p className={cn("text-sm font-medium", todayHighlight && "text-hotel-purple font-bold")}>{format(d, "d")}</p>
                    </div>
                  );
                })}
              </div>

              {/* Rooms */}
              {rooms.map(room => (
                <div key={room.id} className="grid border-b last:border-0" style={{ gridTemplateColumns: `140px repeat(${days.length}, 1fr)` }}>
                  <div className="p-3 border-r flex items-center">
                    <div>
                      <p className="text-sm font-medium">{room.name}</p>
                      <p className="text-[10px] text-muted-foreground capitalize">{room.type}</p>
                    </div>
                  </div>
                  {days.map(d => {
                    const dateStr = format(d, "yyyy-MM-dd");
                    const res = reservations.find(r => r.room_id === room.id && r.check_in <= dateStr && r.check_out > dateStr);
                    const isStart = res && res.check_in === dateStr;
                    return (
                      <div key={dateStr} className={cn("p-1 border-r min-h-[48px] flex items-center", isToday(d) && "bg-hotel-purple-light/30")}>
                        {res && isStart && (
                          <div className={cn("rounded px-1.5 py-0.5 text-[10px] font-medium truncate w-full", statusColors[res.status] || "bg-muted")} title={res.guest_name}>
                            {res.guest_name.split(" ")[0]}
                          </div>
                        )}
                        {res && !isStart && (
                          <div className={cn("rounded-sm h-6 w-full opacity-40", statusColors[res.status]?.split(" ")[0] || "bg-muted")} title={res.guest_name} />
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {Object.entries({ checked_in: "Checked In", confirmed: "Confirmed", pending: "Pending", checked_out: "Checked Out" }).map(([k, v]) => (
          <div key={k} className="flex items-center gap-1.5 text-xs">
            <div className={cn("h-3 w-3 rounded", statusColors[k]?.split(" ")[0])} />
            <span className="text-muted-foreground">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
