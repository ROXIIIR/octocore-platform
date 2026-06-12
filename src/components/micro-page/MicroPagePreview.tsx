import { useState } from "react";
import { useTranslation } from "react-i18next";
import { MicroPageData } from "./types";
import { Button } from "@/components/ui/button";
import { Monitor, Smartphone } from "lucide-react";

interface Props {
  page: MicroPageData;
}

export function MicroPagePreview({ page }: Props) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<"desktop" | "mobile">("desktop");
  const publicUrl = `${window.location.origin}/${page.custom_path}`;

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center gap-2">
        <Button variant={mode === "desktop" ? "default" : "outline"} size="sm" onClick={() => setMode("desktop")}><Monitor className="h-4 w-4 mr-1.5" />{t("microPage.preview.desktop")}</Button>
        <Button variant={mode === "mobile" ? "default" : "outline"} size="sm" onClick={() => setMode("mobile")}><Smartphone className="h-4 w-4 mr-1.5" />{t("microPage.preview.mobile")}</Button>
      </div>
      <div className="rounded-xl border bg-muted/30 p-2 flex justify-center">
        <iframe
          src={publicUrl}
          className="rounded-lg border bg-white transition-all duration-300"
          style={{ width: mode === "mobile" ? 375 : "100%", height: 700, maxWidth: "100%" }}
          title="Micro-Page Preview"
        />
      </div>
    </div>
  );
}
