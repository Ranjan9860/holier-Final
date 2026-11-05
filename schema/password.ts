import { z } from "zod";

/** Adds a "passwords do not match" issue on `confirmKey`. */
export const withPasswordMatch = <T extends Record<string, string>>(passwordKey: keyof T & string, confirmKey: keyof T & string) =>
  (values: T, ctx: z.RefinementCtx) => {
    if (values[passwordKey] !== values[confirmKey]) {
      ctx.addIssue({ code: "custom", path: [confirmKey], message: "Passwords do not match." });
    }
  };
