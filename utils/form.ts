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

/** Flattens nested objects/arrays into Laravel-style `a[b][0]` multipart fields; files are appended as-is. */
export function toFormData(values: Record<string, unknown>, form = new FormData(), prefix = ""): FormData {
  Object.entries(values).forEach(([key, value]) => {
    const name = prefix ? `${prefix}[${key}]` : key;
    if (value === undefined || value === null) return;
    if (value instanceof Blob) form.append(name, value);
    else if (typeof value === "object") toFormData(value as Record<string, unknown>, form, name);
    else form.append(name, String(value));
  });
  return form;
}
