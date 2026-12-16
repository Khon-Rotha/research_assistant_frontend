import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium leading-none transition-colors",
  {
    variants: {
      variant: {
        default: "bg-bg-muted text-fg-primary",
        primary: "bg-brand-primary-light text-brand-primary",
        secondary: "bg-brand-secondary-light text-brand-secondary",
        accent: "bg-brand-accent-light text-brand-accent-fg",
        success: "bg-semantic-success-light text-semantic-success",
        warning: "bg-semantic-warning-light text-semantic-warning",
        error: "bg-semantic-error-light text-semantic-error",
        info: "bg-semantic-info-light text-semantic-info",
        outline: "border border-border-subtle text-fg-secondary bg-bg-surface",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
