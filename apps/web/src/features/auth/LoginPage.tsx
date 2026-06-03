import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleDollarSign, ShieldCheck, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { ApiError, DEMO_ACCOUNTS, type DemoAccount } from "@/lib/api";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0].email);
  const [password, setPassword] = useState(DEMO_ACCOUNTS[0].password);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (creds: { email: string; password: string }) => {
    setError(null);
    setLoading(true);
    try {
      await login(creds);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit({ email, password });
  };

  // Fill the form, then sign in directly — one click to explore a role.
  const useDemo = (acct: DemoAccount) => {
    setEmail(acct.email);
    setPassword(acct.password);
    submit({ email: acct.email, password: acct.password });
  };

  return (
    <div className="relative flex min-h-full items-center justify-center overflow-hidden p-4">
      {/* atmospheric premium backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(60% 50% at 50% 0%, rgba(139,92,246,0.12), transparent 70%), radial-gradient(40% 40% at 85% 90%, rgba(56,189,248,0.08), transparent 70%)",
        }}
      />
      <div className="w-full max-w-sm animate-fade-up">
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md">
            <CircleDollarSign className="h-6 w-6" />
          </div>
          <h1 className="font-display text-3xl font-medium tracking-tight">Meridian</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Agent commission &amp; management portal
          </p>
        </div>
      <Card className="w-full shadow-lg">
        <CardHeader>
          <CardTitle className="text-base">Sign in</CardTitle>
          <p className="text-sm text-muted-foreground">Welcome back. Choose an account to continue.</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" loading={loading}>
              Sign in
            </Button>
          </form>

          {/* Demo accounts — one click fills + signs in */}
          <div className="mt-6">
            <div className="relative mb-3 text-center">
              <span className="relative z-10 bg-card px-2 text-xs uppercase tracking-wide text-muted-foreground">
                Demo accounts
              </span>
              <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-border" />
            </div>
            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  disabled={loading}
                  onClick={() => useDemo(acct)}
                  className="flex w-full items-center gap-3 rounded-md border border-border p-3 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  <span
                    className={
                      "rounded-md p-2 " +
                      (acct.role === "ADMIN"
                        ? "bg-primary/10 text-primary"
                        : "bg-success/10 text-success")
                    }
                  >
                    {acct.role === "ADMIN" ? (
                      <ShieldCheck className="h-4 w-4" />
                    ) : (
                      <User className="h-4 w-4" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{acct.label}</span>
                    <span className="block truncate text-xs text-muted-foreground">{acct.hint}</span>
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Mock mode · password <code>{DEMO_ACCOUNTS[0].password}</code>
            </p>
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
