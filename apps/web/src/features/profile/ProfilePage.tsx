import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Upload } from "lucide-react";
import { toast } from "sonner";
import { DocumentType, PayoutMethod, type DocumentType as DocType } from "@acp/shared";
import { api, ApiError } from "@/lib/api";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar } from "@/components/ui/avatar";
import { Select } from "@/components/ui/select";
import { KycStatusBadge } from "@/components/modules/StatusBadge";
import { EmptyState, ErrorState } from "@/components/modules/States";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/formatPHP";

const DOC_LABELS: Record<DocType, string> = {
  ID: "Government ID",
  SELFIE: "Selfie",
  PAYOUT_PROOF: "Payout Proof",
};

export function ProfilePage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => api.getMyProfile(),
  });

  // local form state, hydrated from query
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [method, setMethod] = useState<PayoutMethod>(PayoutMethod.GCASH);
  const [payoutDetails, setPayoutDetails] = useState("");
  useEffect(() => {
    if (data) {
      setPhone(data.phone ?? "");
      setAddress(data.address ?? "");
      setMethod(data.payoutMethod ?? PayoutMethod.GCASH);
      setPayoutDetails(data.payoutDetails ?? "");
    }
  }, [data]);

  const save = useMutation({
    mutationFn: () =>
      api.updateMyProfile({ phone, address, payoutMethod: method, payoutDetails }),
    onSuccess: () => {
      toast.success("Profile saved");
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Could not save"),
  });

  const [docType, setDocType] = useState<DocType>(DocumentType.ID);
  const [fileName, setFileName] = useState("");
  const upload = useMutation({
    mutationFn: () => api.uploadDocument({ type: docType, fileName }),
    onSuccess: () => {
      setFileName("");
      toast.success("Document uploaded for review");
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Upload failed"),
  });

  if (isError) return <ErrorState />;

  return (
    <>
      <PageHeader
        title="Profile & Settings"
        description="Manage your personal info, payout details and verification"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Personal info + payout */}
        <Card>
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            {data && <Avatar name={data.name} className="h-11 w-11 text-sm" />}
            <div>
              <CardTitle>{data?.name ?? "Personal Information"}</CardTitle>
              {data && <p className="text-sm text-muted-foreground">{data.email}</p>}
            </div>
          </CardHeader>
          <CardContent>
            {isLoading || !data ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : (
              <form
                className="space-y-4"
                onSubmit={(e) => { e.preventDefault(); save.mutate(); }}
              >
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input value={data.name} disabled />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input value={data.email} disabled />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0917-000-0000" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Textarea id="address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, City" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="method">Payout Method</Label>
                    <Select
                      id="method"
                      value={method}
                      onChange={(e) => setMethod(e.target.value as PayoutMethod)}
                    >
                      <option value={PayoutMethod.GCASH}>GCash</option>
                      <option value={PayoutMethod.BANK}>Bank</option>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="details">Account / Number</Label>
                    <Input id="details" value={payoutDetails} onChange={(e) => setPayoutDetails(e.target.value)} placeholder="0917… / BPI 1234" />
                  </div>
                </div>
                <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row">
                  <Button type="submit" className="w-full sm:w-auto" loading={save.isPending}>
                    Save Changes
                  </Button>
                  <Button type="button" variant="outline" className="w-full sm:w-auto" asChild>
                    <Link to="/change-password">Change Password</Link>
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        {/* KYC documents */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Verification (KYC)</CardTitle>
            {data && <KycStatusBadge status={data.kycStatus} />}
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              className="flex flex-col gap-3 rounded-lg border border-dashed border-border p-4 sm:flex-row sm:items-end"
              onSubmit={(e) => { e.preventDefault(); if (fileName) upload.mutate(); }}
            >
              <div className="space-y-2">
                <Label htmlFor="docType">Type</Label>
                <Select
                  id="docType"
                  className="sm:w-40"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as DocType)}
                >
                  {Object.entries(DOC_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </Select>
              </div>
              <div className="flex-1 space-y-2">
                <Label htmlFor="file">File name</Label>
                <Input id="file" value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="my-id.pdf" />
              </div>
              <Button type="submit" className="w-full sm:w-auto" loading={upload.isPending} disabled={!fileName}>
                <Upload className="h-4 w-4" /> Upload
              </Button>
            </form>

            {isLoading || !data ? (
              <Skeleton className="h-20 w-full" />
            ) : data.documents.length === 0 ? (
              <EmptyState title="No documents yet" description="Upload an ID to get verified." icon={<FileText className="h-6 w-6" />} />
            ) : (
              <ul className="divide-y divide-border">
                {data.documents.map((d) => (
                  <li key={d.id} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">{d.fileName}</p>
                        <p className="text-xs text-muted-foreground">
                          {DOC_LABELS[d.type]} · {formatDate(d.uploadedAt)}
                        </p>
                      </div>
                    </div>
                    <KycStatusBadge status={d.status} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
