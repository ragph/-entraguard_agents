import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, FileText, Power, Trash2, ChevronRight, School as SchoolIcon, Wallet, History } from "lucide-react";
import { toast } from "sonner";
import { PayoutMethod, type DocumentType } from "@acp/shared";
import { api, ApiError } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { KycStatusBadge } from "@/components/modules/StatusBadge";
import { ConfirmDialog } from "@/components/modules/ConfirmDialog";
import { ErrorState, EmptyState } from "@/components/modules/States";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPHP, formatDate } from "@/lib/formatPHP";

const DOC_LABELS: Record<DocumentType, string> = {
  ID: "Government ID",
  SELFIE: "Selfie",
  PAYOUT_PROOF: "Payout Proof",
};

export function AgentDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["agent", id] });
    queryClient.invalidateQueries({ queryKey: ["agents"] });
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ["agent", id],
    queryFn: () => api.getAgent(id),
  });
  const { data: activity } = useQuery({
    queryKey: ["agent-audit", id],
    queryFn: () => api.listAgentAudit(id, 8),
    enabled: !!id,
  });

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  useEffect(() => {
    if (data) {
      setName(data.name);
      setPhone(data.phone ?? "");
      setAddress(data.address ?? "");
    }
  }, [data]);

  const onErr = (e: unknown) => toast.error(e instanceof ApiError ? e.message : "Action failed");
  const save = useMutation({
    mutationFn: () => api.updateAgent(id, { name, phone, address }),
    onSuccess: () => { toast.success("Agent updated"); invalidate(); },
    onError: onErr,
  });
  const toggleStatus = useMutation({
    mutationFn: (active: boolean) => api.setAgentStatus(id, active),
    onSuccess: (a) => { toast.success(a.status === "ACTIVE" ? "Agent reactivated" : "Agent suspended"); invalidate(); },
    onError: onErr,
  });
  const review = useMutation({
    mutationFn: (v: { docId: string; status: "VERIFIED" | "REJECTED" }) =>
      api.reviewDocument(v.docId, { status: v.status }),
    onSuccess: (d) => { toast.success(`Document ${d.status.toLowerCase()}`); invalidate(); },
    onError: onErr,
  });
  const remove = useMutation({
    mutationFn: () => api.deleteAgent(id),
    onSuccess: () => {
      toast.success("Agent deleted");
      queryClient.invalidateQueries({ queryKey: ["agents"] });
      navigate("/agents", { replace: true });
    },
    onError: (e) => { setConfirmDelete(false); onErr(e); },
  });

  if (isError) return <ErrorState />;

  return (
    <>
      <Button variant="ghost" size="sm" asChild className="mb-3 -ml-2">
        <Link to="/agents"><ArrowLeft className="h-4 w-4" /> Back to agents</Link>
      </Button>

      {/* Profile-style header: identity + actions + meta stats */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          {isLoading || !data ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Skeleton className="h-14 w-14 rounded-full" />
                <div className="space-y-2"><Skeleton className="h-5 w-40" /><Skeleton className="h-4 w-28" /></div>
              </div>
              <Skeleton className="h-16 w-full" />
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <Avatar name={data.name} className="h-14 w-14 shrink-0 text-lg" />
                  <div className="min-w-0">
                    <h1 className="truncate text-xl font-medium tracking-tight">{data.name}</h1>
                    <p className="truncate text-sm text-muted-foreground">{data.email}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 sm:flex-none"
                    onClick={() => setConfirmDelete(true)}
                    title="Delete agent (only if no records)"
                  >
                    <Trash2 className="h-4 w-4" /> Delete
                  </Button>
                  <Button
                    variant={data.status === "ACTIVE" ? "destructive" : "default"}
                    className="flex-1 sm:flex-none"
                    loading={toggleStatus.isPending}
                    onClick={() => toggleStatus.mutate(data.status !== "ACTIVE")}
                  >
                    <Power className="h-4 w-4" />
                    {data.status === "ACTIVE" ? "Suspend" : "Reactivate"}
                  </Button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-x-8 gap-y-4 border-t border-border pt-5">
                <Stat label="Status" value={<Badge variant={data.status === "ACTIVE" ? "success" : "neutral"}>{data.status}</Badge>} />
                <Stat label="KYC" value={<KycStatusBadge status={data.kycStatus} />} />
                <Stat label="Referral Code" value={<span className="num font-medium">{data.referralCode}</span>} />
                <Stat label="Joined" value={<span className="font-medium">{formatDate(data.createdAt)}</span>} />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {!isLoading && data && (
        <>
          {/* Performance snapshot */}
          <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-4">
            <PerfTile label="Schools" value={String(data.schoolsCount)} icon={SchoolIcon} accent="emerald" />
            <PerfTile label="Subscriptions" value={String(data.subscriptionsCount)} icon={History} accent="violet" />
            <PerfTile label="Commissions" value={formatPHP(data.commissionsTotal)} icon={Wallet} accent="amber" />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
          <div className="space-y-6">

          {/* Editable profile */}
          <Card>
            <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
                <div className="space-y-2">
                  <Label htmlFor="name">Full name</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" value={data.email} disabled />
                  <p className="text-xs text-muted-foreground">Email is the agent's login and can't be changed here.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Textarea id="address" value={address} onChange={(e) => setAddress(e.target.value)} />
                </div>
                <Button type="submit" className="w-full sm:w-auto" loading={save.isPending}>Save Changes</Button>
              </form>
            </CardContent>
          </Card>

          {/* Payout details (read-only context for processing payouts) */}
          <Card>
            <CardHeader><CardTitle>Payout Details</CardTitle></CardHeader>
            <CardContent>
              {data.payoutMethod ? (
                <dl className="grid grid-cols-3 gap-3 text-sm">
                  <dt className="text-muted-foreground">Method</dt>
                  <dd className="col-span-2 font-medium">{data.payoutMethod === PayoutMethod.GCASH ? "GCash" : "Bank transfer"}</dd>
                  <dt className="text-muted-foreground">Account</dt>
                  <dd className="num col-span-2 font-medium">{data.payoutDetails || "—"}</dd>
                </dl>
              ) : (
                <p className="py-2 text-sm text-muted-foreground">Agent hasn't configured a payout method yet.</p>
              )}
            </CardContent>
          </Card>

          {/* Schools held */}
          <Card>
            <CardHeader><CardTitle>Schools Held</CardTitle></CardHeader>
            <CardContent className="px-0">
              {data.schools.length === 0 ? (
                <EmptyState title="No schools assigned" description="Assign schools from the Schools page." />
              ) : (
                <ul className="divide-y divide-border">
                  {data.schools.map((s) => (
                    <li key={s.id}>
                      <Link
                        to={`/schools/${s.id}`}
                        className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent"
                      >
                        <Avatar name={s.name} square className="h-8 w-8 text-[10px]" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{s.name}</p>
                          <p className="num text-xs text-muted-foreground">{s.subscriptionCount} subscription{s.subscriptionCount === 1 ? "" : "s"}</p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          </div>

          <div className="space-y-6">

          {/* KYC review */}
          <Card>
            <CardHeader><CardTitle>KYC Documents</CardTitle></CardHeader>
            <CardContent>
              {data.documents.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No documents uploaded.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {data.documents.map((d) => (
                    <li key={d.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{d.fileName}</p>
                          <p className="text-xs text-muted-foreground">{DOC_LABELS[d.type]} · {formatDate(d.uploadedAt)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <KycStatusBadge status={d.status} />
                        {d.status === "PENDING" && (
                          <>
                            <Button size="sm" variant="outline" loading={review.isPending && review.variables?.docId === d.id && review.variables?.status === "REJECTED"} onClick={() => review.mutate({ docId: d.id, status: "REJECTED" })}>Reject</Button>
                            <Button size="sm" loading={review.isPending && review.variables?.docId === d.id && review.variables?.status === "VERIFIED"} onClick={() => review.mutate({ docId: d.id, status: "VERIFIED" })}>Verify</Button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Recent activity (audit slice for this agent) */}
          <Card>
            <CardHeader><CardTitle>Recent Activity</CardTitle></CardHeader>
            <CardContent className="px-0">
              {!activity || activity.length === 0 ? (
                <EmptyState title="No activity yet" />
              ) : (
                <ul className="divide-y divide-border">
                  {activity.map((e) => (
                    <li key={e.id} className="flex items-start gap-3 px-4 py-3">
                      <History className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm">
                          <span className="font-medium">{e.action}</span>
                          <span className="text-muted-foreground"> — {e.target}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">{e.actor} · {formatDate(e.createdAt)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${data?.name ?? "agent"}?`}
        description="This permanently removes the agent account. Only possible if they have no commissions, payouts, or assigned customers — otherwise suspend them instead."
        confirmLabel="Delete agent"
        loading={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
    </>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="mt-1">{value}</div>
    </div>
  );
}

const PERF_ACCENTS = {
  violet: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  emerald: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  amber: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
} as const;

function PerfTile({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: keyof typeof PERF_ACCENTS;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-2.5 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[10px] font-medium uppercase leading-tight tracking-wide text-muted-foreground sm:text-xs">{label}</p>
          <div className={`shrink-0 rounded-lg p-1.5 ${PERF_ACCENTS[accent]}`}><Icon className="h-4 w-4" /></div>
        </div>
        <p className="num truncate text-xl font-semibold sm:text-2xl">{value}</p>
      </CardContent>
    </Card>
  );
}
