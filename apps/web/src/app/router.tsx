import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { AuthGuard } from "./AuthGuard";
import { LoginPage } from "@/features/auth/LoginPage";
import { ChangePasswordPage } from "@/features/auth/ChangePasswordPage";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { CommissionsPage } from "@/features/commissions/CommissionsPage";
import { PayoutsPage } from "@/features/payouts/PayoutsPage";
import { ProfilePage } from "@/features/profile/ProfilePage";
import { AgentsPage } from "@/features/agents/AgentsPage";
import { AgentDetailPage } from "@/features/agents/AgentDetailPage";
import { SchoolsPage } from "@/features/schools/SchoolsPage";
import { SchoolDetailPage } from "@/features/schools/SchoolDetailPage";
import { ReportsPage } from "@/features/reports/ReportsPage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { AuditPage } from "@/features/audit/AuditPage";
import { PaymentsPage } from "@/features/payments/PaymentsPage";

const adminRoute = (element: React.ReactNode) => (
  <AuthGuard adminOnly>{element}</AuthGuard>
);

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    path: "/change-password",
    element: (
      <AuthGuard>
        <ChangePasswordPage />
      </AuthGuard>
    ),
  },
  {
    path: "/",
    element: (
      <AuthGuard>
        <AppShell />
      </AuthGuard>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: "dashboard", element: <DashboardPage /> },
      { path: "commissions", element: <CommissionsPage /> },
      { path: "payouts", element: <PayoutsPage /> },
      { path: "profile", element: <ProfilePage /> },
      { path: "agents", element: adminRoute(<AgentsPage />) },
      { path: "agents/:id", element: adminRoute(<AgentDetailPage />) },
      { path: "schools", element: adminRoute(<SchoolsPage />) },
      { path: "schools/:id", element: adminRoute(<SchoolDetailPage />) },
      { path: "payments", element: adminRoute(<PaymentsPage />) },
      { path: "reports", element: adminRoute(<ReportsPage />) },
      { path: "audit", element: adminRoute(<AuditPage />) },
      { path: "settings", element: adminRoute(<SettingsPage />) },
    ],
  },
  { path: "*", element: <Navigate to="/dashboard" replace /> },
]);
