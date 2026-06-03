import { useQuery } from "@tanstack/react-query";
import { TrendingUp, Building2, Users, CircleDollarSign, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/modules/States";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatPHP, formatPHPShort } from "@/lib/formatPHP";

const ACCENTS: Record<string, string> = {
  violet: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  blue: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  emerald: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  amber: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  rose: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
};

function Metric({
  label,
  value,
  icon: Icon,
  accent,
  hint,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: keyof typeof ACCENTS;
  hint?: string;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-2.5 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[10px] font-medium uppercase leading-tight tracking-wide text-muted-foreground sm:text-xs">{label}</p>
          <div className={cn("shrink-0 rounded-lg p-1.5", ACCENTS[accent])}><Icon className="h-4 w-4" /></div>
        </div>
        <p className="num truncate text-xl font-semibold sm:text-2xl">{value}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

export function ReportsPage() {
  const { data, isLoading, isError } = useQuery({ queryKey: ["reports"], queryFn: () => api.getReports() });

  if (isError) return <ErrorState />;

  return (
    <>
      <PageHeader title="Reports" description="Revenue, commissions and program performance" />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
        {isLoading || !data ? (
          Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)
        ) : (
          <>
            <Metric label="Revenue" value={formatPHP(data.revenue)} icon={TrendingUp} accent="violet" hint={`${data.subscriptions} subscriptions`} />
            <Metric label="Company Share" value={formatPHP(data.companyShare)} icon={Building2} accent="blue" />
            <Metric label="Agent Commissions" value={formatPHP(data.totalCommissions)} icon={Users} accent="amber" />
            <Metric label="Paid Out" value={formatPHP(data.paidCommissions)} icon={CheckCircle2} accent="emerald" />
            <Metric label="Outstanding Liability" value={formatPHP(data.outstandingLiability)} icon={CircleDollarSign} accent="rose" hint="approved, not yet paid" />
          </>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Agent leaderboard */}
        <Card>
          <CardHeader><CardTitle>Agent Leaderboard</CardTitle></CardHeader>
          <CardContent className="px-0">
            {isLoading || !data ? (
              <div className="space-y-2 px-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-11 w-full" />)}</div>
            ) : data.agents.length === 0 ? (
              <EmptyState title="No agents yet" />
            ) : (
              <>
              {/* Mobile */}
              <div className="divide-y divide-border md:hidden">
                {data.agents.map((a, i) => (
                  <div key={a.agentId} className="flex items-center gap-3 px-4 py-3">
                    <span className="num w-4 shrink-0 text-sm text-muted-foreground">{i + 1}</span>
                    <Avatar name={a.name} className="h-8 w-8 text-[10px]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{a.name}</p>
                      <p className="num text-xs text-muted-foreground">{a.subscriptions} subs</p>
                    </div>
                    <span className="num shrink-0 font-medium">{formatPHP(a.commissions)}</span>
                  </div>
                ))}
              </div>
              {/* Desktop */}
              <Table className="hidden md:table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Agent</TableHead>
                    <TableHead className="text-right">Subs</TableHead>
                    <TableHead className="text-right">Commissions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.agents.map((a, i) => (
                    <TableRow key={a.agentId}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <span className="num w-4 text-sm text-muted-foreground">{i + 1}</span>
                          <Avatar name={a.name} className="h-7 w-7 text-[10px]" />
                          <span className="font-medium">{a.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="num text-right text-muted-foreground">{a.subscriptions}</TableCell>
                      <TableCell className="num text-right font-medium">{formatPHP(a.commissions)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </>
            )}
          </CardContent>
        </Card>

        {/* Top schools */}
        <Card>
          <CardHeader><CardTitle>Top Schools</CardTitle></CardHeader>
          <CardContent className="px-0">
            {isLoading || !data ? (
              <div className="space-y-2 px-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-11 w-full" />)}</div>
            ) : data.schools.length === 0 ? (
              <EmptyState title="No schools yet" />
            ) : (
              <>
              {/* Mobile */}
              <div className="divide-y divide-border md:hidden">
                {data.schools.map((s) => (
                  <div key={s.schoolId} className="flex items-center gap-3 px-4 py-3">
                    <Avatar name={s.name} square className="h-8 w-8 text-[10px]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{s.name}</p>
                      <p className="num truncate text-xs text-muted-foreground">{s.subscriptions} subs · {s.agentName}</p>
                    </div>
                    <span className="num shrink-0 font-medium">{formatPHPShort(s.collected)}</span>
                  </div>
                ))}
              </div>
              {/* Desktop */}
              <Table className="hidden md:table">
                <TableHeader>
                  <TableRow>
                    <TableHead>School</TableHead>
                    <TableHead className="text-right">Subs</TableHead>
                    <TableHead className="text-right">Collected</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.schools.map((s) => (
                    <TableRow key={s.schoolId}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={s.name} square className="h-7 w-7 text-[10px]" />
                          <div className="min-w-0">
                            <p className="truncate font-medium">{s.name}</p>
                            <p className="truncate text-xs text-muted-foreground">{s.agentName}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="num text-right text-muted-foreground">{s.subscriptions}</TableCell>
                      <TableCell className="num text-right font-medium">{formatPHPShort(s.collected)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
