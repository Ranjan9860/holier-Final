import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";

// One brand system: primary = filled deep brand red, secondary = brand outline.
const PRIMARY =
  "rounded-(--radius-sm) border-[1.5px] border-transparent bg-(--color-brand-deep) text-(--color-text-inverse) hover:bg-(--color-brand-deeper) active:bg-(--color-brand-active) focus-visible:outline-(--color-brand-deep) disabled:pointer-events-auto disabled:cursor-not-allowed disabled:border-(--color-border-strong) disabled:bg-transparent disabled:text-(--color-text-secondary) disabled:opacity-100";
const SECONDARY =
  "rounded-(--radius-sm) border-[1.5px] border-(--color-brand-deep) bg-transparent text-(--color-brand-deep) hover:bg-(--color-brand-tint) active:bg-(--color-brand-tint-strong) focus-visible:outline-(--color-brand-deep) disabled:pointer-events-auto disabled:cursor-not-allowed disabled:border-(--color-border-strong) disabled:bg-transparent disabled:text-(--color-text-secondary) disabled:opacity-100";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: PRIMARY,
        outline: SECONDARY,
        brand: PRIMARY,
        brandOutline: SECONDARY,
        ghost: "rounded-(--radius-sm) text-(--color-brand-deep) hover:bg-(--color-brand-tint) focus-visible:outline-(--color-brand-deep)",
        link: "text-(--color-brand-deep) underline-offset-4 hover:underline focus-visible:outline-(--color-brand-deep)",
      },
      size: { default: "min-h-11 px-5", sm: "min-h-10 px-4", lg: "min-h-12 px-8", xl: "min-h-13 px-6 text-[0.9375rem] tracking-[0.01em]", icon: "size-10" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps extends React.ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { Button, buttonVariants };
