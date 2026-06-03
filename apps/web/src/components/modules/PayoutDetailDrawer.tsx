import type { Payout } from "@acp/shared";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { PayoutStatusBadge } from "@/components/modules/StatusBadge";
import { formatPHP, formatDate } from "@/lib/formatPHP";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border py-3 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  );
}

/** Payout detail — renders the selected payout (data already loaded in the list). */
export function PayoutDetailDrawer({
  payout,
  onClose,
}: {
  payout: Payout | null;
  onClose: () => void;
}) {
  const open = payout !== null;

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Payout</SheetTitle>
          <SheetDescription>Withdrawal request details</SheetDescription>
        </SheetHeader>

        {payout && (
          <div className="flex flex-1 flex-col">
            <div className="rounded-lg bg-primary/5 p-4">
              <p className="text-sm text-muted-foreground">Amount</p>
              <p className="num mt-1 text-3xl font-semibold text-primary">
                {formatPHP(payout.totalAmount)}
              </p>
            </div>

            <div className="mt-4">
              <Row label="Status" value={<PayoutStatusBadge status={payout.status} />} />
              <Row label="Method" value={payout.method === "GCASH" ? "GCash" : "Bank"} />
              <Row label="Requested" value={formatDate(payout.requestedAt)} />
              {payout.processedAt && <Row label="Processed" value={formatDate(payout.processedAt)} />}
              {payout.rejectionNote && (
                <Row label="Rejection note" value={payout.rejectionNote} />
              )}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
