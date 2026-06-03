import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { CommissionStatus, KycStatus, PaymentStatus, PayoutStatus } from "@acp/shared";

/** "PENDING" -> "Pending" (display only; the status value is unchanged). */
const label = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

const COMMISSION_VARIANT: Record<CommissionStatus, BadgeProps["variant"]> = {
  PENDING: "warning",
  APPROVED: "info", // blue
  PAID: "success",
  REVERSED: "destructive",
};

const PAYOUT_VARIANT: Record<PayoutStatus, BadgeProps["variant"]> = {
  REQUESTED: "warning",
  PROCESSING: "info", // blue
  COMPLETED: "success",
  REJECTED: "destructive",
};

export function CommissionStatusBadge({ status }: { status: CommissionStatus }) {
  return (
    <Badge variant={COMMISSION_VARIANT[status]}>{label(status)}</Badge>
  );
}

export function PayoutStatusBadge({ status }: { status: PayoutStatus }) {
  return (
    <Badge variant={PAYOUT_VARIANT[status]}>{label(status)}</Badge>
  );
}

const KYC_VARIANT: Record<KycStatus, BadgeProps["variant"]> = {
  PENDING: "warning",
  VERIFIED: "success",
  REJECTED: "destructive",
};

export function KycStatusBadge({ status }: { status: KycStatus }) {
  return (
    <Badge variant={KYC_VARIANT[status]}>{label(status)}</Badge>
  );
}

const PAYMENT_VARIANT: Record<PaymentStatus, BadgeProps["variant"]> = {
  RECORDED: "success",
  REFUNDED: "destructive",
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Badge variant={PAYMENT_VARIANT[status]}>{label(status)}</Badge>;
}
