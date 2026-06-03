import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CommissionStatusBadge } from "@/components/modules/StatusBadge";
import { ErrorState } from "@/components/modules/States";
import { formatPHP, formatDate } from "@/lib/formatPHP";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border py-3 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  );
}

/** Transaction Details (MASTER-SPEC §C). Opens when `commissionId` is set. */
export function CommissionDetailDrawer({
  commissionId,
  onClose,
}: {
  commissionId: string | null;
  onClose: () => void;
}) {
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const open = commissionId !== null;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["commission", commissionId],
    queryFn: () => api.getCommission(commissionId!),
    enabled: open,
  });

  const approve = useMutation({
    mutationFn: () => api.approveCommission(commissionId!),
    onSuccess: () => {
      toast.success("Commission approved");
      queryClient.invalidateQueries({ queryKey: ["commission", commissionId] });
      queryClient.invalidateQueries({ queryKey: ["commissions"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Approval failed"),
  });

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Transaction Details</SheetTitle>
          <SheetDescription>Commission breakdown for this payment</SheetDescription>
        </SheetHeader>

        {isError ? (
          <ErrorState message="Could not load this commission." />
        ) : isLoading || !data ? (
          <div className="space-y-3 pt-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : (
          <div className="flex flex-1 flex-col">
            {/* Headline: commission earned */}
            <div className="rounded-lg bg-primary/5 p-4">
              <p className="text-sm text-muted-foreground">Commission Earned</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-primary">
                {formatPHP(data.amount)}
              </p>
            </div>

            <div className="mt-4">
              <Row label="Status" value={<CommissionStatusBadge status={data.status} />} />
              <Row label="School" value={data.schoolName} />
              <Row label="Parent" value={data.payerName} />
              {isAdmin && <Row label="Agent" value={data.agentName} />}
              <Row label="Subscription" value={formatPHP(data.payment.amount)} />
              <Row label="Reference No." value={data.payment.referenceNo} />
              <Row label="Payment Date" value={formatDate(data.payment.datePaid)} />
              <Row label="Recorded" value={formatDate(data.createdAt)} />
              {data.approvedAt && (
                <Row label="Approved" value={formatDate(data.approvedAt)} />
              )}
            </div>

            {/* How it was computed */}
            <p className="mt-4 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
              Flat agent share of the {formatPHP(data.payment.amount)} Entraguard subscription ={" "}
              <span className="font-medium text-foreground">{formatPHP(data.amount)}</span>
            </p>

            {isAdmin && data.status === "PENDING" && (
              <div className="mt-auto pt-4">
                <Button className="w-full" loading={approve.isPending} onClick={() => approve.mutate()}>
                  Approve Commission
                </Button>
              </div>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
