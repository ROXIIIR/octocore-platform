import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Search, Eye, Pencil, MoreHorizontal, Loader2, Clock, Sparkles } from "lucide-react";
import { TablePagination, paginateArray } from "@/components/shared/TablePagination";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { logAudit } from "@/lib/audit";
import { ExtendTrialDialog, ChangePlanDialog } from "@/components/admin/ClientTrialActions";

type Client = Tables<"clients">;
type ClientPlan = "starter" | "pro" | "business";
type ClientStatus = "active" | "trialing" | "past_due" | "suspended";

const emptyForm = {
  hotel_name: "",
  owner_name: "",
  email: "",
  phone: "",
  plan: "starter" as ClientPlan,
  property_size: "",
  notes: "",
};

export default function AdminClients() {
  const { t } = useTranslation();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editForm, setEditForm] = useState(emptyForm);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [extendOpen, setExtendOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [actionClient, setActionClient] = useState<Client | null>(null);

  const fetchClients = async () => {
    const { data, error } = await supabase.from("clients").select("*").order("created_at", { ascending: false });
    if (error) toast.error("Failed to load clients");
    else setClients(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchClients(); }, []);

  const filtered = clients.filter(c => {
    const matchesSearch = c.hotel_name.toLowerCase().includes(search.toLowerCase()) || c.owner_name.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    const matchesPlan = planFilter === "all" || c.plan === planFilter;
    return matchesSearch && matchesStatus && matchesPlan;
  });

  // Reset to page 1 when filters change
  useEffect(() => { setCurrentPage(1); }, [search, statusFilter, planFilter]);

  const paginatedItems = paginateArray(filtered, currentPage, pageSize);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      // 1. Invite user via edge function (sends activation email)
      const { data: inviteData, error: inviteError } = await supabase.functions.invoke("create-user", {
        body: {
          email: form.email,
          full_name: form.owner_name,
          role: "hotel_owner",
          redirectTo: `${window.location.origin}/accept-invite`,
        },
      });
      if (inviteError) throw inviteError;
      if (inviteData?.error) throw new Error(inviteData.error);

      // 2. Create client record linked to the new user
      const insert: TablesInsert<"clients"> = {
        hotel_name: form.hotel_name, owner_name: form.owner_name, email: form.email,
        phone: form.phone || null, plan: form.plan, property_size: form.property_size ? parseInt(form.property_size) : 0, notes: form.notes,
        user_id: inviteData?.userId || null,
      };
      const { error } = await supabase.from("clients").insert(insert);
      if (error) throw error;

      toast.success(t("admin.clients.createdWithInvite", "Client created and invitation email sent!"));
      logAudit({ type: "admin_action", action: `Created client: ${form.hotel_name}`, target: form.hotel_name, metadata: `Plan: ${form.plan}, Owner: ${form.owner_name}` });
      setForm(emptyForm); setAddOpen(false); fetchClients();
    } catch (err: any) {
      toast.error("Failed to create client: " + (err?.message || "Unknown error"));
    }
    setSaving(false);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;
    setSaving(true);
    const update: TablesUpdate<"clients"> = {
      hotel_name: editForm.hotel_name, owner_name: editForm.owner_name, email: editForm.email,
      phone: editForm.phone || null, plan: editForm.plan, property_size: editForm.property_size ? parseInt(editForm.property_size) : 0, notes: editForm.notes,
    };
    const { error } = await supabase.from("clients").update(update).eq("id", selectedClient.id);
    setSaving(false);
    if (error) { toast.error("Failed to update client: " + error.message); }
    else {
      toast.success("Client updated successfully");
      logAudit({ type: "admin_action", action: `Updated client: ${editForm.hotel_name}`, target: selectedClient.hotel_name });
      setEditOpen(false); setSelectedClient(null); fetchClients();
    }
  };

  const handleStatusChange = async (client: Client, newStatus: ClientStatus) => {
    const { error } = await supabase.from("clients").update({ status: newStatus }).eq("id", client.id);
    if (error) { toast.error("Failed to update status"); }
    else {
      toast.success(`Client ${newStatus === "suspended" ? "suspended" : "activated"}`);
      logAudit({ type: "admin_action", action: `${newStatus === "suspended" ? "Suspended" : "Activated"} client`, target: client.hotel_name, status: newStatus === "suspended" ? "warning" : "success" });
      fetchClients();
      if (selectedClient?.id === client.id) setSelectedClient({ ...client, status: newStatus });
    }
  };

  const handleDelete = async (client: Client) => {
    if (!confirm(t("admin.clients.confirmDelete", `Are you sure you want to permanently delete "${client.hotel_name}"? This action cannot be undone.`))) return;
    const { error } = await supabase.from("clients").delete().eq("id", client.id);
    if (error) { toast.error("Failed to delete client: " + error.message); }
    else {
      toast.success(t("admin.clients.deleted", "Client deleted successfully"));
      logAudit({ type: "admin_action", action: `Deleted client: ${client.hotel_name}`, target: client.hotel_name, status: "warning" });
      if (selectedClient?.id === client.id) setSelectedClient(null);
      fetchClients();
    }
  };

  const openEdit = (client: Client) => {
    setSelectedClient(client);
    setEditForm({ hotel_name: client.hotel_name, owner_name: client.owner_name, email: client.email, phone: client.phone || "", plan: client.plan, property_size: client.property_size?.toString() || "", notes: client.notes || "" });
    setEditOpen(true);
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  };

  const renderForm = (
    formState: typeof emptyForm,
    setFormState: React.Dispatch<React.SetStateAction<typeof emptyForm>>,
    onSubmit: (e: React.FormEvent) => void,
    submitLabel: string
  ) => (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2"><Label>{t("admin.clients.hotelName")}</Label><Input value={formState.hotel_name} onChange={e => setFormState(s => ({ ...s, hotel_name: e.target.value }))} required /></div>
        <div className="space-y-2"><Label>{t("admin.clients.ownerName")}</Label><Input value={formState.owner_name} onChange={e => setFormState(s => ({ ...s, owner_name: e.target.value }))} required /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2"><Label>{t("common.email")}</Label><Input type="email" value={formState.email} onChange={e => setFormState(s => ({ ...s, email: e.target.value }))} required /></div>
        <div className="space-y-2"><Label>{t("common.phone")}</Label><Input value={formState.phone} onChange={e => setFormState(s => ({ ...s, phone: e.target.value }))} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2"><Label>{t("admin.clients.plan")}</Label>
          <Select value={formState.plan} onValueChange={v => setFormState(s => ({ ...s, plan: v as ClientPlan }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="starter">Starter</SelectItem><SelectItem value="pro">Pro</SelectItem><SelectItem value="business">Business</SelectItem></SelectContent>
          </Select>
        </div>
        <div className="space-y-2"><Label>{t("admin.clients.propertySize")}</Label><Input type="number" value={formState.property_size} onChange={e => setFormState(s => ({ ...s, property_size: e.target.value }))} /></div>
      </div>
      <div className="space-y-2"><Label>{t("common.notes")}</Label><Textarea value={formState.notes} onChange={e => setFormState(s => ({ ...s, notes: e.target.value }))} /></div>
      <Button type="submit" className="w-full bg-gradient-cta hover:opacity-90" disabled={saving}>
        {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}{submitLabel}
      </Button>
    </form>
  );

  return (
    <div className="space-y-6">
      <PageHeader title={t("admin.clients.title")} description={t("admin.clients.description")}>
        <Dialog open={addOpen} onOpenChange={o => { setAddOpen(o); if (!o) setForm(emptyForm); }}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-orange hover:opacity-90 text-accent-foreground"><Plus className="h-4 w-4 mr-2" />{t("admin.clients.addClient")}</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle className="font-display">{t("admin.clients.addNewClient")}</DialogTitle></DialogHeader>
            {renderForm(form, setForm, handleCreate, t("admin.clients.createClient"))}
          </DialogContent>
        </Dialog>
      </PageHeader>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder={t("admin.clients.searchClients")} className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder={t("common.status")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.clients.allStatus")}</SelectItem>
            <SelectItem value="active">{t("admin.clients.active")}</SelectItem>
            <SelectItem value="trialing">{t("admin.clients.trialing")}</SelectItem>
            <SelectItem value="past_due">{t("admin.clients.pastDue")}</SelectItem>
            <SelectItem value="suspended">{t("admin.clients.suspended")}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={planFilter} onValueChange={setPlanFilter}>
          <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder={t("admin.clients.plan")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.clients.allPlans")}</SelectItem>
            <SelectItem value="starter">Starter</SelectItem>
            <SelectItem value="pro">Pro</SelectItem>
            <SelectItem value="business">Business</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-xl border bg-card shadow-premium overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            {clients.length === 0 ? t("admin.clients.noClients") : t("admin.clients.noMatch")}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("admin.clients.hotel")}</TableHead>
                <TableHead>{t("admin.clients.owner")}</TableHead>
                <TableHead>{t("admin.clients.plan")}</TableHead>
                <TableHead>{t("common.status")}</TableHead>
                <TableHead>Trial ends</TableHead>
                <TableHead>{t("admin.clients.rooms")}</TableHead>
                <TableHead>{t("admin.clients.created")}</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedItems.map(c => {
                const trialEnd = (c as unknown as { trial_ends_at?: string | null }).trial_ends_at;
                const trialEndDate = trialEnd ? new Date(trialEnd) : null;
                const isTrialing = c.status === "trialing";
                const expired = isTrialing && !!trialEndDate && trialEndDate.getTime() <= Date.now();
                return (
                  <TableRow key={c.id} className="cursor-pointer" onClick={() => setSelectedClient(c)}>
                    <TableCell className="font-medium">{c.hotel_name}</TableCell>
                    <TableCell><div><span className="text-sm">{c.owner_name}</span><br /><span className="text-xs text-muted-foreground">{c.email}</span></div></TableCell>
                    <TableCell><span className="capitalize text-sm">{c.plan}</span></TableCell>
                    <TableCell><StatusBadge status={c.status} /></TableCell>
                    <TableCell className="text-sm">
                      {isTrialing && trialEndDate ? (
                        <span className={expired ? "text-destructive font-medium" : "text-muted-foreground"}>
                          {expired ? "Expired " : ""}{trialEndDate.toLocaleDateString()}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>{c.property_size || "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(c.created_at)}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8" onClick={e => e.stopPropagation()}><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setSelectedClient(c)}><Eye className="h-4 w-4 mr-2" />{t("common.view")}</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEdit(c)}><Pencil className="h-4 w-4 mr-2" />{t("common.edit")}</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => { setActionClient(c); setExtendOpen(true); }}>
                            <Clock className="h-4 w-4 mr-2" />Extend trial
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setActionClient(c); setPlanOpen(true); }}>
                            <Sparkles className="h-4 w-4 mr-2" />Change plan
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {c.status !== "suspended" ? (
                            <DropdownMenuItem className="text-destructive" onClick={() => handleStatusChange(c, "suspended")}>{t("admin.clients.suspend")}</DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={() => handleStatusChange(c, "active")}>{t("admin.clients.activate")}</DropdownMenuItem>
                          )}
                          <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(c)}>{t("admin.clients.delete", "Delete")}</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      <TablePagination totalItems={filtered.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
      <Dialog open={!!selectedClient && !editOpen} onOpenChange={() => setSelectedClient(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle className="font-display">{selectedClient?.hotel_name}</DialogTitle></DialogHeader>
          {selectedClient && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-xs text-muted-foreground">{t("admin.clients.owner")}</p><p className="text-sm font-medium">{selectedClient.owner_name}</p></div>
                <div><p className="text-xs text-muted-foreground">{t("common.email")}</p><p className="text-sm">{selectedClient.email}</p></div>
                <div><p className="text-xs text-muted-foreground">{t("common.phone")}</p><p className="text-sm">{selectedClient.phone || "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">{t("admin.clients.propertySize")}</p><p className="text-sm">{selectedClient.property_size || 0}</p></div>
                <div><p className="text-xs text-muted-foreground">{t("admin.clients.plan")}</p><p className="text-sm capitalize">{selectedClient.plan}</p></div>
                <div><p className="text-xs text-muted-foreground">{t("common.status")}</p><StatusBadge status={selectedClient.status} /></div>
                <div><p className="text-xs text-muted-foreground">{t("admin.clients.created")}</p><p className="text-sm">{formatDate(selectedClient.created_at)}</p></div>
                <div><p className="text-xs text-muted-foreground">{t("admin.clients.lastActive")}</p><p className="text-sm">{formatDate(selectedClient.last_active)}</p></div>
                <div>
                  <p className="text-xs text-muted-foreground">Trial ends</p>
                  <p className="text-sm">
                    {(() => {
                      const te = (selectedClient as unknown as { trial_ends_at?: string | null }).trial_ends_at;
                      if (!te) return "—";
                      const d = new Date(te);
                      const expired = selectedClient.status === "trialing" && d.getTime() <= Date.now();
                      return (
                        <span className={expired ? "text-destructive font-medium" : ""}>
                          {expired ? "Expired " : ""}{d.toLocaleDateString()}
                        </span>
                      );
                    })()}
                  </p>
                </div>
              </div>
              {selectedClient.notes && (
                <div><p className="text-xs text-muted-foreground mb-1">{t("common.notes")}</p><p className="text-sm bg-muted/50 rounded-lg p-3">{selectedClient.notes}</p></div>
              )}
              <div className="flex gap-2 flex-wrap">
                <Button variant="outline" size="sm" onClick={() => openEdit(selectedClient)}>{t("common.edit")}</Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setActionClient(selectedClient); setExtendOpen(true); }}
                >
                  <Clock className="h-4 w-4 mr-2" />Extend trial
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setActionClient(selectedClient); setPlanOpen(true); }}
                >
                  <Sparkles className="h-4 w-4 mr-2" />Change plan
                </Button>
                {selectedClient.status !== "suspended" ? (
                  <Button variant="outline" size="sm" className="text-destructive" onClick={() => { handleStatusChange(selectedClient, "suspended"); setSelectedClient(null); }}>{t("admin.clients.suspend")}</Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => { handleStatusChange(selectedClient, "active"); setSelectedClient(null); }}>{t("admin.clients.activate")}</Button>
                )}
                <Button variant="outline" size="sm" className="text-destructive" onClick={() => { handleDelete(selectedClient); }}>{t("admin.clients.delete", "Delete")}</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={o => { setEditOpen(o); if (!o) setSelectedClient(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle className="font-display">{t("admin.clients.editClient")}</DialogTitle></DialogHeader>
          {renderForm(editForm, setEditForm, handleEdit, t("admin.clients.saveChanges"))}
        </DialogContent>
      </Dialog>

      <ExtendTrialDialog
        client={actionClient as unknown as { id: string; hotel_name: string; plan: string; trial_ends_at?: string | null } | null}
        open={extendOpen}
        onOpenChange={(v) => { setExtendOpen(v); if (!v) setActionClient(null); }}
        onSuccess={fetchClients}
      />
      <ChangePlanDialog
        client={actionClient as unknown as { id: string; hotel_name: string; plan: string; trial_ends_at?: string | null } | null}
        open={planOpen}
        onOpenChange={(v) => { setPlanOpen(v); if (!v) setActionClient(null); }}
        onSuccess={fetchClients}
      />
    </div>
  );
}

