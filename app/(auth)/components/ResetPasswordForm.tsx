"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-toastify";
import { useAuth } from "@/context/AuthContext";
import { FormSubmissionErrorMessage } from "@/constants/form-error-message";
import { resetPasswordSchema, type ResetPasswordValues } from "@/schema/auth";
import { applyServerErrors } from "@/utils/form";
import styles from "./AuthForm.module.css";

export default function ResetPasswordForm({ token, email }: { token: string; email: string }) {
  const [pending, setPending] = useState(false);
  const { resetPassword } = useAuth();
  const router = useRouter();
  const { register, handleSubmit, setError, formState: { errors } } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", password_confirmation: "" },
  });

  const onSubmit = async (values: ResetPasswordValues) => {
    setPending(true);
    try {
      toast.success(await resetPassword({ token, email, ...values }));
      router.push("/auth");
    } catch (reason) {
      toast.error(applyServerErrors(reason, setError, ["password", "password_confirmation"], "Password reset failed."));
    } finally { setPending(false); }
  };

  return <section className={styles.authSection}><div className={styles.authContainer}>
    <div className={styles.heading}><h1>Reset Password</h1><p>{email}</p></div>
    <form className={styles.authForm} onSubmit={handleSubmit(onSubmit, () => toast.error(FormSubmissionErrorMessage))} noValidate>
      <div className={styles.inputGroup}>
        <label htmlFor="password">New password</label>
        <input className={`${styles.textInput} ${errors.password ? styles.invalid : ""}`} id="password" type="password" {...register("password")} />
        {errors.password && <span className={styles.errorText}>{errors.password.message}</span>}
      </div>
      <div className={styles.inputGroup}>
        <label htmlFor="confirmation">Confirm password</label>
        <input className={`${styles.textInput} ${errors.password_confirmation ? styles.invalid : ""}`} id="confirmation" type="password" {...register("password_confirmation")} />
        {errors.password_confirmation && <span className={styles.errorText}>{errors.password_confirmation.message}</span>}
      </div>
      <button className={styles.submitButton} disabled={pending}>{pending ? "Please wait…" : "Reset password"}</button>
    </form>
  </div></section>;
}
