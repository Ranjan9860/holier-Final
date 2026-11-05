"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

type Props = {
  page: number;
  total: number;
  /** Link mode (server-rendered lists): build the href for a page. */
  getHref?: (page: number) => string;
  /** Callback mode (client lists). */
  onChange?: (page: number) => void;
  disabled?: boolean;
};

/** Previous / Page x of y. Use `getHref` for URL-driven lists, `onChange` for client state. */
export default function ListPagination({ page, total, getHref, onChange, disabled }: Props) {
  if (total <= 1) return null;
  const go = (target: number, label: string, off: boolean) =>
    getHref ? (
      <Button asChild variant="outline" size="sm" aria-disabled={off}>
        <Link href={getHref(target)}>{label}</Link>
      </Button>
    ) : (
      <Button variant="outline" size="sm" disabled={off || disabled} onClick={() => onChange?.(target)}>{label}</Button>
    );

  return (
    <nav className="mt-8 flex items-center justify-center gap-4" aria-label="Pagination">
      {page > 1 && go(page - 1, "Previous", false)}
      <span className="text-sm">Page {page} of {total}</span>
      {page < total && go(page + 1, "Next", false)}
    </nav>
  );
}
