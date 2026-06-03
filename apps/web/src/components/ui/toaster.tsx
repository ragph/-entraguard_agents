import { Toaster as Sonner } from "sonner";
import { useColorMode } from "@/lib/colorMode";

/** App toaster, themed to the active color mode. */
export function Toaster() {
  const { mode } = useColorMode();
  return (
    <Sonner
      theme={mode}
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast:
            "!rounded-lg !border !border-border !bg-card !text-card-foreground !shadow-lg !font-sans",
          description: "!text-muted-foreground",
          actionButton: "!bg-primary !text-primary-foreground",
        },
      }}
    />
  );
}
