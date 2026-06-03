import { cn } from "@/lib/utils";

/**
 * A tappable, keyboard-accessible card row for mobile list layouts
 * (the small-screen counterpart to a table row).
 */
export function MobileRow({
  onClick,
  className,
  children,
}: {
  onClick?: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  const clickable = !!onClick;
  return (
    <div
      onClick={onClick}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={(e) => {
        if (clickable && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick!();
        }
      }}
      className={cn(
        "flex items-center gap-3 px-4 py-3.5",
        clickable &&
          "cursor-pointer transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:bg-muted/70",
        className,
      )}
    >
      {children}
    </div>
  );
}
