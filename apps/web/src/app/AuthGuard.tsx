import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/lib/auth";

/** Gate authenticated routes. `adminOnly` additionally restricts to ADMIN. */
export function AuthGuard({
  children,
  adminOnly = false,
}: {
  children: React.ReactNode;
  adminOnly?: boolean;
}) {
  const { session, isAdmin, mustChangePassword, loading } = useAuth();
  const location = useLocation();

  if (loading) return null; // session restore in flight

  if (!session) return <Navigate to="/login" state={{ from: location }} replace />;
  // Force first-login password change before anything else.
  if (mustChangePassword && location.pathname !== "/change-password")
    return <Navigate to="/change-password" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;

  return <>{children}</>;
}
