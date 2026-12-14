import Link from "next/link";
import { cn } from "@/lib/utils";

export function FoodailoMark({ className }: { className?: string }) {
  // Favicon-style fallback used for PWA/favicon contexts; the site logo is the PNG.
  return (
    <span
      className={cn(
        "relative inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-glow",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M12 21c2.8-2.9 4.8-5.9 4.8-8.6 0-2.3-2.1-4.1-4.8-4.1s-4.8 1.8-4.8 4.1c0 2.7 2 5.7 4.8 8.6Z" />
        <path d="M7 8s1-3 2.5-4.5M17 8s-1-3-2.5-4.5" />
      </svg>
    </span>
  );
}

/** Official Foodailo logo image (public/foodailo-logo.png). */
export function FoodailoLogoImage({ className, alt = "Foodailo" }: { className?: string; alt?: string }) {
  return <img src="/foodailo-logo.png" alt={alt} className={cn("h-9 w-auto shrink-0 select-none object-contain", className)} />;
}

export function Logo({ href = "/", dark = false, size = "md", className }: { href?: string; dark?: boolean; size?: "sm" | "md" | "lg"; className?: string }) {
  const text = size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-xl";
  const imgSize = size === "lg" ? "h-11" : size === "sm" ? "h-8" : "h-9";
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5", className)} aria-label="Foodailo">
      <FoodailoLogoImage className={imgSize} />
      <span className={cn("font-display font-bold tracking-tight", text, dark ? "text-white" : "text-ink-900")}>
        FOOD<span className={dark ? "text-brand-400" : "text-brand-700"}>AILO</span>
      </span>
    </Link>
  );
}