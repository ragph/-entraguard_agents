import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus, Copy, Check, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { AGENT_SHARE, SUBSCRIPTION_PRICE, type OnboardResult } from "@acp/shared";
import { api, ApiError } from "@/lib/api";
import { formatPHP } from "@/lib/formatPHP";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { MobileRow } from "@/components/modules/MobileRow";
import { KycStatusBadge } from "@/components/modules/StatusBadge";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/modules/States";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function AgentsPage() {
  const navigate = useNavigate();
  const [onboardOpen, setOnboardOpen] = useState(false);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["agents"],
    queryFn: () => api.listAgents(),
  });

  return (
    <>
      <PageHeader
        title="Agent Management"
        description={
          data ? `${data.length} agent${data.length === 1 ? "" : "s"}` : "Onboard agents, manage status and verification"
        }
        actions={
          <Button className="w-full sm:w-auto" onClick={() => setOnboardOpen(true)}>
            <UserPlus className="h-4 w-4" /> Onboard Agent
          </Button>
        }
      />

      <Card>
        <CardContent className="px-0">
          {isError ? (
            <ErrorState />
          ) : isLoading ? (
            <TableSkeleton />
          ) : data!.length === 0 ? (
            <EmptyState title="No agents yet" description="Onboard your first agent." />
          ) : (
            <>
            {/* Mobile: card list */}
            <div className="divide-y divide-border md:hidden">
              {data!.map((a) => (
                <MobileRow key={a.id} onClick={() => navigate(`/agents/${a.id}`)}>
                  <Avatar name={a.name} className="h-9 w-9" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{a.name}</p>
                    <p className="truncate text-sm text-muted-foreground">{a.email}</p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <Badge variant={a.status === "ACTIVE" ? "success" : "neutral"}>{a.status}</Badge>
                      <KycStatusBadge status={a.kycStatus} />
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </MobileRow>
              ))}
            </div>

            {/* Desktop: table */}
            <Table className="hidden md:table">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>KYC</TableHead>
                  <TableHead className="w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data!.map((a) => (
                  <TableRow
                    key={a.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/agents/${a.id}`)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar name={a.name} className="h-8 w-8" />
                        <span className="font-medium">{a.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{a.email}</TableCell>
                    <TableCell>
                      <Badge variant={a.status === "ACTIVE" ? "success" : "neutral"}>
                        {a.status}
                      </Badge>
                    </TableCell>
                    <TableCell><KycStatusBadge status={a.kycStatus} /></TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      <ChevronRight className="h-4 w-4" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </>
          )}
        </CardContent>
      </Card>

      <OnboardDialog open={onboardOpen} onOpenChange={setOnboardOpen} />
    </>
  );
}

function OnboardDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const { data: settings } = useQuery({ queryKey: ["settings"], queryFn: () => api.getSettings() });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OnboardResult | null>(null);
  const [copied, setCopied] = useState(false);

  const reset = () => {
    setName(""); setEmail(""); setError(null); setResult(null); setCopied(false);
  };

  const onboard = useMutation({
    mutationFn: () => api.onboardAgent({ name, email }),
    onSuccess: (r) => {
      setResult(r);
      toast.success(`${r.agent.name} onboarded`);
      queryClient.invalidateQueries({ queryKey: ["agents"] });
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : "Onboarding failed";
      setError(msg);
      toast.error(msg);
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => { onOpenChange(o); if (!o) reset(); }}
    >
      <DialogContent>
        {result ? (
          <>
            <DialogHeader>
              <DialogTitle>Agent created</DialogTitle>
              <DialogDescription>
                Share these temporary credentials with {result.agent.name}. They'll be asked to
                set a new password on first login.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 rounded-md bg-muted p-4 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Email</span><span className="font-medium">{result.agent.email}</span></div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Temp password</span>
                <span className="flex items-center gap-2 font-mono font-medium">
                  {result.tempPassword}
                  <button
                    className="rounded p-1 hover:bg-background"
                    onClick={() => {
                      navigator.clipboard?.writeText(result.tempPassword);
                      setCopied(true);
                    }}
                    aria-label="Copy password"
                  >
                    {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                  </button>
                </span>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => { onOpenChange(false); reset(); }}>Done</Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); onboard.mutate(); }}>
            <DialogHeader>
              <DialogTitle>Onboard Agent</DialogTitle>
              <DialogDescription>Create an agent account with a temporary password.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                Agents earn a flat {formatPHP(settings?.agentShare ?? AGENT_SHARE)} for every{" "}
                {formatPHP(settings?.subscriptionPrice ?? SUBSCRIPTION_PRICE)} Entraguard subscription
                paid at their schools.
              </p>
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" loading={onboard.isPending}>Create Agent</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
