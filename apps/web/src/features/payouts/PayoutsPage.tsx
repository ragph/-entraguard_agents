import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Wallet } from "lucide-react";
import { toast } from "sonner";
import { PayoutMethod, type Payout } from "@acp/shared";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { MobileRow } from "@/components/modules/MobileRow";
import { PayoutStatusBadge } from "@/components/modules/StatusBadge";
import { PayoutDetailDrawer } from "@/components/modules/PayoutDetailDrawer";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/modules/States";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPHP, formatDate } from "@/lib/formatPHP";

export function PayoutsPage() {
  const { isAdmin } = useAuth();
  return (
    <>
      <PageHeader title="Payouts" description={isAdmin ? "Review and process payout requests" : "Withdraw your approved commissions"} />
      {!isAdmin && <AgentPayoutPanel />}
      <PayoutHistory isAdmin={isAdmin} />
    </>
  );
}

function AgentPayoutPanel() {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PayoutMethod>(PayoutMethod.GCASH);
  const [error, setError] = useState<string | null>(null);

  const { data: balance, isLoading } = useQuery({
    queryKey: ["balance"],
    queryFn: () => api.getAvailableBalance(),
  });

  const request = useMutation({
    mutationFn: () => api.requestPayout({ amount: Number(amount), method }),
    onSuccess: () => {
      setAmount("");
      setError(null);
      toast.success("Payout requested");
      queryClient.invalidateQueries({ queryKey: ["payouts"] });
      queryClient.invalidateQueries({ queryKey: ["balance"] });
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : "Request failed";
      setError(msg);
      toast.error(msg);
    },
  });

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-1">
        <CardContent className="flex flex-col gap-1 p-6">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Wallet className="h-4 w-4" />
            <span className="text-sm">Available Balance</span>
          </div>
          <p className="num text-3xl font-semibold tracking-tight">
            {isLoading ? "—" : formatPHP(balance ?? 0)}
          </p>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader><CardTitle>Request Withdrawal</CardTitle></CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-4 sm:flex-row sm:items-end"
            onSubmit={(e) => { e.preventDefault(); request.mutate(); }}
          >
            <div className="flex-1 space-y-2">
              <Label htmlFor="amount">Amount (₱)</Label>
              <Input
                id="amount"
                type="number"
                min="1"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="method">Method</Label>
              <Select
                id="method"
                className="sm:w-40"
                value={method}
                onChange={(e) => setMethod(e.target.value as PayoutMethod)}
              >
                <option value={PayoutMethod.GCASH}>GCash</option>
                <option value={PayoutMethod.BANK}>Bank</option>
              </Select>
            </div>
            <Button type="submit" className="w-full sm:w-auto" loading={request.isPending}>
              Request
            </Button>
          </form>
          {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>
    </div>
  );
}

const STATUS_ORDER: Record<string, number> = { REQUESTED: 0, PROCESSING: 1, COMPLETED: 2, REJECTED: 3 };

