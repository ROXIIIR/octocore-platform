import { Outlet } from "react-router-dom";
import { MarketingNav } from "@/components/marketing/MarketingNav";
import { Footer } from "@/components/marketing/Footer";
import { useEffect } from "react";
import { useTheme } from "next-themes";
import { LeadCaptureProvider } from "@/components/lead-capture/LeadCaptureContext";
import { LandingChatWidget } from "@/components/lead-capture/LandingChatWidget";

export default function MarketingLayout() {
  const { setTheme } = useTheme();

  // Force dark mode on marketing/landing pages
  useEffect(() => {
    setTheme("dark");
    return () => {
      setTheme("light");
    };
  }, [setTheme]);

  return (
    <LeadCaptureProvider>
      <div className="min-h-screen flex flex-col landing-bg">
        <MarketingNav />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
        <LandingChatWidget />
      </div>
    </LeadCaptureProvider>
  );
}
