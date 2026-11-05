import Link from "next/link";
import { Inbox } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";

type EmptyStateProps = {
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  /** Passing both renders a link button. */
  actionLabel?: string;
  actionHref?: string;
  /** Custom action node (overrides actionLabel/actionHref). */
  action?: ReactNode;
  /** Server/API error to show above the description. */
  error?: string | null;
  className?: string;
};

/** One empty state for every page: change the copy and action through props. */
export default function EmptyState({ title, description, icon, actionLabel, actionHref, action, error, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center gap-2 px-4 py-16 text-center", className)}>
      <span className="flex size-16 items-center justify-center rounded-full bg-black/5 text-black/50">
        {icon ?? <Inbox size={32} strokeWidth={1.5} />}
      </span>
      <h2 className="mt-3 text-xl font-semibold">{title}</h2>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {description && <p className="max-w-md text-sm text-black/60">{description}</p>}
      {(action || (actionLabel && actionHref)) && (
        <div className="mt-3">
          {action ?? (
            <Button asChild>
              <Link href={actionHref!}>{actionLabel}</Link>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
