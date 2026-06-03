import { useState } from "react";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { PaymentStatus, type PaymentView } from "@acp/shared";
import { api, ApiError } from "@/lib/api";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { MobileRow } from "@/components/modules/MobileRow";
import { PaymentStatusBadge } from "@/components/modules/StatusBadge";
import { ConfirmDialog } from "@/components/modules/ConfirmDialog";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/modules/States";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPHP, formatDate } from "@/lib/formatPHP";

const STATUSES: (PaymentStatus | "ALL")[] = ["ALL", PaymentStatus.RECORDED, PaymentStatus.REFUNDED];
const PAGE = 20;

export function PaymentsPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<PaymentStatus | "ALL">("ALL");
  const [q, setQ] = useState("");
  const debouncedQ = useDebouncedValue(q, 300);
  const [refunding, setRefunding] = useState<PaymentView | null>(null);

  const { data, isLoading, isError, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["payments", status, debouncedQ],
      queryFn: ({ pageParam }) =>
        api.listPayments({
          status: status === "ALL" ? undefined : status,
          q: debouncedQ || undefined,
          cursor: pageParam,
          limit: PAGE,
        }),
      initialPageParam: null as string | null,
      getNextPageParam: (last) => last.nextCursor,
    });

  const rows = data?.pages.flatMap((p) => p.items) ?? [];

  const refund = useMutation({
    mutationFn: (id: string) => api.refundPayment(id),
    onSuccess: () => {
      toast.success("Subscription refunded — commission reversed");
      setRefunding(null);
      ["payments", "commissions", "dashboard", "reports", "liability", "audit", "schools"].forEach((k) =>
        queryClient.invalidateQueries({ queryKey: [k] }),
      );
    },
    onError: (e) => { setRefunding(null); toast.error(e instanceof ApiError ? e.message : "Refund failed"); },
  });

  return (
    <>
      <PageHeader
        title="Payments"
        description={data ? `${rows.length}${hasNextPage ? "+" : ""} subscription payments` : "Parent subscription payments"}
      />

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative max-w-xs flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search parent, school or reference…" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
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
            <EmptyState title={status !== "ALL" || debouncedQ ? "No matches" : "No payments yet"} />
          ) : (
            <>
              {/* Mobile */}
              <div className="divide-y divide-border md:hidden">
                {rows.map((p) => (
                  <MobileRow key={p.id}>
                    <Avatar name={p.payerName} className="h-9 w-9 text-[10px]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium">{p.payerName}</span>
                        <PaymentStatusBadge status={p.status} />
                      </div>
                      <p className="num mt-0.5 truncate text-sm text-muted-foreground">
                        {formatPHP(p.amount)} · {p.schoolName}
                      </p>
                      {p.status === "RECORDED" && (
                        <Button size="sm" variant="outline" className="mt-2 h-8" onClick={() => setRefunding(p)}>
                          <Undo2 className="h-4 w-4" /> Refund
                        </Button>
                      )}
                    </div>
                  </MobileRow>
                ))}
              </div>

              {/* Desktop */}
              <Table className="hidden md:table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Parent</TableHead>
                    <TableHead>School</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={p.payerName} className="h-7 w-7 text-[10px]" />
                          <span className="font-medium">{p.payerName}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{p.schoolName}</TableCell>
                      <TableCell className="num text-muted-foreground">{p.referenceNo}</TableCell>
                      <TableCell className="num">{formatPHP(p.amount)}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(p.datePaid)}</TableCell>
                      <TableCell><PaymentStatusBadge status={p.status} /></TableCell>
                      <TableCell className="text-right">
                        {p.status === "RECORDED" && (
                          <Button size="sm" variant="outline" onClick={() => setRefunding(p)}>
                            <Undo2 className="h-4 w-4" /> Refund
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
          {hasNextPage && (
            <div className="px-4 pt-3">
              <Button variant="outline" className="w-full" loading={isFetchingNextPage} onClick={() => fetchNextPage()}>
                Load more
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={refunding !== null}
        onOpenChange={(o) => !o && setRefunding(null)}
        title={`Refund ${refunding?.payerName ?? "this"}'s subscription?`}
        description={`This marks the ${formatPHP(refunding?.amount ?? 0)} payment as refunded and reverses the agent's commission. Not possible if the commission was already paid out.`}
        confirmLabel="Refund subscription"
        loading={refund.isPending}
        onConfirm={() => refunding && refund.mutate(refunding.id)}
      />
    </>
  );
}
