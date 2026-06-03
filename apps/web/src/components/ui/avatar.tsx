import { cn } from "@/lib/utils";

// Curated palette — varied but controlled, legible with white text in both modes.
const PALETTE = [
  "0 0% 25%", // graphite (on-brand neutral)
  "212 60% 45%", // blue
  "152 45% 38%", // green
  "32 70% 45%", // amber-brown
  "262 45% 52%", // violet
  "338 55% 50%", // rose
  "190 55% 38%", // teal
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function initials(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9 ]/g, " ").trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

/**
 * Deterministic initials avatar.
 * - `square` → rounded square (used for Schools); default circle (Agents / people).
 * - Color is derived from `name`, so the same entity always gets the same avatar.
 */
export function Avatar({
  name,
  square = false,
  className,
}: {
  name: string;
  square?: boolean;
  className?: string;
}) {
  const color = PALETTE[hash(name) % PALETTE.length];
  return (
    <span
      aria-hidden
      style={{ backgroundColor: `hsl(${color})` }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center font-medium leading-none text-white",
        "h-9 w-9 text-xs",
        square ? "rounded-md" : "rounded-full",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
