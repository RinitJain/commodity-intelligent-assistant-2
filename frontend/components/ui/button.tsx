import * as React from "react";

import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

export function Button({
  className,
  variant = "primary",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60",
        variant === "primary" && "bg-signal text-slate-950 hover:bg-sky-300",
        variant === "secondary" && "border border-line bg-white/5 text-white hover:bg-white/10",
        variant === "ghost" && "text-mist hover:text-white",
        className,
      )}
      {...props}
    />
  );
}
