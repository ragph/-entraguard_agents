import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPHP } from "@/lib/formatPHP";

export function SettingsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["settings"], queryFn: () => api.getSettings() });

  const [companyName, setCompanyName] = useState("");
  const [price, setPrice] = useState("");
  const [share, setShare] = useState("");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (data) {
      setCompanyName(data.companyName);
      setPrice(String(data.subscriptionPrice));
      setShare(String(data.agentShare));
    }
  }, [data]);

  const priceN = Number(price) || 0;
  const shareN = Number(share) || 0;
  const companyCut = Math.max(priceN - shareN, 0);
  const invalid = shareN > priceN;

  const save = useMutation({
    mutationFn: () =>
      api.updateSettings({ companyName, subscriptionPrice: priceN, agentShare: shareN }),
    onSuccess: () => {
      setError(null);
      toast.success("Settings saved");
      queryClient.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: (e) => {
      const msg = e instanceof ApiError ? e.message : "Could not save settings";
      setError(msg);
      toast.error(msg);
    },
  });

  return (
    <>
      <PageHeader title="Settings" description="Business configuration for the commission program" />

      <div className="max-w-xl">
        <Card>
          <CardHeader>
            <CardTitle>Subscription & Commission</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading || !data ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : (
              <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!invalid) save.mutate(); }}>
                <div className="space-y-2">
                  <Label htmlFor="company">Company name</Label>
                  <Input id="company" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="price">Subscription price (₱)</Label>
                    <Input id="price" type="number" min="1" value={price} onChange={(e) => setPrice(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="share">Agent share (₱)</Label>
                    <Input id="share" type="number" min="0" value={share} onChange={(e) => setShare(e.target.value)} required />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-md bg-muted px-3 py-2.5 text-sm">
                  <span className="text-muted-foreground">Company keeps per subscription</span>
                  <span className="num font-medium">{formatPHP(companyCut)}</span>
                </div>

                {invalid && <p className="text-sm text-destructive">Agent share can't exceed the subscription price.</p>}
                {error && !invalid && <p className="text-sm text-destructive">{error}</p>}

                <p className="text-xs text-muted-foreground">
                  Applies to subscriptions recorded from now on. Existing commissions keep the rate they were created with.
                </p>

                <Button type="submit" className="w-full sm:w-auto" loading={save.isPending} disabled={invalid}>
                  Save Settings
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
