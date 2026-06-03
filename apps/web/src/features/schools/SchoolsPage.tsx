import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { SchoolView } from "@acp/shared";
import { api, ApiError } from "@/lib/api";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar } from "@/components/ui/avatar";
import { Select } from "@/components/ui/select";
import { MobileRow } from "@/components/modules/MobileRow";
import { ConfirmDialog } from "@/components/modules/ConfirmDialog";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/modules/States";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/formatPHP";

export function SchoolsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<SchoolView | null>(null);
  const [deleting, setDeleting] = useState<SchoolView | null>(null);

  const { data: schools, isLoading, isError } = useQuery({
    queryKey: ["schools"],
    queryFn: () => api.listSchools(),
  });
  const { data: agents } = useQuery({ queryKey: ["agents"], queryFn: () => api.listAgents() });

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteSchool(id),
    onSuccess: () => {
      toast.success("School deleted");
      setDeleting(null);
      queryClient.invalidateQueries({ queryKey: ["schools"] });
    },
    onError: (e) => { setDeleting(null); toast.error(e instanceof ApiError ? e.message : "Delete failed"); },
  });

  return (
    <>
      <PageHeader
        title="Schools"
        description={
          schools ? `${schools.length} school${schools.length === 1 ? "" : "s"}` : "Schools where agents have deployed Entraguard"
        }
        actions={
          <Button className="w-full sm:w-auto" onClick={() => setCreateOpen(true)} disabled={!agents?.length}>
            <Plus className="h-4 w-4" /> Add School
          </Button>
        }
      />

      <Card>
        <CardContent className="px-0">
          {isError ? (
            <ErrorState />
          ) : isLoading ? (
            <TableSkeleton />
          ) : schools!.length === 0 ? (
            <EmptyState title="No schools yet" description="Add the first school an agent has signed up." />
          ) : (
            <>
            {/* Mobile: card list */}
            <div className="divide-y divide-border md:hidden">
              {schools!.map((s) => (
                <MobileRow key={s.id} onClick={() => navigate(`/schools/${s.id}`)}>
                  <Avatar name={s.name} square className="h-9 w-9" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{s.name}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {s.agentName} · {formatDate(s.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button size="icon" variant="ghost" aria-label="Rename school" onClick={(e) => { e.stopPropagation(); setEditing(s); }}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" aria-label="Delete school" onClick={(e) => { e.stopPropagation(); setDeleting(s); }}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </MobileRow>
              ))}
            </div>

            {/* Desktop: table */}
            <Table className="hidden md:table">
              <TableHeader>
                <TableRow>
                  <TableHead>School</TableHead>
                  <TableHead>Added</TableHead>
                  <TableHead>Held by Agent</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schools!.map((s) => (
                  <TableRow key={s.id} className="cursor-pointer" onClick={() => navigate(`/schools/${s.id}`)}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar name={s.name} square className="h-8 w-8" />
                        <span className="font-medium">{s.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(s.createdAt)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar name={s.agentName} className="h-6 w-6 text-[10px]" />
                        <span>{s.agentName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="icon" variant="ghost" aria-label="Rename school" onClick={(e) => { e.stopPropagation(); setEditing(s); }}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" aria-label="Delete school" onClick={(e) => { e.stopPropagation(); setDeleting(s); }}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </>
          )}
        </CardContent>
      </Card>

      <CreateSchoolDialog open={createOpen} onOpenChange={setCreateOpen} />
      <RenameSchoolDialog school={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "school"}?`}
        description="Only possible if the school has no recorded subscription payments."
        confirmLabel="Delete school"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
      />
    </>
  );
}

function CreateSchoolDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const { data: agents } = useQuery({ queryKey: ["agents"], queryFn: () => api.listAgents() });
  const [name, setName] = useState("");
  const [agentId, setAgentId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: () => api.createSchool({ name, agentId: agentId || agents![0].id }),
    onSuccess: (s) => {
      setName(""); setAgentId(""); setError(null);
      toast.success(`${s.name} added`);
      queryClient.invalidateQueries({ queryKey: ["schools"] });
      onOpenChange(false);
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : "Could not add school";
      setError(msg);
      toast.error(msg);
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
          <DialogHeader>
            <DialogTitle>Add School</DialogTitle>
            <DialogDescription>Register a school and assign the agent who holds it.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="sname">School name</Label>
              <Input id="sname" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sagent">Held by agent</Label>
              <Select id="sagent" value={agentId} onChange={(e) => setAgentId(e.target.value)}>
                {agents?.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </Select>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" loading={create.isPending}>Add School</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RenameSchoolDialog({
  school,
  onClose,
}: {
  school: SchoolView | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const open = school !== null;

  useEffect(() => {
    if (school) setName(school.name);
  }, [school]);

  const rename = useMutation({
    mutationFn: () => api.updateSchool(school!.id, { name }),
    onSuccess: () => {
      toast.success("School renamed");
      queryClient.invalidateQueries({ queryKey: ["schools"] });
      onClose();
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Rename failed"),
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <form onSubmit={(e) => { e.preventDefault(); rename.mutate(); }}>
          <DialogHeader>
            <DialogTitle>Rename school</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="srename">Name</Label>
            <Input id="srename" className="mt-2" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={rename.isPending}>Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
