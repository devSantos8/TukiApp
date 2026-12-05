"use client";

import { cn } from "@/lib/utils";

const BARS = 12;

export function IOSSpinner({
  size = 20,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const barWidth = Math.max(1.5, size * 0.09);
  const barHeight = size * 0.28;

  return (
    <span
      role="status"
      aria-label="Cargando"
      className={cn("relative inline-block shrink-0 text-current", className)}
      style={{ width: size, height: size }}
    >
      {Array.from({ length: BARS }).map((_, i) => (
        <span
          key={i}
          className="ios-spinner-bar absolute left-1/2 top-1/2 rounded-full bg-current"
          style={{
            width: barWidth,
            height: barHeight,
            marginLeft: -barWidth / 2,
            marginTop: -barHeight / 2,
            transform: `rotate(${i * (360 / BARS)}deg) translateY(-${size * 0.34}px)`,
            animationDelay: `${i * 0.1 - 1.2}s`,
          }}
        />
      ))}
    </span>
  );
}

export function IOSPageLoader({ label = "Cargando..." }: { label?: string }) {
  return (
    <div className="flex min-h-[70vh] w-full flex-col items-center justify-center px-6">
      <IOSSpinner size={26} className="text-muted-foreground/60" />
      <p className="mt-3 text-[13px] font-medium text-muted-foreground">{label}</p>
    </div>
  );
}

export function IOSLoadingScreen({
  title,
  label = "Cargando...",
  className,
}: {
  title?: string;
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex h-full min-h-screen w-full flex-col items-center justify-center bg-background px-6",
        className
      )}
    >
      <div className="flex size-[76px] items-center justify-center rounded-[1.4rem] bg-foreground text-background shadow-[0_16px_40px_rgba(0,0,0,0.16)]">
        <svg
          className="size-9"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
        </svg>
      </div>

      {title && (
        <h1 className="mt-6 text-[22px] font-semibold tracking-tight text-foreground">
          {title}
        </h1>
      )}

      <div className={cn("flex flex-col items-center", title ? "mt-6" : "mt-8")}>
        <IOSSpinner size={28} className="text-muted-foreground/80" />
        <p className="mt-3 text-[13px] font-medium text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
