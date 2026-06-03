import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Coins, Clock, CheckCircle2, Wallet, Sparkles } from "lucide-react";
import type { ChartRange } from "@acp/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { StatCard } from "@/components/modules/StatCard";
import { EarningsChart } from "@/components/modules/EarningsChart";
import { CommissionStatusBadge } from "@/components/modules/StatusBadge";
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

const RANGES: ChartRange[] = ["daily", "weekly", "monthly"];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function DashboardPage() {
  const { isAdmin } = useAuth();
  const [range, setRange] = useState<ChartRange>("weekly");
  const { data, isLoading, isError } = useQuery({
    queryKey: ["dashboard", range],
    queryFn: () => api.getDashboardSummary(range),
  });
  // Agent's name for a personalized greeting (admins keep the plain label).
  const { data: me } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => api.getMyProfile(),
    enabled: !isAdmin,
  });

  const firstName = me?.name?.split(" ")[0];
  const noActivity =
    !isAdmin &&
    !isLoading &&
    !!data &&
    data.totalEarnings === 0 &&
    data.pendingCommissions === 0 &&
    data.recentTransactions.length === 0;

  return (
    <>
      <PageHeader
        title={isAdmin ? "Dashboard" : `${greeting()}${firstName ? `, ${firstName}` : ""}`}
        description={isAdmin ? "Organization-wide commissions across all agents" : "Here's how your earnings are doing"}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[
          { label: "Total Earnings", value: data?.totalEarnings ?? 0, icon: Coins, accent: "violet" as const },
          { label: "Pending Commissions", value: data?.pendingCommissions ?? 0, icon: Clock, accent: "amber" as const },
          { label: "Paid Commissions", value: data?.paidCommissions ?? 0, icon: CheckCircle2, accent: "emerald" as const },
          { label: "Available for Withdrawal", value: data?.availableForWithdrawal ?? 0, icon: Wallet, accent: "blue" as const },
        ].map((c, i) => (
          <div key={c.label} className="animate-fade-up" style={{ animationDelay: `${i * 70}ms` }}>
            <StatCard label={c.label} value={formatPHP(c.value)} icon={c.icon} accent={c.accent} loading={isLoading} />
          </div>
        ))}
      </div>

      {noActivity ? (
        <Card className="mt-6">
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <div className="rounded-full bg-violet-500/15 p-3 text-violet-600 dark:text-violet-400">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-medium">No earnings yet</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                Once parents subscribe to Entraguard at your assigned schools, your ₱39 commissions
                will show up here.
                {me?.kycStatus !== "VERIFIED" && " Finish verifying your account so you can withdraw."}
              </p>
            </div>
            {me?.kycStatus !== "VERIFIED" && (
              <Button asChild className="mt-1">
                <Link to="/profile">Complete your profile</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
      <>
      <Card className="mt-6">
        <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Earnings</CardTitle>
          <div className="flex w-full gap-1 rounded-md bg-muted p-1 sm:w-auto">
            {RANGES.map((r) => (
              <Button
                key={r}
                size="sm"
                variant={range === r ? "default" : "ghost"}
                className="h-8 flex-1 px-3 capitalize sm:h-7 sm:flex-none"
                onClick={() => setRange(r)}
              >
                {r}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {isError ? (
            <ErrorState />
          ) : isLoading ? (
            <div className="h-[280px] animate-pulse rounded-md bg-muted" />
          ) : (
            <EarningsChart data={data!.chart} />
          )}
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent className="px-0">
          {isError ? (
            <ErrorState />
          ) : isLoading ? (
            <TableSkeleton />
          ) : data!.recentTransactions.length === 0 ? (
            <EmptyState title="No transactions yet" />
          ) : (
            <>
            {/* Mobile: card list (parent-first) */}
            <div className="divide-y divide-border md:hidden">
              {data!.recentTransactions.map((t) => (
                <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar name={t.payerName} className="h-9 w-9 text-[10px]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{t.payerName}</span>
                      <CommissionStatusBadge status={t.status} />
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-muted-foreground">{t.schoolName} · {formatDate(t.createdAt)}</span>
                      <span className="num shrink-0 text-sm text-muted-foreground">{formatPHP(t.amount)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop: table */}
            <Table className="hidden md:table">
              <TableHeader>
                <TableRow>
                  <TableHead>School</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Commission</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data!.recentTransactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.schoolName}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(t.createdAt)}</TableCell>
                    <TableCell className="num">{formatPHP(t.amount)}</TableCell>
                    <TableCell><CommissionStatusBadge status={t.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </>
          )}
        </CardContent>
      </Card>
      </>
      )}
    </>
  );
}
