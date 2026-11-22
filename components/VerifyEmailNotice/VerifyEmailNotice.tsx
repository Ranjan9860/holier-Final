"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { toast } from "react-toastify";
import { useAuth } from "@/context/AuthContext";
import styles from "./VerifyEmailNotice.module.css";

export default function VerifyEmailNotice() {
  const { customer, emailUnverified, resendVerification } = useAuth();
  const [pending, setPending] = useState(false);
  const pathname = usePathname();
  // Sign-in and verification screens already say this; showing it there would flash during the login redirect.
  if (!customer || !emailUnverified || /^\/(auth|verify-email)(\/|$)/.test(pathname)) return null;

  const resend = async () => {
    setPending(true);
    try { toast.success(await resendVerification()); }
    catch (reason) { toast.error(reason instanceof Error ? reason.message : "Unable to send the verification email."); }
    finally { setPending(false); }
  };

  return <div className={styles.notice} role="status">
    <p>Please verify <strong>{customer.email}</strong> to place orders.</p>
    <button type="button" onClick={resend} disabled={pending}>{pending ? "Sending…" : "Resend email"}</button>
  </div>;
}
