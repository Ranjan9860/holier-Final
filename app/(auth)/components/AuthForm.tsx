"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Mail } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { useAuth } from "@/context/AuthContext";
import { STORAGE_KEY } from "@/constants/storage-key";
import { FormSubmissionErrorMessage } from "@/constants/form-error-message";
import { forgotPasswordSchema, loginSchema, registerSchema, type AuthFormValues } from "@/schema/auth";
import { applyServerErrors } from "@/utils/form";

import styles from "./AuthForm.module.css";

export default function AuthForm({ returnTo }: { returnTo: string }) {
  const [isLogin, setIsLogin] = useState(true);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const loginRef = useRef(true);
  const resolver: Resolver<AuthFormValues> = (values, context, options) =>
    (zodResolver(loginRef.current ? loginSchema : registerSchema) as unknown as Resolver<AuthFormValues>)(values, context, options);
  const emptyValues: AuthFormValues = { firstName: "", lastName: "", email: "", password: "", confirmPassword: "" };
  const { register: field, handleSubmit, reset, setError, getValues, formState: { errors } } = useForm<AuthFormValues>({
    resolver,
    defaultValues: emptyValues,
  });
  const fieldError = (name: keyof AuthFormValues) => errors[name]?.message;
  const { login, register, forgotPassword, socialLogin, refreshCustomer } =
    useAuth();

  useEffect(() => {
    const completeSocialLogin = (event: MessageEvent) => {
      if (
        event.origin !== window.location.origin ||
        event.data?.type !== "holier-social-auth-success"
      )
        return;
      refreshCustomer()
        .then(() => {
          window.dispatchEvent(new Event("holier-auth-changed"));
          sessionStorage.removeItem(STORAGE_KEY.AUTH_RETURN_TO);
          router.replace(returnTo);
        })
        .catch((reason) =>
          toast.error(
            reason instanceof Error ? reason.message : "Google login failed.",
          ),
        );
    };
    window.addEventListener("message", completeSocialLogin);
    return () => window.removeEventListener("message", completeSocialLogin);
  }, [refreshCustomer, returnTo, router]);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const onSubmit = async (values: AuthFormValues) => {
    setPending(true);
    try {
      if (isLogin) await login({ email: values.email, password: values.password });
      else
        await register({
          name: `${values.firstName} ${values.lastName}`.trim(),
          email: values.email,
          password: values.password,
        });
      router.replace(isLogin ? returnTo : `/verify-email/sent?returnTo=${encodeURIComponent(returnTo)}`);
    } catch (reason) {
      toast.error(
        applyServerErrors(reason, setError, ["email", "password", "firstName", "lastName"], "Authentication failed."),
      );
    } finally {
      setPending(false);
    }
  };

  const handleForgotPassword = async () => {
    const parsed = forgotPasswordSchema.safeParse({ email: getValues("email") });
    if (!parsed.success) {
      return setError("email", { type: "validate", message: getValues("email") ? parsed.error.issues[0].message : "Enter your email address first." });
    }
    setPending(true);
    try {
      await forgotPassword(parsed.data.email);
      toast.success(
        "If an account exists for this email, a password reset link has been sent.",
      );
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "Unable to send reset link.",
      );
    } finally {
      setPending(false);
    }
  };

  const switchMode = () => {
    loginRef.current = !isLogin;
    setIsLogin(!isLogin);
    reset(emptyValues);
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  return (
    <section className={styles.authSection}>
      <div className={styles.authContainer}>
        {/* Heading */}
        <div className={styles.heading}>
          <h1>{isLogin ? "Welcome Back" : "Create Account"}</h1>

          <p>
            {isLogin
              ? "Login to continue shopping with Holier."
              : "Create your Holier account and start shopping."}
          </p>
        </div>

        {/* Form */}
        {/* noValidate: defer to the backend's validation messages (shown via `errors`
            below) instead of the browser's native required/type=email popups. */}
        <form className={styles.authForm} onSubmit={handleSubmit(onSubmit, () => toast.error(FormSubmissionErrorMessage))} noValidate>
          {/* Name fields - Signup only */}
          {!isLogin && (
            <div className={styles.nameRow}>
              <div className={styles.inputGroup}>
                <label htmlFor="firstName">First Name</label>

                <input
                  className={`${styles.textInput} ${fieldError("firstName") ? styles.invalid : ""}`}
                  id="firstName"
                  type="text"
                  placeholder="First name"
                  {...field("firstName")}
                />

                {fieldError("firstName") && (
                  <span className={styles.errorText}>
                    {fieldError("firstName")}
                  </span>
                )}
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="lastName">Last Name</label>

                <input
                  className={`${styles.textInput} ${fieldError("lastName") ? styles.invalid : ""}`}
                  id="lastName"
                  type="text"
                  placeholder="Last name"
                  {...field("lastName")}
                />

                {fieldError("lastName") && (
                  <span className={styles.errorText}>
                    {fieldError("lastName")}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Email */}
          <div className={styles.inputGroup}>
            <label htmlFor="email">Email Address</label>

            <div
              className={`${styles.inputWrapper} ${fieldError("email") ? styles.invalid : ""}`}
            >
              <Mail size={18} />

              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                {...field("email")}
              />
            </div>

            {fieldError("email") && (
              <span className={styles.errorText}>{fieldError("email")}</span>
            )}
          </div>

          {/* Password */}
          <div className={styles.inputGroup}>
            <div className={styles.labelRow}>
              <label htmlFor="password">Password</label>

              {isLogin && (
                <button
                  type="button"
                  className={styles.forgotPassword}
                  onClick={handleForgotPassword}
                >
                  Forgot Password?
                </button>
              )}
            </div>

            <div
              className={`${styles.inputWrapper} ${fieldError("password") ? styles.invalid : ""}`}
            >
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                {...field("password")}
              />

              <button
                type="button"
                className={styles.passwordButton}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {fieldError("password") && (
              <span className={styles.errorText}>{fieldError("password")}</span>
            )}
          </div>

          {/* Confirm Password - Signup only */}
          {!isLogin && (
            <div className={styles.inputGroup}>
              <label htmlFor="confirmPassword">Confirm Password</label>

              <div
                className={`${styles.inputWrapper} ${fieldError("confirmPassword") ? styles.invalid : ""}`}
              >
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  {...field("confirmPassword")}
                />

                <button
                  type="button"
                  className={styles.passwordButton}
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>

              {fieldError("confirmPassword") && (
                <span className={styles.errorText}>
                  {fieldError("confirmPassword")}
                </span>
              )}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            className={styles.submitButton}
            disabled={pending}
          >
            {pending ? "Please wait…" : isLogin ? "Login" : "Create Account"}
          </button>
        </form>

        {/* Divider */}
        <div className={styles.divider}>
          <span />
          <p>OR</p>
          <span />
        </div>

        {/* Social Login */}
        <div className={styles.socialButtons}>
          <button
            type="button"
            className={styles.googleButton}
            onClick={() => {
              sessionStorage.setItem(STORAGE_KEY.AUTH_RETURN_TO, returnTo);
              socialLogin("google").catch((reason) =>
                toast.error(
                  reason instanceof Error
                    ? reason.message
                    : "Google login failed.",
                ),
              );
            }}
          >
            <Image src="/image/Google__G__logo.svg.webp" alt="" width={20} height={20} className={styles.googleIcon} />
            Continue with Google
          </button>
        </div>

        {/* Switch Login / Signup */}
        <div className={styles.switchMode}>
          <p>
            {isLogin ? "Don't have an account?" : "Already have an account?"}
          </p>

          <button type="button" onClick={switchMode}>
            {isLogin ? "Create Account" : "Login"}
          </button>
        </div>
      </div>
    </section>
  );
}
