import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, useSidebar,
} from "@/components/ui/sidebar";
import { NavLink } from "@/components/NavLink";
import { LayoutDashboard, Users, CreditCard, Shield, Settings, Bell, Search, LogOut, Globe, Inbox } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useIsMobile } from "@/hooks/use-mobile";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import octoLogo from "@/assets/octo_rate.png";

const adminNavItems = [
  { titleKey: "admin.nav.dashboard", url: "/admin/dashboard", icon: LayoutDashboard },
  { titleKey: "admin.nav.clients", url: "/admin/clients", icon: Users },
  { titleKey: "admin.nav.leads", url: "/admin/leads", icon: Inbox },
  { titleKey: "admin.nav.subscriptions", url: "/admin/subscriptions", icon: CreditCard },
  { titleKey: "admin.nav.auditTrail", url: "/admin/audit-trail", icon: Shield },
  { titleKey: "admin.nav.settings", url: "/admin/settings", icon: Settings },
  { titleKey: "admin.nav.microPages", url: "/admin/micro-pages", icon: Globe },
];

function AdminSidebar({ newLeadCount }: { newLeadCount: number }) {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { t } = useTranslation();

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <SidebarHeader className="p-4">
        <Link to="/admin/dashboard" className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg overflow-hidden shrink-0">
            <img src={octoLogo} alt="OctoCore" className="h-full w-full object-contain" />
          </div>
          {!collapsed && <span className="text-base font-bold font-display text-sidebar-foreground">OctoCore</span>}
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          {!collapsed && <SidebarGroupLabel className="text-sidebar-foreground/50">{t("admin.nav.administration")}</SidebarGroupLabel>}
          <SidebarGroupContent>
            <SidebarMenu>
              {adminNavItems.map(item => {
                const isLeads = item.url === "/admin/leads";
                return (
                  <SidebarMenuItem key={item.titleKey}>
                    <SidebarMenuButton asChild>
                      <NavLink to={item.url} className="hover:bg-sidebar-accent" activeClassName="bg-sidebar-accent text-sidebar-primary font-medium">
                        <item.icon className="h-4 w-4 mr-2" />
                        {!collapsed && <span className="flex-1">{t(item.titleKey)}</span>}
                        {!collapsed && isLeads && newLeadCount > 0 && (
                          <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[10px] font-semibold rounded-full bg-hotel-orange text-white">
                            {newLeadCount > 99 ? "99+" : newLeadCount}
                          </span>
                        )}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const isMobile = useIsMobile();
  const { t } = useTranslation();
  const [newLeadCount, setNewLeadCount] = useState(0);
  const currentItem = adminNavItems.find(n => location.pathname.startsWith(n.url));
  const currentTitle = currentItem ? t(currentItem.titleKey) : "Admin";

  // Fetch initial new-lead count + subscribe to realtime inserts
  useEffect(() => {
    let mounted = true;
    (async () => {
      const { count } = await supabase
        .from("landing_leads")
        .select("*", { count: "exact", head: true })
        .eq("status", "new");
      if (mounted) setNewLeadCount(count ?? 0);
    })();

    const channel = supabase
      .channel("admin_layout_leads")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "landing_leads" }, (payload) => {
        const lead = payload.new as { name: string };
        setNewLeadCount(c => c + 1);
        toast.success(`New lead: ${lead.name || "Anonymous visitor"}`, {
          action: { label: "View", onClick: () => navigate("/admin/leads") },
        });
      })
      .subscribe();

    return () => { mounted = false; supabase.removeChannel(channel); };
  }, [navigate]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <SidebarProvider defaultOpen={!isMobile}>
      <div className="min-h-screen flex w-full">
        <AdminSidebar newLeadCount={newLeadCount} />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="sticky top-0 z-40 h-14 flex items-center justify-between border-b bg-background/80 backdrop-blur-lg px-3 md:px-4 gap-2 md:gap-4">
            <div className="flex items-center gap-2 md:gap-3">
              <SidebarTrigger className="min-h-[44px] min-w-[44px] flex items-center justify-center" />
              <span className="text-sm font-medium text-muted-foreground hidden sm:inline">{currentTitle}</span>
            </div>
            <div className="flex-1 max-w-md hidden md:block">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder={`${t("common.search")}...`} className="pl-9 h-9 bg-muted/50 border-0" />
              </div>
            </div>
            <div className="flex items-center gap-1">
              <LanguageSwitcher variant="compact" />
              <ThemeToggle />
              <button className="relative p-2 rounded-lg hover:bg-muted transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center">
                <Bell className="h-4 w-4 text-muted-foreground" />
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-hotel-orange" />
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 outline-none min-h-[44px] min-w-[44px] justify-center">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs">AD</AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem className="text-xs text-muted-foreground" disabled>{user?.email}</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><Link to="/admin/settings">{t("common.settings")}</Link></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut}><LogOut className="h-4 w-4 mr-2" />{t("common.signOut")}</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <main className="flex-1 p-3 md:p-4 lg:p-6 overflow-x-hidden">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
