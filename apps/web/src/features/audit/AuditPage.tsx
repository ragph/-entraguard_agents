import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Search, History } from "lucide-react";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/modules/States";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { formatDate } from "@/lib/formatPHP";

const PAGE = 20;

export function AuditPage() {
  const [q, setQ] = useState("");
  const debouncedQ = useDebouncedValue(q, 300);

  const audit = useInfiniteQuery({
    queryKey: ["audit", debouncedQ],
    queryFn: ({ pageParam }) =>
      api.listAudit({ q: debouncedQ || undefined, cursor: pageParam, limit: PAGE }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });

  const rows = audit.data?.pages.flatMap((p) => p.items) ?? [];

  if (audit.isError) return <ErrorState />;

  return (
    <>
      <PageHeader title="Audit Log" description="Who did what, and when" />

      <Card>
        <CardContent className="border-b border-border p-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search action, target or actor…"
              className="pl-9"
            />
          </div>
        </CardContent>
        <CardContent className="px-0">
          {audit.isLoading ? (
            <div className="space-y-2 px-4 py-2">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : rows.length === 0 ? (
            <EmptyState
              title={q ? "No matching activity" : "No activity yet"}
              icon={<History className="h-6 w-6" />}
            />
          ) : (
            <>
              <ul className="divide-y divide-border">
                {rows.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                    <Avatar name={e.actor} className="h-9 w-9 text-[10px]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">
                        <span className="font-medium">{e.action}</span>
                        <span className="text-muted-foreground"> — {e.target}</span>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{e.actor}</p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">{formatDate(e.createdAt)}</span>
                  </li>
                ))}
              </ul>
              {audit.hasNextPage && (
                <div className="px-4 pt-3">
                  <Button
                    variant="outline"
                    className="w-full"
                    loading={audit.isFetchingNextPage}
                    onClick={() => audit.fetchNextPage()}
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
