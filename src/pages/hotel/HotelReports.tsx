import { useState, useEffect, useCallback, useMemo } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useHotelClient } from "@/hooks/useHotelClient";
import { supabase } from "@/integrations/supabase/client";
import { format, subDays, subMonths, startOfMonth, endOfMonth, eachMonthOfInterval, eachDayOfInterval, isSameMonth, parseISO } from "date-fns";
import { AdvancedReportsPanel } from "@/components/hotel/AdvancedReportsPanel";

interface Reservation {
  check_in: string;
  check_out: string;
  status: string;
  total_price: number;
  created_at: string;
}

interface Room {
  id: string;
}

const STATUS_COLORS: Record<string, string> = {
  confirmed: "hsl(142,71%,45%)",
  checked_in: "hsl(265,70%,50%)",
  pending: "hsl(25,95%,53%)",
  checked_out: "hsl(220,10%,70%)",
  cancelled: "hsl(0,84%,60%)",
};

export default function HotelReports() {
  const { clientId, loading: clientLoading } = useHotelClient();
  const [range, setRange] = useState("90d");
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [totalRooms, setTotalRooms] = useState(0);
  const [loading, setLoading] = useState(true);

  const rangeStart = useMemo(() => {
    const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
    return format(subDays(new Date(), days), "yyyy-MM-dd");
  }, [range]);

  const fetchData = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    const [resRes, roomsRes] = await Promise.all([
      supabase.from("reservations")
        .select("check_in, check_out, status, total_price, created_at")
        .eq("client_id", clientId)
        .gte("check_in", rangeStart),
      supabase.from("rooms").select("id").eq("client_id", clientId),
    ]);
    setReservations((resRes.data || []) as Reservation[]);
    setTotalRooms((roomsRes.data || []).length);
    setLoading(false);
  }, [clientId, rangeStart]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const { occupancyData, reservationsOverTime, revenueData, statusMix } = useMemo(() => {
    const now = new Date();
    const start = parseISO(rangeStart);

    // Monthly buckets for charts
    const months = eachMonthOfInterval({ start: startOfMonth(start), end: endOfMonth(now) });

    // Occupancy: for each month, count occupied room-nights / total room-nights
    const occupancyData = months.map(month => {
      const mStart = startOfMonth(month);
      const mEnd = endOfMonth(month);
      const daysInMonth = eachDayOfInterval({ start: mStart, end: mEnd });
      let occupiedNights = 0;
      const activeRes = reservations.filter(r => ["confirmed", "checked_in", "checked_out"].includes(r.status));
      for (const day of daysInMonth) {
        const ds = format(day, "yyyy-MM-dd");
        for (const r of activeRes) {
          if (r.check_in <= ds && r.check_out > ds) { occupiedNights++; break; }
        }
      }
      const totalNights = daysInMonth.length * (totalRooms || 1);
      return { month: format(month, "MMM"), rate: totalRooms ? Math.round((occupiedNights / totalNights) * 100) : 0 };
    });

    // Reservations count per month
    const reservationsOverTime = months.map(month => {
      const count = reservations.filter(r => isSameMonth(parseISO(r.created_at), month)).length;
      return { month: format(month, "MMM"), count };
    });

    // Revenue per month
    const revenueData = months.map(month => {
      const rev = reservations
        .filter(r => isSameMonth(parseISO(r.check_in), month) && ["confirmed", "checked_in", "checked_out"].includes(r.status))
        .reduce((sum, r) => sum + Number(r.total_price), 0);
      return { month: format(month, "MMM"), revenue: Math.round(rev) };
    });

    // Status mix
    const counts: Record<string, number> = {};
    reservations.forEach(r => { counts[r.status] = (counts[r.status] || 0) + 1; });
    const total = reservations.length || 1;
    const statusMix = Object.entries(counts).map(([name, value]) => ({
      name: name.replace("_", " "),
      value: Math.round((value / total) * 100),
      color: STATUS_COLORS[name] || "hsl(220,10%,70%)",
    }));

    return { occupancyData, reservationsOverTime, revenueData, statusMix };
  }, [reservations, totalRooms, rangeStart]);

  if (clientLoading || loading) {
    return <div className="flex items-center justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" description="Performance insights and analytics">
        <Select value={range} onValueChange={setRange}>
          <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </PageHeader>

      {reservations.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-lg font-medium">No reservation data yet</p>
          <p className="text-sm mt-1">Reports will populate once you have reservations.</p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="rounded-xl border bg-card p-5 shadow-premium">
            <h3 className="font-semibold font-display mb-4">Occupancy Trend</h3>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={occupancyData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} className="text-muted-foreground" />
                <YAxis tick={{ fontSize: 12 }} className="text-muted-foreground" tickFormatter={v => `${v}%`} />
                <Tooltip formatter={(v: number) => [`${v}%`, "Occupancy"]} />
                <Area type="monotone" dataKey="rate" stroke="hsl(265,70%,50%)" fill="hsl(265,70%,96%)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-xl border bg-card p-5 shadow-premium">
            <h3 className="font-semibold font-display mb-4">Reservations Over Time</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={reservationsOverTime}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} className="text-muted-foreground" />
                <YAxis tick={{ fontSize: 12 }} className="text-muted-foreground" allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="hsl(25,95%,53%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-xl border bg-card p-5 shadow-premium">
            <h3 className="font-semibold font-display mb-4">Revenue</h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} className="text-muted-foreground" />
                <YAxis tick={{ fontSize: 12 }} className="text-muted-foreground" tickFormatter={v => `€${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => [`€${v.toLocaleString()}`, "Revenue"]} />
                <Line type="monotone" dataKey="revenue" stroke="hsl(265,70%,50%)" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-xl border bg-card p-5 shadow-premium">
            <h3 className="font-semibold font-display mb-4">Booking Status Mix</h3>
            {statusMix.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No data</p>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={statusMix} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value" paddingAngle={3}>
                      {statusMix.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap justify-center gap-3 mt-2">
                  {statusMix.map(s => (
                    <div key={s.name} className="flex items-center gap-1.5 text-xs">
                      <div className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                      <span className="text-muted-foreground capitalize">{s.name} ({s.value}%)</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <AdvancedReportsPanel range={range} />
    </div>
  );
}
