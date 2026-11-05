import { z } from "zod";
import { REGEX } from "@/constants/regex";

export const baseSchema = {
  required: (label = "This field") => z.string().trim().min(1, `${label} is required`),
  email: () =>
    z.string().trim().min(1, "Email is required").regex(REGEX.email, "Enter a valid email address"),
  password: () => z.string().min(1, "Password is required"),
  phone: () => z.string().trim().regex(REGEX.phone, "Phone must be 10 digits"),
  phoneOptional: () => z.string().trim().refine((v) => v === "" || REGEX.phone.test(v), "Phone must be 10 digits"),
  optional: () => z.string().trim().optional(),
};
