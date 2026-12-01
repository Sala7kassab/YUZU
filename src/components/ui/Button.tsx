"use client";
import { Link } from "@/i18n/navigation";
import { motion } from "motion/react";
import type { MouseEventHandler, ReactNode } from "react";

type Variant = "solid" | "sand" | "outline" | "purple" | "ghost";
type Size = "sm" | "md" | "lg";
type Shape = "notch" | "pill";

// Focus ring is drawn inset and in currentColor: the notch clip-path would clip an
// outer ring/outline, and currentColor stays legible on both forest and sand fills.
const base =
  "group/btn relative inline-flex select-none items-center justify-center font-semibold transition-colors outline-none focus-visible:[box-shadow:inset_0_0_0_2px_currentColor] disabled:pointer-events-none disabled:opacity-35";
const shapes: Record<Shape, string> = {
  notch: "[clip-path:polygon(0_0,calc(100%_-_12px)_0,100%_12px,100%_100%,12px_100%,0_calc(100%_-_12px))]",
  pill: "rounded-full",
};
const sizes: Record<Size, string> = {
  sm: "h-10 px-4 text-[12px]",
  md: "h-12 px-6 text-[13px]",
  lg: "h-14 px-8 text-[14px]",
};
const variants: Record<Variant, { cls: string; sheen: string }> = {
  solid: { cls: "bg-forest text-sand hover:text-white", sheen: "bg-white/15" },
  sand: { cls: "bg-sand text-forest-900", sheen: "bg-forest/10" },
  outline: { cls: "border border-current", sheen: "bg-ink/10" },
  purple: { cls: "bg-purple text-white", sheen: "bg-white/15" },
  ghost: { cls: "bg-ink/5 text-ink", sheen: "bg-ink/10" },
};

function Face({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <span className="relative z-10 inline-flex items-center gap-2">
      {children}
      {icon}
    </span>
  );
}

function Sheen({ tone }: { tone: string }) {
  return (
    <span
      aria-hidden
      className={`absolute inset-0 translate-y-[102%] transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover/btn:translate-y-0 group-focus-visible/btn:translate-y-0 ${tone}`}
    />
  );
}

type Common = {
  variant?: Variant;
  size?: Size;
  shape?: Shape;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function Button({
  variant = "solid",
  size = "md",
  shape = "notch",
  icon,
  className = "",
  children,
  onClick,
  disabled,
  type = "button",
  "aria-label": ariaLabel,
}: Common & {
  onClick?: MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  type?: "button" | "submit";
  "aria-label"?: string;
}) {
  const v = variants[variant];
  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      whileTap={{ scale: 0.97 }}
      className={`${base} ${shapes[shape]} ${sizes[size]} ${v.cls} ${className}`}
    >
      <Sheen tone={v.sheen} />
      <Face icon={icon}>{children}</Face>
    </motion.button>
  );
}

export function ButtonLink({
  href,
  locale,
  variant = "solid",
  size = "md",
  shape = "notch",
  icon,
  className = "",
  children,
  onClick,
  "aria-label": ariaLabel,
}: Common & {
  href: string;
  locale?: "en" | "ar";
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  "aria-label"?: string;
}) {
  const v = variants[variant];
  return (
    <Link
      href={href}
      locale={locale}
      onClick={onClick}
      aria-label={ariaLabel}
      className={`${base} ${shapes[shape]} ${sizes[size]} ${v.cls} ${className}`}
    >
      <Sheen tone={v.sheen} />
      <Face icon={icon}>{children}</Face>
    </Link>
  );
}
