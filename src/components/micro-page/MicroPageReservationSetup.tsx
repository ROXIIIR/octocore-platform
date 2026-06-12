import { useState } from "react";
import { useTranslation } from "react-i18next";
import { MicroPageData, ReservationConfig } from "./types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Save } from "lucide-react";

interface Props {
  page: MicroPageData;
  onSave: (u: Partial<MicroPageData>) => Promise<void>;
  saving: boolean;
}

export function MicroPageReservationSetup({ page, onSave, saving }: Props) {
  const { t } = useTranslation();
  const [config, setConfig] = useState<ReservationConfig>(page.reservation_config);
  const [whatsapp, setWhatsapp] = useState(page.whatsapp_number || "");

  const ALL_FIELDS = [
    { id: "name", label: t("microPage.reservation.fieldName") },
    { id: "email", label: t("microPage.reservation.fieldEmail") },
    { id: "phone", label: t("microPage.reservation.fieldPhone") },
    { id: "dates", label: t("microPage.reservation.fieldDates") },
    { id: "guests", label: t("microPage.reservation.fieldGuests") },
    { id: "notes", label: t("microPage.reservation.fieldNotes") },
  ];

  const toggleField = (id: string) => {
    setConfig(c => ({
      ...c,
      fields: c.fields.includes(id) ? c.fields.filter(f => f !== id) : [...c.fields, id],
      required: c.fields.includes(id) ? c.required.filter(f => f !== id) : c.required,
    }));
  };

  const toggleRequired = (id: string) => {
    setConfig(c => ({
      ...c,
      required: c.required.includes(id) ? c.required.filter(f => f !== id) : [...c.required, id],
    }));
  };

  const handleSave = () => onSave({ reservation_config: config, whatsapp_number: whatsapp || null });

  return (
    <div className="space-y-6 mt-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{t("microPage.reservation.description")}</p>
        <Button size="sm" onClick={handleSave} disabled={saving}><Save className="h-4 w-4 mr-1.5" />{saving ? t("microPage.builder.saving") : t("microPage.builder.save")}</Button>
      </div>

      <div className="rounded-xl border bg-card p-5 space-y-4">
        <h4 className="font-semibold text-sm">{t("microPage.reservation.fieldsTitle")}</h4>
        <div className="space-y-3">
          {ALL_FIELDS.map(f => (
            <div key={f.id} className="flex items-center gap-4">
              <Checkbox checked={config.fields.includes(f.id)} onCheckedChange={() => toggleField(f.id)} />
              <span className="text-sm flex-1">{f.label}</span>
              {config.fields.includes(f.id) && (
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Checkbox checked={config.required.includes(f.id)} onCheckedChange={() => toggleRequired(f.id)} />
                  {t("microPage.reservation.required")}
                </label>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border bg-card p-5 space-y-3">
        <h4 className="font-semibold text-sm">{t("microPage.reservation.confirmationTitle")}</h4>
        <Textarea value={config.confirmation_message} onChange={e => setConfig(c => ({ ...c, confirmation_message: e.target.value }))} rows={2} />
      </div>

      <div className="rounded-xl border bg-card p-5 space-y-3">
        <h4 className="font-semibold text-sm">{t("microPage.reservation.whatsappTitle")}</h4>
        <p className="text-xs text-muted-foreground">{t("microPage.reservation.whatsappDesc")}</p>
        <Input value={whatsapp} onChange={e => setWhatsapp(e.target.value)} placeholder="+40712345678" />
      </div>
    </div>
  );
}
