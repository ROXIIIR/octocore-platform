import { useEffect, useState } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { supabase } from "@/integrations/supabase/client";
import { ExternalLink, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { TablePagination, paginateArray } from "@/components/shared/TablePagination";

interface MicroPageRow {
  id: string;
  custom_path: string;
  status: string;
  published_at: string | null;
  updated_at: string;
  clients: { hotel_name: string; owner_name: string } | null;
}

export default function AdminMicroPages() {
  const [pages, setPages] = useState<MicroPageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    supabase
      .from("micro_pages")
      .select("id, custom_path, status, published_at, updated_at, clients(hotel_name, owner_name)")
      .order("updated_at", { ascending: false })
      .then(({ data }) => {
        setPages((data || []) as unknown as MicroPageRow[]);
        setLoading(false);
      });
  }, []);

  const paginated = paginateArray(pages, currentPage, pageSize);

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Micro-Pages" description="Overview of all client micro-pages." />
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b bg-muted/50">
              <th className="text-left p-3 font-medium">Hotel</th>
              <th className="text-left p-3 font-medium">Owner</th>
              <th className="text-left p-3 font-medium">Path</th>
              <th className="text-left p-3 font-medium">Status</th>
              <th className="text-left p-3 font-medium">Actions</th>
            </tr></thead>
            <tbody>
              {paginated.map(p => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="p-3">{p.clients?.hotel_name || "—"}</td>
                  <td className="p-3">{p.clients?.owner_name || "—"}</td>
                  <td className="p-3 font-mono text-xs">/{p.custom_path}</td>
                  <td className="p-3"><StatusBadge status={p.status} /></td>
                  <td className="p-3">
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/${p.custom_path}`); toast.success("Copied!"); }}>
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      {p.status === "published" && (
                        <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
                          <a href={`/${p.custom_path}`} target="_blank"><ExternalLink className="h-3.5 w-3.5" /></a>
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {pages.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No micro-pages created yet.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="p-3">
          <TablePagination totalItems={pages.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
        </div>
      </div>
    </div>
  );
}
