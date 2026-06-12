import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, useSidebar,
} from "@/components/ui/sidebar";
import { NavLink } from "@/components/NavLink";
import {
  LayoutDashboard, Inbox, CalendarDays, BedDouble, Users, BarChart3,
  Settings, CreditCard, Search, LogOut, BookOpen, Globe, Megaphone,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useIsMobile } from "@/hooks/use-mobile";
import { useTranslation } from "react-i18next";
import octoLogo from "@/assets/octo_rate.png";
import { usePlan } from "@/hooks/usePlan";
import type { FeatureKey } from "@/lib/plans";
import { TrialBanner } from "@/components/hotel/TrialBanner";
import { NotificationBell } from "@/components/hotel/NotificationBell";

const hotelNav: { titleKey: string; url: string; icon: typeof LayoutDashboard; feature?: FeatureKey }[] = [
  { titleKey: "hotelNav.dashboard", url: "/hotel/dashboard", icon: LayoutDashboard, feature: "dashboard" },
  { titleKey: "hotelNav.inbox", url: "/hotel/inbox", icon: Inbox, feature: "inbox" },
  { titleKey: "hotelNav.reservations", url: "/hotel/reservations", icon: BookOpen, feature: "reservations" },
  { titleKey: "hotelNav.calendar", url: "/hotel/calendar", icon: CalendarDays, feature: "calendar" },
  { titleKey: "hotelNav.rooms", url: "/hotel/rooms", icon: BedDouble, feature: "rooms" },
  { titleKey: "hotelNav.guests", url: "/hotel/guests", icon: Users, feature: "guests" },
  { titleKey: "hotelNav.reports", url: "/hotel/reports", icon: BarChart3, feature: "reports" },
  { titleKey: "hotelNav.settings", url: "/hotel/settings", icon: Settings, feature: "settings" },
  { titleKey: "hotelNav.subscription", url: "/hotel/subscription", icon: CreditCard, feature: "subscription" },
  { titleKey: "hotelNav.microPage", url: "/hotel/micro-page", icon: Globe, feature: "micro_page" },
  { titleKey: "hotelNav.marketing", url: "/hotel/marketing", icon: Megaphone, feature: "marketing" },
];

function HotelSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { t } = useTranslation();
  const { hasFeature, loading } = usePlan();
  const visibleNav = hotelNav.filter(n => !n.feature || loading || hasFeature(n.feature));

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <SidebarHeader className="p-4">
        <Link to="/hotel/dashboard" className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg overflow-hidden shrink-0">
            <img src={octoLogo} alt="OctoCore" className="h-full w-full object-contain" />
          </div>
          {!collapsed && <span className="text-base font-bold font-display text-sidebar-foreground">OctoCore</span>}
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          {!collapsed && <SidebarGroupLabel className="text-sidebar-foreground/50">{t("hotelNav.management")}</SidebarGroupLabel>}
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleNav.map(item => (
                <SidebarMenuItem key={item.titleKey}>
                  <SidebarMenuButton asChild>
                    <NavLink to={item.url} className="hover:bg-sidebar-accent" activeClassName="bg-sidebar-accent text-sidebar-primary font-medium">
                      <item.icon className="h-4 w-4 mr-2" />
                      {!collapsed && <span>{t(item.titleKey)}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

export default function HotelLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const isMobile = useIsMobile();
  const { t } = useTranslation();
  const currentNav = hotelNav.find(n => location.pathname.startsWith(n.url));

  const userInitials = (() => {
    const name = user?.user_metadata?.full_name as string | undefined;
    if (!name) return user?.email?.charAt(0).toUpperCase() || "?";
    const parts = name.trim().split(/\s+/);
    return (parts[0]?.charAt(0) + (parts[parts.length - 1]?.charAt(0) || "")).toUpperCase();
  })();

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <SidebarProvider defaultOpen={!isMobile}>
      <div className="min-h-screen flex w-full">
        <HotelSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="sticky top-0 z-40 h-14 flex items-center justify-between border-b bg-background/80 backdrop-blur-lg px-3 md:px-4 gap-2 md:gap-4">
            <div className="flex items-center gap-2 md:gap-3">
              <SidebarTrigger className="min-h-[44px] min-w-[44px] flex items-center justify-center" />
              <span className="text-sm font-medium text-muted-foreground hidden sm:inline">{currentNav ? t(currentNav.titleKey) : "Hotel"}</span>
            </div>
            <div className="flex-1 max-w-md hidden md:block">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder={t("hotelNav.searchPlaceholder")} className="pl-9 h-9 bg-muted/50 border-0" />
              </div>
            </div>
            <div className="flex items-center gap-1">
              <LanguageSwitcher variant="compact" />
              <ThemeToggle />
              <NotificationBell />
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 outline-none min-h-[44px] min-w-[44px] justify-center">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-hotel-orange text-accent-foreground text-xs">{userInitials}</AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem className="text-xs text-muted-foreground" disabled>{user?.email}</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><Link to="/hotel/settings">{t("hotelNav.hotelSettings")}</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/hotel/subscription">{t("hotelNav.subscription")}</Link></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut}><LogOut className="h-4 w-4 mr-2" />{t("hotelNav.signOut")}</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <main className="flex-1 p-3 md:p-4 lg:p-6 overflow-x-hidden">
            <TrialBanner />
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
