import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/modules/States";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPHP, formatPHPShort, formatDate } from "@/lib/formatPHP";

const PAGE = 10;

function Stat({ label, value, divided }: { label: string; value: string; divided?: boolean }) {
  return (
    <div className={divided ? "border-l border-border px-2.5 py-3 sm:px-4" : "px-2.5 py-3 sm:px-4"}>
      <p className="text-[10px] font-medium uppercase tracking-tight text-muted-foreground sm:text-[11px] sm:tracking-wide">{label}</p>
      <p className="num mt-1 truncate text-base font-semibold sm:text-lg">{value}</p>
    </div>
  );
}

export function SchoolDetailPage() {
  const { id = "" } = useParams();
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const debouncedQ = useDebouncedValue(q, 300);

  const { data: school, isLoading, isError } = useQuery({
    queryKey: ["school", id],
    queryFn: () => api.getSchool(id),
  });
  const { data: agents } = useQuery({ queryKey: ["agents"], queryFn: () => api.listAgents() });

  const reassign = useMutation({
    mutationFn: (agentId: string) => api.assignSchool(id, { agentId }),
    onSuccess: (s) => {
      toast.success(`Reassigned to ${s.agentName}`);
      queryClient.invalidateQueries({ queryKey: ["school", id] });
      queryClient.invalidateQueries({ queryKey: ["schools"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Reassign failed"),
  });

  const subs = useInfiniteQuery({
    queryKey: ["school-subs", id, debouncedQ],
    queryFn: ({ pageParam }) =>
      api.listSchoolSubscriptions(id, { q: debouncedQ || undefined, cursor: pageParam, limit: PAGE }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });

  const rows = subs.data?.pages.flatMap((p) => p.items) ?? [];

  if (isError) return <ErrorState />;

  return (
    <>
      <Button variant="ghost" size="sm" asChild className="mb-3 -ml-2">
        <Link to="/schools"><ArrowLeft className="h-4 w-4" /> Back to schools</Link>
      </Button>

      {/* Profile-style header: identity + compact stats + reassign */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          {isLoading || !school ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Skeleton className="h-14 w-14 rounded-lg" />
                <div className="space-y-2"><Skeleton className="h-5 w-40" /><Skeleton className="h-4 w-24" /></div>
              </div>
              <Skeleton className="h-20 w-full" />
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <Avatar name={school.name} square className="h-14 w-14 shrink-0 text-lg" />
                  <div className="min-w-0">
                    <h1 className="truncate text-xl font-medium tracking-tight">{school.name}</h1>
                    <p className="text-sm text-muted-foreground">Held by {school.agentName}</p>
                  </div>
                </div>
                <div className="sm:w-56">
                  <Label htmlFor="held-by" className="text-xs text-muted-foreground">Reassign agent</Label>
                  <Select
                    id="held-by"
                    className="mt-1.5 w-full"
                    value={school.agentId}
                    disabled={reassign.isPending}
                    onChange={(e) => reassign.mutate(e.target.value)}
                  >
                    {agents?.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 overflow-hidden rounded-lg border border-border">
                <Stat label="Subs" value={String(school.subscriptionCount)} />
                <Stat label="Collected" value={formatPHPShort(school.totalCollected)} divided />
                <Stat label="Commissions" value={formatPHPShort(school.commissionsTotal)} divided />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Subscribed Parents</CardTitle>
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search parent or reference…"
              className="h-9 pl-9"
            />
          </div>
        </CardHeader>
        <CardContent className="px-0">
          {subs.isLoading ? (
            <div className="space-y-2 px-4">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-11 w-full" />)}
            </div>
          ) : rows.length === 0 ? (
            <EmptyState
              title={q ? "No matches" : "No subscriptions yet"}
              description={q ? "Try a different search." : undefined}
              icon={<Users className="h-6 w-6" />}
            />
          ) : (
            <>
              {/* Mobile: card list */}
              <div className="divide-y divide-border md:hidden">
                {rows.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                    <Avatar name={p.payerName} className="h-9 w-9 text-[10px]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{p.payerName}</p>
                      <p className="num truncate text-xs text-muted-foreground">
                        {p.referenceNo} · {formatDate(p.datePaid)}
                      </p>
                    </div>
                    <span className="num shrink-0 text-sm">{formatPHP(p.amount)}</span>
                  </div>
                ))}
              </div>

              {/* Desktop: table */}
              <Table className="hidden md:table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Parent</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Date Paid</TableHead>
                    <TableHead className="text-right">Subscription</TableHead>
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
                      <TableCell className="num text-muted-foreground">{p.referenceNo}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(p.datePaid)}</TableCell>
                      <TableCell className="num text-right">{formatPHP(p.amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {subs.hasNextPage && (
                <div className="px-4 pt-3">
                  <Button
                    variant="outline"
                    className="w-full"
                    loading={subs.isFetchingNextPage}
                    onClick={() => subs.fetchNextPage()}
                  >
                    Load more
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
}
