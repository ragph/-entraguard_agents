import { useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Download, Plus } from "lucide-react";
import { toast } from "sonner";
import { AGENT_SHARE, SUBSCRIPTION_PRICE, type CommissionStatus } from "@acp/shared";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Select } from "@/components/ui/select";
import { MobileRow } from "@/components/modules/MobileRow";
import { CommissionStatusBadge } from "@/components/modules/StatusBadge";
import { CommissionDetailDrawer } from "@/components/modules/CommissionDetailDrawer";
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
import { formatPHP, formatDate } from "@/lib/formatPHP";

const STATUSES: (CommissionStatus | "ALL")[] = ["ALL", "PENDING", "APPROVED", "PAID"];

export function CommissionsPage() {
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<CommissionStatus | "ALL">("ALL");
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [recordOpen, setRecordOpen] = useState(false);
  const debouncedQ = useDebouncedValue(q, 300);

  const { data, isLoading, isError, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["commissions", status, debouncedQ],
      queryFn: ({ pageParam }) =>
        api.listCommissions({
          status: status === "ALL" ? undefined : status,
          q: debouncedQ || undefined,
          cursor: pageParam,
          limit: 20,
        }),
      initialPageParam: null as string | null,
      getNextPageParam: (last) => last.nextCursor,
    });

  const rows = data?.pages.flatMap((p) => p.items) ?? [];

  // Group loaded rows by school for the mobile section list (first-seen order).
  const mobileGroups = (() => {
    const order: { school: string; agentName: string; items: typeof rows }[] = [];
    const map = new Map<string, (typeof order)[number]>();
    for (const c of rows) {
      let g = map.get(c.schoolName);
      if (!g) {
        g = { school: c.schoolName, agentName: c.agentName, items: [] };
        map.set(c.schoolName, g);
        order.push(g);
      }
      g.items.push(c);
    }
    return order;
  })();

  const exportCsv = () => {
    const header = ["School", "Parent", "Agent", "Subscription", "Commission", "Status", "Date"];
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = rows.map((c) =>
      [c.schoolName, c.payerName, c.agentName, c.payment.amount, c.amount, c.status, c.createdAt.slice(0, 10)]
        .map(esc)
        .join(","),
    );
    const csv = [header.map(esc).join(","), ...lines].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `commissions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rows.length} commission${rows.length === 1 ? "" : "s"}`);
  };

  const approve = useMutation({
    mutationFn: (id: string) => api.approveCommission(id),
    onSuccess: () => {
      toast.success("Commission approved");
      queryClient.invalidateQueries({ queryKey: ["commissions"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Approval failed"),
  });

  return (
    <>
      <PageHeader
        title="Commissions"
        description={
          data
            ? `${rows.length}${hasNextPage ? "+" : ""} commission${rows.length === 1 ? "" : "s"}`
            : "Track commissions per customer payment"
        }
        actions={
          <>
            <Button variant="outline" size="sm" className="flex-1 sm:flex-none" onClick={exportCsv} disabled={rows.length === 0}>
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            {isAdmin && (
              <Button size="sm" className="flex-1 sm:flex-none" onClick={() => setRecordOpen(true)}>
                <Plus className="h-4 w-4" /> Record Subscription
              </Button>
            )}
          </>
        }
      />

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative max-w-xs flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by school or parent…"
                className="pl-9"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <div className="flex w-full gap-1 rounded-md bg-muted p-1 sm:w-auto">
              {STATUSES.map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={status === s ? "default" : "ghost"}
                  className="h-8 flex-1 px-3 sm:h-7 sm:flex-none"
                  onClick={() => setStatus(s)}
                >
                  {s === "ALL" ? "All" : s.charAt(0) + s.slice(1).toLowerCase()}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="px-0">
          {isError ? (
            <ErrorState />
          ) : isLoading ? (
            <TableSkeleton rows={6} />
          ) : rows.length === 0 ? (
            status !== "ALL" || debouncedQ ? (
              <EmptyState title="No matches" description="Try a different status or search term." />
            ) : (
              <EmptyState
                title="No commissions yet"
                description={
                  isAdmin
                    ? "Record a subscription to create the first commission."
                    : "When parents subscribe at your schools, your commissions show up here."
                }
              />
            )
          ) : (
            <>
            {/* Mobile: grouped-by-school card list */}
            <div className="md:hidden">
              {mobileGroups.map((g) => (
                <div key={g.school}>
                  <div className="flex items-center gap-2 border-y border-border bg-muted/50 px-4 py-2">
                    <Avatar name={g.school} square className="h-5 w-5 text-[8px]" />
                    <span className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {g.school}{isAdmin ? ` · ${g.agentName}` : ""}
                    </span>
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground">{g.items.length}</span>
                  </div>
                  <div className="divide-y divide-border">
                    {g.items.map((c) => (
                      <MobileRow key={c.id} onClick={() => setSelectedId(c.id)}>
                        <Avatar name={c.payerName} className="h-9 w-9 text-[10px]" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-medium">{c.payerName}</span>
                            <CommissionStatusBadge status={c.status} />
                          </div>
                          <span className="num mt-0.5 block text-sm text-muted-foreground">{formatPHP(c.amount)}</span>
                          {isAdmin && c.status === "PENDING" && (
                            <Button
                              size="sm"
                              className="mt-2 h-8"
                              loading={approve.isPending && approve.variables === c.id}
                              onClick={(e) => { e.stopPropagation(); approve.mutate(c.id); }}
                            >
                              Approve
                            </Button>
                          )}
                        </div>
                      </MobileRow>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop: table */}
            <Table className="hidden md:table">
              <TableHeader>
                <TableRow>
                  <TableHead>School</TableHead>
                  <TableHead>Parent</TableHead>
                  {isAdmin && <TableHead>Agent</TableHead>}
                  <TableHead>Subscription</TableHead>
                  <TableHead>Commission</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  {isAdmin && <TableHead className="text-right">Action</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((c) => (
                  <TableRow
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar name={c.schoolName} square className="h-7 w-7 text-[10px]" />
                        <span className="font-medium">{c.schoolName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{c.payerName}</TableCell>
                    {isAdmin && <TableCell className="text-muted-foreground">{c.agentName}</TableCell>}
                    <TableCell className="num">{formatPHP(c.payment.amount)}</TableCell>
                    <TableCell className="num font-medium">{formatPHP(c.amount)}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(c.createdAt)}</TableCell>
                    <TableCell><CommissionStatusBadge status={c.status} /></TableCell>
                    {isAdmin && (
                      <TableCell className="text-right">
                        {c.status === "PENDING" && (
                          <Button
                            size="sm"
                            loading={approve.isPending && approve.variables === c.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              approve.mutate(c.id);
                            }}
                          >
                            Approve
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </>
          )}
          {hasNextPage && (
            <div className="px-4 pt-3">
              <Button
                variant="outline"
                className="w-full"
                loading={isFetchingNextPage}
                onClick={() => fetchNextPage()}
              >
                Load more
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <CommissionDetailDrawer
        commissionId={selectedId}
        onClose={() => setSelectedId(null)}
      />

      {isAdmin && <RecordSubscriptionDialog open={recordOpen} onOpenChange={setRecordOpen} />}
    </>
  );
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function RecordSubscriptionDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const { data: schools } = useQuery({ queryKey: ["schools"], queryFn: () => api.listSchools() });
  const { data: settings } = useQuery({ queryKey: ["settings"], queryFn: () => api.getSettings() });
  const price = settings?.subscriptionPrice ?? SUBSCRIPTION_PRICE;
  const share = settings?.agentShare ?? AGENT_SHARE;

  const [schoolId, setSchoolId] = useState("");
  const [payerName, setPayerName] = useState("");
  const [referenceNo, setReferenceNo] = useState("");
  const [datePaid, setDatePaid] = useState(todayISO());
  const [error, setError] = useState<string | null>(null);

  const record = useMutation({
    mutationFn: () =>
      api.recordSubscription({
        schoolId: schoolId || schools![0].id,
        payerName,
        referenceNo: referenceNo || `EG-${Date.now()}`,
        datePaid: new Date(datePaid).toISOString(),
      }),
    onSuccess: (c) => {
      setPayerName(""); setReferenceNo(""); setError(null);
      toast.success(`Subscription recorded — ${formatPHP(c.amount)} commission pending for ${c.agentName}`);
      queryClient.invalidateQueries({ queryKey: ["commissions"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      onOpenChange(false);
    },
    onError: (e) => {
      const msg = e instanceof ApiError ? e.message : "Could not record subscription";
      setError(msg);
      toast.error(msg);
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={(e) => { e.preventDefault(); record.mutate(); }}>
          <DialogHeader>
            <DialogTitle>Record Subscription</DialogTitle>
            <DialogDescription>
              Records a parent's {formatPHP(price)} Entraguard subscription and creates a
              flat {formatPHP(share)} pending commission for the school's agent.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="school">School</Label>
              <Select id="school" value={schoolId} onChange={(e) => setSchoolId(e.target.value)}>
                {schools?.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} · {s.agentName}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="payer">Parent name</Label>
              <Input id="payer" value={payerName} onChange={(e) => setPayerName(e.target.value)} placeholder="e.g. Maria Lopez" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="date">Date paid</Label>
                <Input id="date" type="date" value={datePaid} onChange={(e) => setDatePaid(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ref">Reference no.</Label>
                <Input id="ref" value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} placeholder="auto if blank" />
              </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" loading={record.isPending} disabled={!schools?.length}>Record Subscription</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
