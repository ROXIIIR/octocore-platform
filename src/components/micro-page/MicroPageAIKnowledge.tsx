import { useState } from "react";
import { useTranslation } from "react-i18next";
import { MicroPageData, AIKnowledge, AISettings } from "./types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Save, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface Props {
  page: MicroPageData;
  onSave: (u: Partial<MicroPageData>) => Promise<void>;
  saving: boolean;
}

export function MicroPageAIKnowledge({ page, onSave, saving }: Props) {
  const { t } = useTranslation();
  const [knowledge, setKnowledge] = useState<AIKnowledge>(page.ai_knowledge);
  const [settings, setSettings] = useState<AISettings>(page.ai_settings);

  const update = (key: keyof AIKnowledge, value: any) => setKnowledge(k => ({ ...k, [key]: value }));

  const handleSave = () => onSave({ ai_knowledge: knowledge, ai_settings: settings });

  const syncFromPage = () => {
    const sections = page.sections;
    const about = sections.find(s => s.id === "about");
    const rooms = sections.find(s => s.id === "rooms");
    const amenities = sections.find(s => s.id === "amenities");
    const policies = sections.find(s => s.id === "policies");
    const faq = sections.find(s => s.id === "faq");
    const contact = sections.find(s => s.id === "contact");

    setKnowledge(k => ({
      ...k,
      business_description: about?.content?.text || k.business_description,
      amenities: amenities?.content?.items || k.amenities,
      room_types: (rooms?.content?.items || []).map((i: any) => `${i.name} - ${i.description} (${i.price})`),
      policies: policies?.content?.text || k.policies,
      faqs: faq?.content?.items || k.faqs,
      contact_info: contact ? `${contact.content.email}, ${contact.content.phone}, ${contact.content.address}` : k.contact_info,
    }));
    toast.success(t("microPage.ai.synced"));
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <p className="text-sm text-muted-foreground">{t("microPage.ai.description")}</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={syncFromPage}><RefreshCw className="h-4 w-4 mr-1.5" />{t("microPage.ai.syncFromPage")}</Button>
          <Button size="sm" onClick={handleSave} disabled={saving}><Save className="h-4 w-4 mr-1.5" />{saving ? t("microPage.builder.saving") : t("microPage.builder.save")}</Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border bg-card p-4">
          <h4 className="font-semibold text-sm">{t("microPage.ai.structuredInfo")}</h4>
          <div><Label>{t("microPage.ai.businessDescription")}</Label><Textarea value={knowledge.business_description} onChange={e => update("business_description", e.target.value)} rows={3} /></div>
          <div><Label>{t("microPage.ai.location")}</Label><Input value={knowledge.location} onChange={e => update("location", e.target.value)} /></div>
          <div><Label>{t("microPage.ai.amenities")}</Label><Input value={knowledge.amenities.join(", ")} onChange={e => update("amenities", e.target.value.split(",").map(s => s.trim()).filter(Boolean))} /></div>
          <div><Label>{t("microPage.ai.roomTypes")}</Label><Input value={knowledge.room_types.join(", ")} onChange={e => update("room_types", e.target.value.split(",").map(s => s.trim()).filter(Boolean))} /></div>
          <div><Label>{t("microPage.ai.pricingInfo")}</Label><Textarea value={knowledge.pricing_info} onChange={e => update("pricing_info", e.target.value)} rows={2} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>{t("microPage.ai.checkInTime")}</Label><Input value={knowledge.check_in_time} onChange={e => update("check_in_time", e.target.value)} /></div>
            <div><Label>{t("microPage.ai.checkOutTime")}</Label><Input value={knowledge.check_out_time} onChange={e => update("check_out_time", e.target.value)} /></div>
          </div>
          <div><Label>{t("microPage.ai.policies")}</Label><Textarea value={knowledge.policies} onChange={e => update("policies", e.target.value)} rows={3} /></div>
          <div><Label>{t("microPage.ai.contactInfo")}</Label><Input value={knowledge.contact_info} onChange={e => update("contact_info", e.target.value)} /></div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4 space-y-4">
            <h4 className="font-semibold text-sm">{t("microPage.ai.freeTextTitle")}</h4>
            <Textarea value={knowledge.free_text} onChange={e => update("free_text", e.target.value)} rows={6} placeholder={t("microPage.ai.freeTextPlaceholder")} />
          </div>

          <div className="rounded-xl border bg-card p-4 space-y-4">
            <h4 className="font-semibold text-sm">{t("microPage.ai.aiBehavior")}</h4>
            <div>
              <Label>{t("microPage.ai.tone")}</Label>
              <Select value={settings.tone} onValueChange={v => setSettings(s => ({ ...s, tone: v as any }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="friendly">{t("microPage.ai.toneFriendly")}</SelectItem>
                  <SelectItem value="professional">{t("microPage.ai.toneProfessional")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{t("microPage.ai.responseStyle")}</Label>
              <Select value={settings.style} onValueChange={v => setSettings(s => ({ ...s, style: v as any }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="short">{t("microPage.ai.styleShort")}</SelectItem>
                  <SelectItem value="detailed">{t("microPage.ai.styleDetailed")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{t("microPage.ai.salesIntent")}</Label>
              <Select value={settings.sales_intent} onValueChange={v => setSettings(s => ({ ...s, sales_intent: v as any }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">{t("microPage.ai.salesLow")}</SelectItem>
                  <SelectItem value="medium">{t("microPage.ai.salesMedium")}</SelectItem>
                  <SelectItem value="high">{t("microPage.ai.salesHigh")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
