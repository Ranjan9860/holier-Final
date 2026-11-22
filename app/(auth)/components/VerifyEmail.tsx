"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import styles from "./AuthForm.module.css";

type Status = "verifying" | "verified" | "failed";

export default function VerifyEmail({ id, expires, signature }: { id: string; expires: string; signature: string }) {
  const { verifyEmail } = useAuth();
  const [status, setStatus] = useState<Status>(id && expires && signature ? "verifying" : "failed");
  const [message, setMessage] = useState(id && expires && signature ? "" : "This verification link is incomplete.");
  const started = useRef(false);

  useEffect(() => {
    if (started.current || !id || !expires || !signature) return;
    started.current = true;
    verifyEmail({ id, expires, signature })
      .then((result) => { setMessage(result); setStatus("verified"); })
      .catch((reason) => { setMessage(reason instanceof Error ? reason.message : "Verification failed."); setStatus("failed"); });
  }, [id, expires, signature, verifyEmail]);

  return <section className={styles.authSection}><div className={styles.authContainer}>
    <div className={styles.heading}>
      <h1>{status === "verified" ? "Email verified" : status === "failed" ? "Verification failed" : "Verifying your email…"}</h1>
      {message && <p role={status === "failed" ? "alert" : "status"}>{message}</p>}
    </div>
    {status === "verified" && <Link className={styles.linkButton} href="/">Continue shopping</Link>}
    {status === "failed" && <p>Sign in and use “Resend email” in the notice at the top of the page to get a new link.</p>}
  </div></section>;
}
