import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/shared/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useHotelClient } from "@/hooks/useHotelClient";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MicroPageOverview } from "@/components/micro-page/MicroPageOverview";
import { MicroPageBuilder } from "@/components/micro-page/MicroPageBuilder";
import { MicroPageAIKnowledge } from "@/components/micro-page/MicroPageAIKnowledge";
import { MicroPageReservationSetup } from "@/components/micro-page/MicroPageReservationSetup";
import { MicroPagePreview } from "@/components/micro-page/MicroPagePreview";
import { MicroPagePublish } from "@/components/micro-page/MicroPagePublish";
import type { MicroPageData } from "@/components/micro-page/types";

const DEFAULT_SECTIONS = [
  { id: "hero", label: "Hero", enabled: true, content: { title: "", subtitle: "", cta_text: "Book Now", image_url: "" } },
  { id: "about", label: "About", enabled: true, content: { text: "" } },
  { id: "rooms", label: "Rooms / Offers", enabled: true, content: { items: [] } },
  { id: "amenities", label: "Amenities", enabled: true, content: { items: [] } },
  { id: "gallery", label: "Gallery", enabled: false, content: { images: [] } },
  { id: "policies", label: "Policies", enabled: false, content: { text: "" } },
  { id: "faq", label: "FAQ", enabled: false, content: { items: [] } },
  { id: "contact", label: "Contact", enabled: true, content: { email: "", phone: "", address: "" } },
  { id: "reservation_cta", label: "Reservation CTA", enabled: true, content: { title: "Ready to Book?", subtitle: "Reserve your stay today", cta_text: "Check Availability" } },
  { id: "ai_chat", label: "AI Chat", enabled: true, content: {} },
];

export default function HotelMicroPage() {
  const { t } = useTranslation();
  const { clientId, hotelName, loading: clientLoading } = useHotelClient();
  const [page, setPage] = useState<MicroPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (!clientId) return;
    fetchPage();
  }, [clientId]);

  const fetchPage = async () => {
    if (!clientId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("micro_pages")
      .select("*")
      .eq("client_id", clientId)
      .maybeSingle();
    
    if (data) {
      setPage(data as unknown as MicroPageData);
    }
    setLoading(false);
  };

  const createPage = async () => {
    if (!clientId || !hotelName) return;
    const slug = hotelName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    setSaving(true);
    const { data, error } = await supabase.from("micro_pages").insert({
      client_id: clientId,
      custom_path: slug,
      sections: DEFAULT_SECTIONS as any,
      ai_knowledge: {
        business_description: "",
        location: "",
        amenities: [],
        room_types: [],
        pricing_info: "",
        check_in_time: "14:00",
        check_out_time: "11:00",
        policies: "",
        faqs: [],
        contact_info: "",
        free_text: "",
      } as any,
    }).select().single();

    if (error) {
      toast.error(error.message);
    } else {
      setPage(data as unknown as MicroPageData);
      toast.success(t("microPage.createPage") + "!");
    }
    setSaving(false);
  };

  const savePage = async (updates: Partial<MicroPageData>) => {
    if (!page) return;
    setSaving(true);
    const { error } = await supabase
      .from("micro_pages")
      .update(updates as any)
      .eq("id", page.id);
    if (error) {
      toast.error(error.message);
    } else {
      setPage({ ...page, ...updates });
      toast.success(t("common.save") + "!");
    }
    setSaving(false);
  };

  if (clientLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!page) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("microPage.title")} description={t("microPage.description")} />
        <div className="rounded-xl border bg-card p-8 text-center space-y-4">
          <h3 className="text-lg font-semibold">{t("microPage.getStarted")}</h3>
          <p className="text-muted-foreground text-sm max-w-md mx-auto">
            {t("microPage.getStartedDesc")}
          </p>
          <button onClick={createPage} disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50">
            {saving ? t("microPage.creating") : t("microPage.createPage")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader title={t("microPage.title")} description={t("microPage.description")} />
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3 lg:grid-cols-6">
          <TabsTrigger value="overview">{t("microPage.tabs.overview")}</TabsTrigger>
          <TabsTrigger value="builder">{t("microPage.tabs.builder")}</TabsTrigger>
          <TabsTrigger value="ai">{t("microPage.tabs.ai")}</TabsTrigger>
          <TabsTrigger value="reservation">{t("microPage.tabs.reservation")}</TabsTrigger>
          <TabsTrigger value="preview">{t("microPage.tabs.preview")}</TabsTrigger>
          <TabsTrigger value="publish">{t("microPage.tabs.publish")}</TabsTrigger>
        </TabsList>
        <TabsContent value="overview"><MicroPageOverview page={page} onSave={savePage} /></TabsContent>
        <TabsContent value="builder"><MicroPageBuilder page={page} onSave={savePage} saving={saving} /></TabsContent>
        <TabsContent value="ai"><MicroPageAIKnowledge page={page} onSave={savePage} saving={saving} /></TabsContent>
        <TabsContent value="reservation"><MicroPageReservationSetup page={page} onSave={savePage} saving={saving} /></TabsContent>
        <TabsContent value="preview"><MicroPagePreview page={page} /></TabsContent>
        <TabsContent value="publish"><MicroPagePublish page={page} onSave={savePage} saving={saving} /></TabsContent>
      </Tabs>
    </div>
  );
}
