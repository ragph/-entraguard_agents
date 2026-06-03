import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type StatAccent = "violet" | "amber" | "emerald" | "blue";

export function StatCard({
  label,
  value,
  icon: Icon,
  accent = "violet",
  loading,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: StatAccent;
  loading?: boolean;
}) {
  const accentClass: Record<StatAccent, string> = {
    violet: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
    amber: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    emerald: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    blue: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  };

  return (
    <Card className="transition-shadow duration-200 hover:shadow-md">
      <CardContent className="flex flex-col gap-2.5 p-4 sm:gap-4 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[10px] font-medium uppercase leading-tight tracking-wide text-muted-foreground sm:text-xs sm:tracking-[0.08em]">
            {label}
          </p>
          <div className={cn("shrink-0 rounded-lg p-1.5 sm:p-2", accentClass[accent])}>
            <Icon className="h-4 w-4" />
          </div>
        </div>
        {loading ? (
          <Skeleton className="h-7 w-24 sm:h-8 sm:w-28" />
        ) : (
          <p className="num truncate text-xl font-semibold text-foreground sm:text-2xl">{value}</p>
        )}
      </CardContent>
    </Card>
  );
}
