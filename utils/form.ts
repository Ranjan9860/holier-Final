import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { StorefrontError, storefrontFieldError } from "@/lib/api/client";

/** Push backend (Laravel) field errors into react-hook-form; returns the toast message. */
export function applyServerErrors<T extends FieldValues>(
  reason: unknown,
  setError: UseFormSetError<T>,
  fields: readonly string[],
  fallback: string,
): string {
  if (reason instanceof StorefrontError) {
    fields.forEach((field) => {
      const message = storefrontFieldError(reason.errors, field);
      if (message) setError(field as Path<T>, { type: "server", message });
    });
  }
  return reason instanceof Error ? reason.message : fallback;
}
