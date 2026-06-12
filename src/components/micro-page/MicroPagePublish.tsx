import { useTranslation } from "react-i18next";
import { MicroPageData } from "./types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Copy, Globe, GlobeLock, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const RESERVED_WORDS = ["admin", "login", "signup", "api", "hotel", "accept-invite", "settings", "dashboard"];

interface Props {
  page: MicroPageData;
  onSave: (u: Partial<MicroPageData>) => Promise<void>;
  saving: boolean;
}

export function MicroPagePublish({ page, onSave, saving }: Props) {
  const { t } = useTranslation();
  const [path, setPath] = useState(page.custom_path);
  const [pathError, setPathError] = useState("");
  const [checking, setChecking] = useState(false);
  const baseUrl = "https://octocore.lovable.app";
  const publicUrl = `${baseUrl}/${path}`;
  const isPublished = page.status === "published";

  useEffect(() => {
    if (path === page.custom_path) { setPathError(""); return; }
    const valid = /^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(path) || /^[a-z0-9]$/.test(path);
    if (!valid && path.length > 0) { setPathError(t("microPage.publish.pathInvalid")); return; }
    if (RESERVED_WORDS.includes(path)) { setPathError(t("microPage.publish.pathReserved")); return; }
    if (path.length < 2) { setPathError(t("microPage.publish.pathMinLength")); return; }

    setChecking(true);
    const timer = setTimeout(async () => {
      const { data } = await supabase.from("micro_pages").select("id").eq("custom_path", path).neq("id", page.id);
      setPathError(data && data.length > 0 ? t("microPage.publish.pathTaken") : "");
      setChecking(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [path, t]);

  const handlePublish = () => {
    onSave({ status: "published", published_at: new Date().toISOString(), custom_path: path });
  };

  const handleUnpublish = () => {
    onSave({ status: "draft" });
  };

  const savePath = () => {
    if (!pathError && path !== page.custom_path) onSave({ custom_path: path });
  };

  const copyLink = () => { navigator.clipboard.writeText(publicUrl); toast.success(t("microPage.publish.copied")); };

  return (
    <div className="space-y-6 mt-4">
      <div className="rounded-xl border bg-card p-5 space-y-4">
        <h4 className="font-semibold">{t("microPage.publish.customUrl")}</h4>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground shrink-0">{baseUrl}/</span>
          <Input value={path} onChange={e => setPath(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} className="max-w-xs" />
          <Button variant="outline" size="sm" onClick={savePath} disabled={!!pathError || path === page.custom_path || saving}>{t("microPage.publish.save")}</Button>
        </div>
        {pathError && <p className="text-xs text-destructive flex items-center gap-1"><AlertTriangle className="h-3 w-3" />{pathError}</p>}
        {!pathError && path.length >= 2 && <p className="text-xs text-muted-foreground">{t("microPage.publish.pathPreview")}: {publicUrl}</p>}
      </div>

      <div className="rounded-xl border bg-card p-5 space-y-4">
        <div className="flex items-center gap-3">
          {isPublished ? <Globe className="h-5 w-5 text-green-500" /> : <GlobeLock className="h-5 w-5 text-muted-foreground" />}
          <div>
            <h4 className="font-semibold">{isPublished ? t("microPage.publish.publishedStatus") : t("microPage.publish.draftStatus")}</h4>
            {page.published_at && <p className="text-xs text-muted-foreground">{t("microPage.publish.lastPublished")}: {format(new Date(page.published_at), "MMM d, yyyy HH:mm")}</p>}
          </div>
        </div>
        <div className="flex gap-2">
          {isPublished ? (
            <>
              <Button variant="outline" onClick={handleUnpublish} disabled={saving}>{t("microPage.publish.unpublish")}</Button>
              <Button variant="outline" onClick={copyLink}><Copy className="h-4 w-4 mr-1.5" />{t("microPage.overview.copyLink")}</Button>
            </>
          ) : (
            <Button onClick={handlePublish} disabled={saving || !!pathError}>{saving ? t("microPage.publish.publishing") : t("microPage.publish.publishPage")}</Button>
          )}
        </div>
      </div>
    </div>
  );
}
