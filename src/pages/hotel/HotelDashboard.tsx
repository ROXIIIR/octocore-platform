import { useEffect, useState } from "react";
import { KPICard } from "@/components/shared/KPICard";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Users, BedDouble, CalendarDays, Inbox, TrendingUp, ArrowUpRight, Plus, BarChart3, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useHotelClient } from "@/hooks/useHotelClient";
import { useAuth } from "@/hooks/useAuth";
import { format, isToday, subMonths, startOfMonth } from "date-fns";

interface DashboardData {
  todayArrivals: number;
  todayDepartures: number;
  currentGuests: number;
  occupancyRate: number;
  pendingReservations: number;
  unreadMessages: number;
  monthlyRevenue: number;
  totalRooms: number;
}

interface UpcomingRes {
  id: string;
  guest_name: string;
  room_name: string | null;
  check_in: string;
  check_out: string;
  status: string;
}

interface ActivityItem {
  time: string;
  text: string;
}

interface OccupancyPoint {
  month: string;
  rate: number;
}

export default function HotelDashboard() {
  const { user } = useAuth();
  const { clientId, hotelName, loading: clientLoading } = useHotelClient();
  const [kpis, setKpis] = useState<DashboardData | null>(null);
  const [upcoming, setUpcoming] = useState<UpcomingRes[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [occupancyTrend, setOccupancyTrend] = useState<OccupancyPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!clientId) return;
    fetchDashboard();
  }, [clientId]);

  const fetchDashboard = async () => {
    if (!clientId) return;
    setLoading(true);

    const todayStr = format(new Date(), "yyyy-MM-dd");
    const monthStart = format(startOfMonth(new Date()), "yyyy-MM-dd");

    // Parallel queries
    const [roomsRes, reservationsRes, messagesRes, recentResRes] = await Promise.all([
      supabase.from("rooms").select("id, status").eq("client_id", clientId),
      supabase.from("reservations").select("*").eq("client_id", clientId),
      supabase.from("messages").select("id, is_read").eq("client_id", clientId).eq("is_read", false),
      supabase.from("reservations")
        .select("id, guest_name, room_name, check_in, check_out, status, created_at")
        .eq("client_id", clientId)
        .in("status", ["confirmed", "pending"])
        .order("check_in", { ascending: true })
        .limit(5),
    ]);

    const rooms = roomsRes.data || [];
    const reservations = reservationsRes.data || [];
    const unreadMessages = messagesRes.data?.length || 0;
    const upcomingData = (recentResRes.data || []) as UpcomingRes[];

    const totalRooms = rooms.length;
    const occupiedRooms = rooms.filter(r => r.status === "occupied").length;
    const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

    const todayArrivals = reservations.filter(r => r.check_in === todayStr && ["confirmed", "pending"].includes(r.status)).length;
    const todayDepartures = reservations.filter(r => r.check_out === todayStr && ["checked_in"].includes(r.status)).length;
    const currentGuests = reservations.filter(r => r.status === "checked_in").length;
    const pendingReservations = reservations.filter(r => r.status === "pending").length;

    // Monthly revenue from reservations checked_in or checked_out this month
    const monthlyRevenue = reservations
      .filter(r => r.check_in >= monthStart && ["confirmed", "checked_in", "checked_out"].includes(r.status))
      .reduce((sum, r) => sum + Number(r.total_price || 0), 0);

    setKpis({
      todayArrivals,
      todayDepartures,
      currentGuests,
      occupancyRate,
      pendingReservations,
      unreadMessages,
      monthlyRevenue,
      totalRooms,
    });

    setUpcoming(upcomingData);

    // Build recent activity from reservations
    const recentActivity: ActivityItem[] = reservations
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      .slice(0, 6)
      .map(r => {
        const time = formatRelativeTime(new Date(r.updated_at));
        let text = "";
        if (r.status === "checked_in") text = `${r.guest_name} checked in to ${r.room_name || "a room"}`;
        else if (r.status === "checked_out") text = `${r.guest_name} checked out from ${r.room_name || "a room"}`;
        else if (r.status === "confirmed") text = `Reservation confirmed for ${r.guest_name}`;
        else if (r.status === "pending") text = `New reservation from ${r.guest_name}`;
        else if (r.status === "cancelled") text = `Reservation cancelled: ${r.guest_name}`;
        else text = `${r.guest_name} — ${r.status}`;
        return { time, text };
      });
    setActivity(recentActivity);

    // Build occupancy trend (last 6 months + current) from reservations
    const trend: OccupancyPoint[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = subMonths(new Date(), i);
      const label = format(d, "MMM");
      const mStart = format(startOfMonth(d), "yyyy-MM-dd");
      const mEnd = format(new Date(d.getFullYear(), d.getMonth() + 1, 0), "yyyy-MM-dd");
      // Count reservations overlapping with month
      const activeInMonth = reservations.filter(r =>
        r.check_in <= mEnd && r.check_out >= mStart &&
        ["confirmed", "checked_in", "checked_out"].includes(r.status)
      ).length;
      const rate = totalRooms > 0 ? Math.round((activeInMonth / totalRooms) * 100) : 0;
      trend.push({ month: label, rate: Math.min(rate, 100) });
    }
    setOccupancyTrend(trend);

    setLoading(false);
  };

  if (clientLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!clientId) {
    return (
      <div className="space-y-4">
        <PageHeader title="Dashboard" description="No hotel linked to your account yet. Please contact your administrator." />
      </div>
    );
  }

  const data = kpis || { todayArrivals: 0, todayDepartures: 0, currentGuests: 0, occupancyRate: 0, pendingReservations: 0, unreadMessages: 0, monthlyRevenue: 0, totalRooms: 0 };

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader title="Dashboard" description={`Welcome back. Here's your ${hotelName || "hotel"} overview.`} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <KPICard icon={ArrowUpRight} title="Today's Arrivals" value={data.todayArrivals} change={`${data.todayArrivals} pending check-in`} changeType="neutral" iconColor="bg-hotel-orange-light" />
        <KPICard icon={Clock} title="Today's Departures" value={data.todayDepartures} changeType="neutral" />
        <KPICard icon={Users} title="Current Guests" value={data.currentGuests} changeType="positive" iconColor="bg-hotel-orange-light" />
        <KPICard icon={BedDouble} title="Occupancy Rate" value={`${data.occupancyRate}%`} changeType="positive" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <KPICard icon={CalendarDays} title="Pending Reservations" value={data.pendingReservations} />
        <KPICard icon={Inbox} title="Unread Messages" value={data.unreadMessages} iconColor="bg-hotel-orange-light" />
        <KPICard icon={TrendingUp} title="Monthly Revenue" value={`€${data.monthlyRevenue.toLocaleString()}`} changeType="positive" />
        <KPICard icon={BedDouble} title="Total Rooms" value={data.totalRooms} iconColor="bg-hotel-orange-light" />
      </div>

      {/* Quick actions */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
        {[
          { label: "New Reservation", to: "/hotel/reservations", icon: Plus },
          { label: "View Calendar", to: "/hotel/calendar", icon: CalendarDays },
          { label: "Manage Rooms", to: "/hotel/rooms", icon: BedDouble },
          { label: "View Reports", to: "/hotel/reports", icon: BarChart3 },
        ].map(a => (
          <Button key={a.label} variant="outline" size="sm" asChild className="shrink-0 min-h-[40px]">
            <Link to={a.to}><a.icon className="h-4 w-4 mr-1.5" />{a.label}</Link>
          </Button>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-3 md:gap-4">
        <div className="lg:col-span-2 rounded-xl border bg-card p-4 md:p-5 shadow-premium">
          <h3 className="font-semibold font-display mb-4">Occupancy Trend</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={occupancyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(230,15%,92%)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(230,10%,46%)" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(230,10%,46%)" tickFormatter={v => `${v}%`} width={35} />
              <Tooltip formatter={(v: number) => [`${v}%`, "Occupancy"]} />
              <Area type="monotone" dataKey="rate" stroke="hsl(265,70%,50%)" fill="hsl(265,70%,96%)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="rounded-xl border bg-card p-4 md:p-5 shadow-premium">
          <h3 className="font-semibold font-display mb-4">Recent Activity</h3>
          <div className="space-y-3">
            {activity.length === 0 && <p className="text-sm text-muted-foreground">No recent activity.</p>}
            {activity.map((a, i) => (
              <div key={i} className="flex items-start gap-3 text-sm">
                <div className="h-2 w-2 rounded-full bg-hotel-purple mt-1.5 shrink-0" />
                <div><p>{a.text}</p><p className="text-xs text-muted-foreground">{a.time}</p></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4 md:p-5 shadow-premium">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold font-display">Upcoming Reservations</h3>
          <Button variant="ghost" size="sm" asChild><Link to="/hotel/reservations">View all</Link></Button>
        </div>
        <div className="space-y-2">
          {upcoming.length === 0 && <p className="text-sm text-muted-foreground">No upcoming reservations.</p>}
          {upcoming.map(r => (
            <div key={r.id} className="flex flex-col sm:flex-row sm:items-center justify-between rounded-lg bg-muted/30 p-3 gap-2">
              <div><p className="text-sm font-medium">{r.guest_name}</p><p className="text-xs text-muted-foreground">{r.room_name || "—"} · {r.check_in} → {r.check_out}</p></div>
              <StatusBadge status={r.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
}
