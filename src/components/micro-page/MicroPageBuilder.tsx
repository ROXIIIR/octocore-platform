import { useState } from "react";
import { useTranslation } from "react-i18next";
import { MicroPageData, MicroPageSection } from "./types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ChevronUp, ChevronDown, Save } from "lucide-react";

interface Props {
  page: MicroPageData;
  onSave: (u: Partial<MicroPageData>) => Promise<void>;
  saving: boolean;
}

export function MicroPageBuilder({ page, onSave, saving }: Props) {
  const { t } = useTranslation();
  const [sections, setSections] = useState<MicroPageSection[]>(page.sections);
  const [expanded, setExpanded] = useState<string | null>(null);

  const toggle = (id: string) => {
    setSections(s => s.map(sec => sec.id === id ? { ...sec, enabled: !sec.enabled } : sec));
  };

  const move = (idx: number, dir: -1 | 1) => {
    const arr = [...sections];
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    setSections(arr);
  };

  const updateContent = (id: string, key: string, value: any) => {
    setSections(s => s.map(sec => sec.id === id ? { ...sec, content: { ...sec.content, [key]: value } } : sec));
  };

  const handleSave = () => onSave({ sections });

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{t("microPage.builder.description")}</p>
        <Button onClick={handleSave} disabled={saving} size="sm"><Save className="h-4 w-4 mr-1.5" />{saving ? t("microPage.builder.saving") : t("microPage.builder.save")}</Button>
      </div>

      <div className="space-y-2">
        {sections.map((sec, idx) => (
          <div key={sec.id} className="rounded-xl border bg-card overflow-hidden">
            <div className="flex items-center gap-3 p-3">
              <Switch checked={sec.enabled} onCheckedChange={() => toggle(sec.id)} />
              <span className="text-sm font-medium flex-1">{sec.label}</span>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => move(idx, -1)} disabled={idx === 0}><ChevronUp className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => move(idx, 1)} disabled={idx === sections.length - 1}><ChevronDown className="h-4 w-4" /></Button>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setExpanded(expanded === sec.id ? null : sec.id)}>
                {expanded === sec.id ? t("microPage.builder.collapse") : t("microPage.builder.edit")}
              </Button>
            </div>
            {expanded === sec.id && (
              <div className="border-t p-4 space-y-3">
                <SectionEditor section={sec} onChange={(k, v) => updateContent(sec.id, k, v)} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function SectionEditor({ section, onChange }: { section: MicroPageSection; onChange: (k: string, v: any) => void }) {
  const { t } = useTranslation();
  const { id, content } = section;

  if (id === "hero") return (
    <div className="space-y-3">
      <div><Label>{t("microPage.builder.heroTitle")}</Label><Input value={content.title || ""} onChange={e => onChange("title", e.target.value)} /></div>
      <div><Label>{t("microPage.builder.heroSubtitle")}</Label><Input value={content.subtitle || ""} onChange={e => onChange("subtitle", e.target.value)} /></div>
      <div><Label>{t("microPage.builder.ctaText")}</Label><Input value={content.cta_text || ""} onChange={e => onChange("cta_text", e.target.value)} /></div>
      <div><Label>{t("microPage.builder.imageUrl")}</Label><Input value={content.image_url || ""} onChange={e => onChange("image_url", e.target.value)} placeholder="https://..." /></div>
    </div>
  );

  if (id === "about") return (
    <div><Label>{t("microPage.builder.aboutLabel")}</Label><Textarea value={content.text || ""} onChange={e => onChange("text", e.target.value)} rows={4} /></div>
  );

  if (id === "rooms") return (
    <div className="space-y-3">
      <Label>{t("microPage.builder.roomsLabel")}</Label>
      <Textarea value={(content.items || []).map((i: any) => `${i.name} | ${i.description} | ${i.price}`).join("\n")} onChange={e => {
        const items = e.target.value.split("\n").filter(Boolean).map(line => {
          const [name = "", description = "", price = ""] = line.split("|").map(s => s.trim());
          return { name, description, price };
        });
        onChange("items", items);
      }} rows={5} placeholder="Deluxe Room | Sea view, king bed | €120/night" />
    </div>
  );

  if (id === "amenities") return (
    <div><Label>{t("microPage.builder.amenitiesLabel")}</Label><Input value={(content.items || []).join(", ")} onChange={e => onChange("items", e.target.value.split(",").map((s: string) => s.trim()).filter(Boolean))} placeholder="WiFi, Pool, Spa, Parking" /></div>
  );

  if (id === "gallery") return (
    <div><Label>{t("microPage.builder.galleryLabel")}</Label><Textarea value={(content.images || []).join("\n")} onChange={e => onChange("images", e.target.value.split("\n").filter(Boolean))} rows={4} placeholder="https://..." /></div>
  );

  if (id === "policies") return (
    <div><Label>{t("microPage.builder.policiesLabel")}</Label><Textarea value={content.text || ""} onChange={e => onChange("text", e.target.value)} rows={4} /></div>
  );

  if (id === "faq") return (
    <div><Label>{t("microPage.builder.faqLabel")}</Label><Textarea value={(content.items || []).map((i: any) => `${i.question} | ${i.answer}`).join("\n")} onChange={e => {
      const items = e.target.value.split("\n").filter(Boolean).map(line => {
        const [question = "", answer = ""] = line.split("|").map(s => s.trim());
        return { question, answer };
      });
      onChange("items", items);
    }} rows={5} /></div>
  );

  if (id === "contact") return (
    <div className="space-y-3">
      <div><Label>{t("microPage.builder.emailLabel")}</Label><Input value={content.email || ""} onChange={e => onChange("email", e.target.value)} /></div>
      <div><Label>{t("microPage.builder.phoneLabel")}</Label><Input value={content.phone || ""} onChange={e => onChange("phone", e.target.value)} /></div>
      <div><Label>{t("microPage.builder.addressLabel")}</Label><Input value={content.address || ""} onChange={e => onChange("address", e.target.value)} /></div>
    </div>
  );

  if (id === "reservation_cta") return (
    <div className="space-y-3">
      <div><Label>{t("microPage.builder.heroTitle")}</Label><Input value={content.title || ""} onChange={e => onChange("title", e.target.value)} /></div>
      <div><Label>{t("microPage.builder.heroSubtitle")}</Label><Input value={content.subtitle || ""} onChange={e => onChange("subtitle", e.target.value)} /></div>
      <div><Label>{t("microPage.builder.ctaText")}</Label><Input value={content.cta_text || ""} onChange={e => onChange("cta_text", e.target.value)} /></div>
    </div>
  );

  if (id === "ai_chat") return (
    <p className="text-sm text-muted-foreground">{t("microPage.builder.aiChatNote")}</p>
  );

  return <p className="text-sm text-muted-foreground">{t("microPage.builder.noEditableFields")}</p>;
}
