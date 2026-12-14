import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "success" | "dark";
type ButtonSize = "sm" | "md" | "lg" | "icon";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-brand-800 text-white hover:bg-brand-900 btn-shadow focus-visible:ring-brand-700",
  secondary: "bg-brand-50 text-brand-900 hover:bg-brand-100 focus-visible:ring-brand-500",
  outline: "border border-ink-200 bg-white text-ink-800 hover:border-brand-400 hover:text-brand-700 focus-visible:ring-brand-500",
  ghost: "text-ink-700 hover:bg-ink-100 focus-visible:ring-ink-300",
  danger: "bg-danger text-white hover:bg-red-700 focus-visible:ring-danger",
  success: "bg-success text-white hover:bg-green-700 focus-visible:ring-success",
  dark: "bg-ink-900 text-white hover:bg-ink-800 focus-visible:ring-ink-500",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-sm gap-1.5",
  md: "h-11 px-5 text-sm gap-2",
  lg: "h-12 px-6 text-base gap-2",
  icon: "h-10 w-10 p-0",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  href?: string;
  target?: string;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", href, target, children, type, ...props },
  ref,
) {
  const classes = cn(
    "inline-flex items-center justify-center rounded-xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
    variantClasses[variant],
    sizeClasses[size],
    className,
  );

  if (href) {
    return (
      <Link href={href} target={target} className={classes}>
        {children}
      </Link>
    );
  }
  return (
    <button ref={ref} type={type ?? "button"} className={classes} {...props}>
      {children}
    </button>
  );
});

export function ButtonLink(props: { href: string; className?: string; children: React.ReactNode; onDark?: boolean }) {
  return (
    <Link href={props.href} className={cn(props.className)}>
      {props.children}
    </Link>
  );
}