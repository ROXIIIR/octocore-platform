import { useTranslation } from "react-i18next";
import { MicroPageData } from "./types";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface Props {
  page: MicroPageData;
  onSave: (u: Partial<MicroPageData>) => Promise<void>;
}

export function MicroPageOverview({ page }: Props) {
  const { t } = useTranslation();
  const publicUrl = `https://octocore.lovable.app/${page.custom_path}`;

  const copyLink = () => {
    navigator.clipboard.writeText(publicUrl);
    toast.success(t("microPage.overview.linkCopied"));
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground mb-1">{t("microPage.overview.status")}</p>
          <StatusBadge status={page.status} />
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground mb-1">{t("microPage.overview.publicUrl")}</p>
          <p className="text-sm font-medium truncate">/{page.custom_path}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground mb-1">{t("microPage.overview.lastUpdated")}</p>
          <p className="text-sm font-medium">{format(new Date(page.updated_at), "MMM d, yyyy HH:mm")}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground mb-1">{t("microPage.overview.published")}</p>
          <p className="text-sm font-medium">{page.published_at ? format(new Date(page.published_at), "MMM d, yyyy") : t("microPage.overview.notYet")}</p>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-5">
        <h3 className="font-semibold mb-3">{t("microPage.overview.quickActions")}</h3>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={copyLink}><Copy className="h-4 w-4 mr-1.5" />{t("microPage.overview.copyLink")}</Button>
          <Button variant="outline" size="sm" asChild>
            <a href={publicUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4 mr-1.5" />{t("microPage.overview.preview")}</a>
          </Button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-xl border bg-card p-5">
          <h3 className="font-semibold mb-1">{t("microPage.overview.views")}</h3>
          <p className="text-3xl font-bold text-primary">—</p>
          <p className="text-xs text-muted-foreground mt-1">{t("microPage.overview.analyticsSoon")}</p>
        </div>
        <div className="rounded-xl border bg-card p-5">
          <h3 className="font-semibold mb-1">{t("microPage.overview.leads")}</h3>
          <p className="text-3xl font-bold text-accent">—</p>
          <p className="text-xs text-muted-foreground mt-1">{t("microPage.overview.analyticsSoon")}</p>
        </div>
      </div>
    </div>
  );
}
