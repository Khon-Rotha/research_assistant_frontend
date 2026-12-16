import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-app disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-brand-primary text-brand-primary-fg shadow-xs hover:bg-brand-primary-hover",
        secondary:
          "bg-brand-secondary text-brand-secondary-fg shadow-xs hover:bg-brand-secondary-hover",
        accent:
          "bg-brand-accent text-brand-accent-fg shadow-xs hover:bg-brand-accent-hover",
        outline:
          "border border-border-subtle bg-bg-surface text-fg-primary shadow-xs hover:bg-bg-muted",
        ghost: "text-fg-secondary hover:bg-bg-muted hover:text-fg-primary",
        destructive:
          "bg-semantic-error text-white shadow-xs hover:opacity-90",
        soft: "bg-brand-primary-light text-brand-primary hover:opacity-90",
        link: "text-brand-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3.5 py-1.5 text-xs",
        lg: "h-11 rounded-lg px-6 py-2.5 text-base",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
