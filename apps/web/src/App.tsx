import { RouterProvider } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/lib/auth";
import { ColorModeProvider } from "@/lib/colorMode";
import { Toaster } from "@/components/ui/toaster";
import { queryClient } from "@/app/queryClient";
import { router } from "@/app/router";

export default function App() {
  return (
    <ColorModeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RouterProvider router={router} />
          <Toaster />
        </AuthProvider>
      </QueryClientProvider>
    </ColorModeProvider>
  );
}