function PayoutHistory({ isAdmin }: { isAdmin: boolean }) {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["payouts"],
    queryFn: () => api.listPayouts(),
  });
  const { data: liability } = useQuery({
    queryKey: ["liability"],
    queryFn: () => api.getOutstandingLiability(),
    enabled: isAdmin,
  });

  // Admins: actionable requests first; agents keep recency order.
  const rows = isAdmin
    ? (data ?? []).slice().sort(
        (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || b.requestedAt.localeCompare(a.requestedAt),
      )
    : (data ?? []);
  const pendingCount = (data ?? []).filter((p) => p.status === "REQUESTED" || p.status === "PROCESSING").length;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["payouts"] });
    queryClient.invalidateQueries({ queryKey: ["commissions"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["liability"] });
    queryClient.invalidateQueries({ queryKey: ["reports"] });
  };

  const onErr = (e: unknown) => toast.error(e instanceof ApiError ? e.message : "Action failed");
  const process = useMutation({
    mutationFn: (id: string) => api.processPayout(id),
    onSuccess: () => { toast.success("Payout moved to processing"); invalidate(); },
    onError: onErr,
  });
  const complete = useMutation({
    mutationFn: (id: string) => api.completePayout(id),
    onSuccess: () => { toast.success("Payout completed — commissions marked paid"); invalidate(); },
    onError: onErr,
  });
  const reject = useMutation({
    mutationFn: (id: string) => api.rejectPayout(id, { note: "Rejected by admin" }),
    onSuccess: () => { toast.success("Payout rejected"); invalidate(); },
    onError: onErr,
  });

  const [viewing, setViewing] = useState<Payout | null>(null);

  const renderActions = (p: Payout) => {
    if (!isAdmin) return null;
    if (p.status === "REQUESTED")
      return <Button size="sm" loading={process.isPending && process.variables === p.id} onClick={(e) => { e.stopPropagation(); process.mutate(p.id); }}>Process</Button>;
    if (p.status === "PROCESSING")
      return (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); reject.mutate(p.id); }}>Reject</Button>
          <Button size="sm" loading={complete.isPending && complete.variables === p.id} onClick={(e) => { e.stopPropagation(); complete.mutate(p.id); }}>Complete</Button>
        </div>
      );
    return null;
  };

  return (
    <>
      {isAdmin && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4">
          <Card>
            <CardContent className="p-4 sm:p-5">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground sm:text-xs">Owed to agents</p>
              <p className="num mt-1.5 text-xl font-semibold sm:text-2xl">{liability != null ? formatPHP(liability) : "—"}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">approved, awaiting payout</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 sm:p-5">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground sm:text-xs">Pending requests</p>
              <p className="num mt-1.5 text-xl font-semibold sm:text-2xl">{pendingCount}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">need processing</p>
            </CardContent>
          </Card>
        </div>
      )}
    <Card className="mt-4">
      <CardHeader><CardTitle>{isAdmin ? "Payout Requests" : "Payout History"}</CardTitle></CardHeader>
      <CardContent className="px-0">
        {isError ? (
          <ErrorState />
        ) : isLoading ? (
          <TableSkeleton />
        ) : rows.length === 0 ? (
          <EmptyState title="No payouts yet" description="Requested payouts will appear here." />
        ) : (
          <>
          {/* Mobile: card list */}
          <div className="divide-y divide-border md:hidden">
            {rows.map((p) => (
              <MobileRow key={p.id} onClick={() => setViewing(p)}>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="num font-medium">{formatPHP(p.totalAmount)}</span>
                    <PayoutStatusBadge status={p.status} />
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {p.method === "GCASH" ? "GCash" : "Bank"} · {formatDate(p.requestedAt)}
                  </p>
                  {isAdmin && renderActions(p) && <div className="mt-2">{renderActions(p)}</div>}
                </div>
              </MobileRow>
            ))}
          </div>

          {/* Desktop: table */}
          <Table className="hidden md:table">
            <TableHeader>
              <TableRow>
                <TableHead>Requested</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Status</TableHead>
                {isAdmin && <TableHead className="text-right">Action</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => (
                <TableRow key={p.id} className="cursor-pointer" onClick={() => setViewing(p)}>
                  <TableCell className="text-muted-foreground">{formatDate(p.requestedAt)}</TableCell>
                  <TableCell className="num font-medium">{formatPHP(p.totalAmount)}</TableCell>
                  <TableCell>{p.method === "GCASH" ? "GCash" : "Bank"}</TableCell>
                  <TableCell><PayoutStatusBadge status={p.status} /></TableCell>
                  {isAdmin && <TableCell className="text-right">{renderActions(p)}</TableCell>}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </>
        )}
      </CardContent>
      <PayoutDetailDrawer payout={viewing} onClose={() => setViewing(null)} />
    </Card>
    </>
  );
}
