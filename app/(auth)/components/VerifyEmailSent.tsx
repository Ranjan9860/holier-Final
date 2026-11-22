"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { useAuth } from "@/context/AuthContext";
import styles from "./AuthForm.module.css";

export default function VerifyEmailSent({ returnTo }: { returnTo: string }) {
  const { customer, emailUnverified, loading, resendVerification } = useAuth();
  const [pending, setPending] = useState(false);

  const resend = async () => {
    setPending(true);
    try { toast.success(await resendVerification()); }
    catch (reason) { toast.error(reason instanceof Error ? reason.message : "Unable to send the verification email."); }
    finally { setPending(false); }
  };

  if (loading) return null;

  return <section className={styles.authSection}><div className={styles.authContainer}>
    <div className={styles.heading}>
      <h1>Please verify your email</h1>
      <p>{customer ? <>We sent a verification link to <strong>{customer.email}</strong>. Open it to activate ordering on your account.</> : "Sign in to receive a verification link."}</p>
    </div>
    {customer && emailUnverified && <button type="button" className={styles.submitButton} onClick={resend} disabled={pending}>{pending ? "Sending…" : "Resend email"}</button>}
    <Link className={`${styles.linkButton} ${customer && emailUnverified ? styles.linkButtonSecondary : ""}`} href={customer ? returnTo : "/auth"}>{customer ? "Continue shopping" : "Go to sign in"}</Link>
  </div></section>;
}
