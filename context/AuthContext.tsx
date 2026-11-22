"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { storefrontRequest } from "@/lib/api/client";
import ENDPOINT from "@/services/endpoints";
import { STORAGE_KEY } from "@/constants/storage-key";

export type Customer = { id: string; name: string; email: string; phone?: string | null; image?: string | null; gender?: string | null; email_verified_at?: string | null };
type Credentials = { email: string; password: string; remember_me?: boolean };
type AuthContextType = {
  customer: Customer | null; loading: boolean; notice: string; emailUnverified: boolean;
  login: (credentials: Credentials) => Promise<void>;
  register: (details: Credentials & { name: string }) => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (details: { token: string; email: string; password: string; password_confirmation: string }) => Promise<string>;
  socialLogin: (provider: "google") => Promise<void>;
  exchangeSocialCode: (code: string) => Promise<void>;
  refreshCustomer: () => Promise<void>;
  verifyEmail: (details: { id: string; expires: string; signature: string }) => Promise<string>;
  resendVerification: () => Promise<string>;
};
const AuthContext = createContext<AuthContextType | undefined>(undefined);
const AUTH_MARKER = STORAGE_KEY.AUTH_MARKER;

function customerFrom(payload: { customer?: Customer | { data: Customer }; data?: Customer }): Customer {
  const customer = payload.customer && "data" in payload.customer ? payload.customer.data : payload.customer;
  if (!customer && !payload.data) throw new Error("Customer data missing from response.");
  return (customer || payload.data) as Customer;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const refreshCustomer = useCallback(async () => {
    try {
      const payload = await storefrontRequest<{ data: Customer }>(ENDPOINT.CUSTOMER.PROFILE);
      setCustomer(customerFrom(payload));
    } catch {
      localStorage.removeItem(AUTH_MARKER);
      setCustomer(null);
    }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- local storage is the persisted session hint.
    if (localStorage.getItem(AUTH_MARKER)) refreshCustomer();
    else setLoading(false);
  }, [refreshCustomer]);

  const mergeGuestState = async () => {
    const jobs: Array<{ key: string; request: Promise<unknown> }> = [];
    if (localStorage.getItem(STORAGE_KEY.CART_TOKEN)) jobs.push({ key: STORAGE_KEY.CART_TOKEN, request: storefrontRequest(ENDPOINT.CART.MERGE, { method: "POST" }, "cart") });
    if (localStorage.getItem(STORAGE_KEY.WISHLIST_TOKEN)) jobs.push({ key: STORAGE_KEY.WISHLIST_TOKEN, request: storefrontRequest(ENDPOINT.WISHLIST.MERGE, { method: "POST" }, "wishlist") });
    const results = await Promise.allSettled(jobs.map((job) => job.request));
    results.forEach((result, index) => { if (result.status === "fulfilled") localStorage.removeItem(jobs[index].key); });
    const failures = results.filter((result): result is PromiseRejectedResult => result.status === "rejected");
    setNotice(failures.map((result) => result.reason instanceof Error ? result.reason.message : "Guest data could not be merged.").join(" "));
    window.dispatchEvent(new Event("holier-auth-changed"));
  };
  const acceptAuth = async (payload: { customer?: Customer | { data: Customer }; data?: Customer }) => {
    setCustomer(customerFrom(payload));
    localStorage.setItem(AUTH_MARKER, "1");
    const authenticated = await storefrontRequest<{ data: Customer }>(ENDPOINT.CUSTOMER.PROFILE);
    setCustomer(customerFrom(authenticated));
    await mergeGuestState();
  };
  const login = async (credentials: Credentials) => acceptAuth(await storefrontRequest(ENDPOINT.AUTH.LOGIN, { method: "POST", body: JSON.stringify(credentials) }));
  const register = async (details: Credentials & { name: string }) => acceptAuth(await storefrontRequest(ENDPOINT.AUTH.REGISTER, { method: "POST", body: JSON.stringify(details) }));
  const logout = async () => {
    await storefrontRequest(ENDPOINT.AUTH.LOGOUT, { method: "POST" });
    localStorage.removeItem(AUTH_MARKER);
    setCustomer(null); window.dispatchEvent(new Event("holier-auth-changed"));
  };
  const forgotPassword = async (email: string) => { await storefrontRequest(ENDPOINT.AUTH.FORGOT_PASSWORD, { method: "POST", body: JSON.stringify({ email }) }); };
  const resetPassword: AuthContextType["resetPassword"] = async (details) => (await storefrontRequest<{ message: string }>(ENDPOINT.AUTH.RESET_PASSWORD, { method: "POST", body: JSON.stringify(details) })).message;
  const socialLogin = async (provider: "google") => {
    const width = 520;
    const height = 650;
    const popup = window.open("", "holier-google-auth", `popup=yes,width=${width},height=${height},left=${Math.max(0, window.screenX + (window.outerWidth - width) / 2)},top=${Math.max(0, window.screenY + (window.outerHeight - height) / 2)}`);
    if (!popup) throw new Error("Allow pop-ups to continue with Google.");
    try {
      const { redirect_url } = await storefrontRequest<{ redirect_url: string }>(ENDPOINT.AUTH.SOCIAL_REDIRECT(provider));
      popup.location.assign(redirect_url);
      popup.focus();
    } catch (error) {
      popup.close();
      throw error;
    }
  };
  const exchangeSocialCode = async (code: string) => acceptAuth(await storefrontRequest(ENDPOINT.AUTH.SOCIAL_EXCHANGE, { method: "POST", body: JSON.stringify({ code }) }));

  const verifyEmail: AuthContextType["verifyEmail"] = async (details) => {
    const { message } = await storefrontRequest<{ message: string }>(ENDPOINT.AUTH.VERIFY_EMAIL, { method: "POST", body: JSON.stringify(details) });
    if (localStorage.getItem(AUTH_MARKER)) await refreshCustomer();
    return message;
  };
  const resendVerification = async () => (await storefrontRequest<{ message: string }>(ENDPOINT.AUTH.RESEND_VERIFICATION, { method: "POST" })).message;
  const emailUnverified = customer?.email_verified_at === null;

  return <AuthContext.Provider value={{ customer, loading, notice, emailUnverified, login, register, logout, forgotPassword, resetPassword, socialLogin, exchangeSocialCode, refreshCustomer, verifyEmail, resendVerification }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
