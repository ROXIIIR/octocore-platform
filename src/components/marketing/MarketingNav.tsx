import { useState, useCallback, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import octoLogo from "@/assets/octo_rate.png";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { supabase } from "@/integrations/supabase/client";
import { useLeadCapture } from "@/components/lead-capture/LeadCaptureContext";

const navLinks = [
  { key: "howItWorks", anchor: "how-it-works" },
  { key: "functionalities", anchor: "functionalities" },
  { key: "pricing", anchor: "pricing" },
  { key: "faq", anchor: "faq" },
  { key: "useCase", anchor: "use-case" },
];

export function MarketingNav() {
  const [open, setOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const location = useLocation();
  const { t } = useTranslation();
  const { openLeadModal } = useLeadCapture();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setIsLoggedIn(!!session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => setIsLoggedIn(!!session));
    return () => subscription.unsubscribe();
  }, []);

  const scrollTo = useCallback((anchor: string) => {
    setOpen(false);
    // Small delay for mobile menu close animation
    setTimeout(() => {
      const el = document.getElementById(anchor);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, open ? 200 : 0);
  }, [open]);

  const isLanding = location.pathname === "/";

  return (
    <nav className="sticky top-0 z-50 border-b border-[hsl(220_15%_14%)] bg-[hsl(220_20%_7%/0.85)] backdrop-blur-xl">
      <div className="container mx-auto flex h-14 md:h-16 items-center justify-between px-4 lg:px-8">
        <Link to="/" className="flex items-center gap-2">
          <img src={octoLogo} alt="OctoCore" className="h-8 w-8 rounded-lg object-contain" />
          <span className="text-lg font-bold font-display">OctoCore</span>
        </Link>

        <div className="hidden lg:flex items-center gap-6">
          {navLinks.map(l => (
            <button
              key={l.anchor}
              onClick={() => isLanding ? scrollTo(l.anchor) : window.location.assign(`/#${l.anchor}`)}
              className="text-sm font-medium transition-colors hover:text-foreground text-muted-foreground cursor-pointer bg-transparent border-none"
            >
              {t(`nav.${l.key}`)}
            </button>
          ))}
        </div>
        <div className="hidden md:flex items-center gap-2">
          <LanguageSwitcher />
          <Button variant="ghost" size="sm" asChild>
            <Link to={isLoggedIn ? "/admin/dashboard" : "/login"}>
              {isLoggedIn ? t("nav.goToDashboard", "Go to Dashboard") : t("nav.login")}
            </Link>
          </Button>
          {!isLoggedIn && (
            <Button size="sm" onClick={() => openLeadModal({ source: "nav_cta" })} className="bg-gradient-orange hover:opacity-90 text-accent-foreground">
              {t("nav.startTrial")}
            </Button>
          )}
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <LanguageSwitcher variant="compact" />
          <button className="p-2 min-h-[44px] min-w-[44px] flex items-center justify-center" onClick={() => setOpen(!open)}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu with animation */}
      <div className={cn(
        "md:hidden overflow-hidden transition-all duration-300 ease-in-out border-t border-[hsl(220_15%_14%)]",
        open ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0 border-t-0"
      )}>
        <div className="bg-[hsl(220_20%_7%)] px-4 py-4 space-y-1">
          {navLinks.map(l => (
            <button
              key={l.anchor}
              onClick={() => isLanding ? scrollTo(l.anchor) : window.location.assign(`/#${l.anchor}`)}
              className="block text-sm font-medium py-3 text-muted-foreground hover:text-foreground w-full text-left bg-transparent border-none cursor-pointer min-h-[44px]"
            >
              {t(`nav.${l.key}`)}
            </button>
          ))}
          <div className="flex flex-col gap-2 pt-3 border-t border-[hsl(220_15%_14%)]">
            <Button variant="outline" size="lg" className="w-full min-h-[44px] border-white/20 text-white" asChild>
              <Link to={isLoggedIn ? "/admin/dashboard" : "/login"} onClick={() => setOpen(false)}>
                {isLoggedIn ? t("nav.goToDashboard", "Go to Dashboard") : t("nav.login")}
              </Link>
            </Button>
            {!isLoggedIn && (
              <Button size="lg" className="w-full min-h-[44px] bg-gradient-orange hover:opacity-90" onClick={() => { setOpen(false); openLeadModal({ source: "nav_cta" }); }}>
                {t("nav.startTrial")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
