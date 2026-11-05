import { z } from "zod";
import { baseSchema } from "@/schema/base";
import { withPasswordMatch } from "@/schema/password";

export const loginSchema = z.object({
  email: baseSchema.email(),
  password: baseSchema.password(),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    firstName: baseSchema.required("First name"),
    lastName: baseSchema.required("Last name"),
    email: baseSchema.email(),
    password: baseSchema.password(),
    confirmPassword: baseSchema.required("Confirm password"),
  })
  .superRefine(withPasswordMatch("password", "confirmPassword"));
export type RegisterValues = z.infer<typeof registerSchema>;

/** Form holds the union; the active mode's schema validates it. */
export type AuthFormValues = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export const forgotPasswordSchema = z.object({ email: baseSchema.email() });

export const resetPasswordSchema = z
  .object({
    password: baseSchema.password(),
    password_confirmation: baseSchema.required("Confirm password"),
  })
  .superRefine(withPasswordMatch("password", "password_confirmation"));
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    current_password: baseSchema.password(),
    new_password: baseSchema.password(),
    new_password_confirmation: baseSchema.required("Confirm password"),
  })
  .superRefine(withPasswordMatch("new_password", "new_password_confirmation"));
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
