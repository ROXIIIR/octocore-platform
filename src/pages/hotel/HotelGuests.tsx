import { useState, useEffect, useCallback } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Search, Users, Pencil, Trash2 } from "lucide-react";
import { TablePagination, paginateArray } from "@/components/shared/TablePagination";
import { useIsMobile } from "@/hooks/use-mobile";
import { useHotelClient } from "@/hooks/useHotelClient";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Guest {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  nationality: string | null;
  id_document: string | null;
  notes: string | null;
  total_stays: number;
}

const emptyForm = { first_name: "", last_name: "", email: "", phone: "", nationality: "", id_document: "", notes: "" };

export default function HotelGuests() {
  const { clientId, loading: clientLoading } = useHotelClient();
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selected, setSelected] = useState<Guest | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const isMobile = useIsMobile();

  const fetchGuests = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    const { data } = await supabase.from("guests").select("id, first_name, last_name, email, phone, nationality, id_document, notes, total_stays").eq("client_id", clientId).order("last_name");
    setGuests((data || []) as Guest[]);
    setLoading(false);
  }, [clientId]);

  useEffect(() => { fetchGuests(); }, [fetchGuests]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) return;
    setSaving(true);
    const { error } = await supabase.from("guests").insert({
      client_id: clientId,
      first_name: form.first_name,
      last_name: form.last_name,
      email: form.email || null,
      phone: form.phone || null,
      nationality: form.nationality || null,
      id_document: form.id_document || null,
      notes: form.notes || null,
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Guest added");
    setAddOpen(false);
    setForm(emptyForm);
    fetchGuests();
  };

  const openEdit = (g: Guest) => {
    setForm({ first_name: g.first_name, last_name: g.last_name, email: g.email || "", phone: g.phone || "", nationality: g.nationality || "", id_document: g.id_document || "", notes: g.notes || "" });
    setSelected(g);
    setEditOpen(true);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    const { error } = await supabase.from("guests").update({
      first_name: form.first_name,
      last_name: form.last_name,
      email: form.email || null,
      phone: form.phone || null,
      nationality: form.nationality || null,
      id_document: form.id_document || null,
      notes: form.notes || null,
    }).eq("id", selected.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Guest updated");
    setEditOpen(false);
    setSelected(null);
    fetchGuests();
  };

  const handleDelete = async (g: Guest) => {
    if (!confirm(`Delete guest "${g.first_name} ${g.last_name}"?`)) return;
    const { error } = await supabase.from("guests").delete().eq("id", g.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Guest deleted");
    setSelected(null);
    fetchGuests();
  };

  const filtered = guests.filter(g => {
    const fullName = `${g.first_name} ${g.last_name}`.toLowerCase();
    const q = search.toLowerCase();
    return fullName.includes(q) || (g.email || "").toLowerCase().includes(q);
  });

  useEffect(() => { setCurrentPage(1); }, [search]);

  const paginatedItems = paginateArray(filtered, currentPage, pageSize);

  if (clientLoading || loading) {
    return <div className="flex items-center justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  const guestForm = (onSubmit: (e: React.FormEvent) => void, submitLabel: string) => (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-2"><Label>First Name</Label><Input placeholder="James" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} required className="min-h-[44px]" /></div>
        <div className="space-y-2"><Label>Last Name</Label><Input placeholder="Mitchell" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} required className="min-h-[44px]" /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-2"><Label>Email</Label><Input type="email" placeholder="james@email.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="min-h-[44px]" /></div>
        <div className="space-y-2"><Label>Phone</Label><Input placeholder="+1 555 123 4567" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="min-h-[44px]" /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-2"><Label>Nationality</Label><Input placeholder="United States" value={form.nationality} onChange={e => setForm(f => ({ ...f, nationality: e.target.value }))} className="min-h-[44px]" /></div>
        <div className="space-y-2"><Label>ID Document</Label><Input placeholder="Passport / ID number" value={form.id_document} onChange={e => setForm(f => ({ ...f, id_document: e.target.value }))} className="min-h-[44px]" /></div>
      </div>
      <div className="space-y-2"><Label>Notes</Label><Textarea placeholder="Any notes about this guest..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>
      <Button type="submit" className="w-full min-h-[44px] bg-gradient-cta hover:opacity-90" disabled={saving}>{saving ? "Saving..." : submitLabel}</Button>
    </form>
  );

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader title="Guests" description="Guest profiles and stay history">
        <Dialog open={addOpen} onOpenChange={o => { setAddOpen(o); if (!o) setForm(emptyForm); }}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-orange hover:opacity-90 text-accent-foreground w-full sm:w-auto min-h-[44px]"><Plus className="h-4 w-4 mr-2" />Add Guest</Button>
          </DialogTrigger>
          <DialogContent className="mx-4 sm:mx-auto">
            <DialogHeader><DialogTitle className="font-display">Add Guest</DialogTitle></DialogHeader>
            {guestForm(handleAdd, "Add Guest")}
          </DialogContent>
        </Dialog>
      </PageHeader>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search guests..." className="pl-9 min-h-[44px]" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Users className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="text-lg font-medium">{guests.length === 0 ? "No guests yet" : "No guests match your search"}</p>
          <p className="text-sm mt-1">{guests.length === 0 ? "Add your first guest to get started." : "Try a different search term."}</p>
        </div>
      ) : isMobile ? (
        <div className="space-y-3">
          {paginatedItems.map(g => (
            <div key={g.id} className="rounded-xl border bg-card p-4 shadow-premium">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="font-medium text-sm">{g.first_name} {g.last_name}</p>
                  <p className="text-xs text-muted-foreground">{g.email || "No email"}</p>
                </div>
                <span className="text-xs text-muted-foreground">{g.total_stays} stays</span>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{g.nationality || "—"}</span>
                <span>{g.phone || "—"}</span>
              </div>
              <div className="flex gap-2 mt-3 pt-2 border-t">
                <Button variant="outline" size="sm" className="flex-1 min-h-[36px]" onClick={() => openEdit(g)}><Pencil className="h-3.5 w-3.5 mr-1.5" />Edit</Button>
                <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:text-destructive" onClick={() => handleDelete(g)}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border bg-card shadow-premium overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Nationality</TableHead>
                <TableHead>ID Document</TableHead>
                <TableHead>Stays</TableHead>
                <TableHead className="w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedItems.map(g => (
                <TableRow key={g.id}>
                  <TableCell className="font-medium">{g.first_name} {g.last_name}</TableCell>
                  <TableCell className="text-sm">{g.email || "—"}</TableCell>
                  <TableCell className="text-sm">{g.phone || "—"}</TableCell>
                  <TableCell className="text-sm">{g.nationality || "—"}</TableCell>
                  <TableCell className="text-sm">{g.id_document || "—"}</TableCell>
                  <TableCell>{g.total_stays}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(g)}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(g)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <TablePagination totalItems={filtered.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />

      <Dialog open={editOpen} onOpenChange={o => { setEditOpen(o); if (!o) setSelected(null); }}>
        <DialogContent className="max-w-lg mx-4 sm:mx-auto">
          <DialogHeader><DialogTitle className="font-display">Edit Guest</DialogTitle></DialogHeader>
          {guestForm(handleEdit, "Save Changes")}
        </DialogContent>
      </Dialog>
    </div>
  );
}
