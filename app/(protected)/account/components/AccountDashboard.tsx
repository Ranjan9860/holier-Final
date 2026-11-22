"use client";

import Link from "next/link";
import { formatDate } from "@/utils/date";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { useAuth } from "@/context/AuthContext";
import { EMPTY_STATE } from "@/constants/empty-state";
import { FormSubmissionErrorMessage } from "@/constants/form-error-message";
import { HTTP_METHOD } from "@/constants/http-method";
import { QUERY_KEY } from "@/constants/query-key";
import { useGlobalMutation } from "@/hooks/api/useGlobalMutation";
import { useGlobalQuery } from "@/hooks/api/useGlobalQuery";
import { maskPhone } from "@/lib/format";
import { changePasswordSchema, type ChangePasswordValues } from "@/schema/auth";
import { profileSchema, type ProfileValues } from "@/schema/profile";
import ENDPOINT from "@/services/endpoints";
import { applyServerErrors } from "@/utils/form";
import EmptyState from "@/components/ui/shared/EmptyState";
import ListPagination from "@/components/ui/shared/ListPagination";
import AddressModal, { type Address, type ShippingLocation } from "./AddressModal";
import PageLoader from "@/components/PageLoader";
import styles from "./AccountDashboard.module.css";

type Order = { id: string; order_number: string; delivery_status?: string; order_date: string; total_amount: number };
type OrdersPage = { data: Order[]; meta?: { current_page?: number; last_page?: number } };
type Tab = "profile" | "addresses" | "orders" | "security";

export default function AccountDashboard({ initialTab = "profile" }: { initialTab?: Tab }) {
  const { customer, loading, notice, emailUnverified, refreshCustomer } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [editingAddress, setEditingAddress] = useState<Address | "new" | null>(null);
  const [page, setPage] = useState(1);
  const enabled = Boolean(customer) && !emailUnverified;

  const addressesQuery = useGlobalQuery<{ data: Address[] }>({ queryKey: [QUERY_KEY.ADDRESSES], url: ENDPOINT.CUSTOMER.ADDRESSES, enabled });
  const locationsQuery = useGlobalQuery<{ data: ShippingLocation[] }>({ queryKey: [QUERY_KEY.SHIPPING_LOCATIONS], url: ENDPOINT.SHIPPING.LOCATIONS, enabled });
  const ordersQuery = useGlobalQuery<OrdersPage>({
    queryKey: [QUERY_KEY.ORDERS, page],
    url: ENDPOINT.ORDERS.LIST({ page }),
    enabled,
    keepPrevious: true,
  });
  const addresses = addressesQuery.data?.data ?? [];
  const locations = locationsQuery.data?.data ?? [];
  const orders = ordersQuery.data?.data ?? [];
  const lastPage = ordersQuery.data?.meta?.last_page || 1;
  const currentPage = ordersQuery.data?.meta?.current_page || page;
  const loadError = addressesQuery.error || locationsQuery.error || ordersQuery.error;
  const loadAddresses = () => queryClient.invalidateQueries({ queryKey: [QUERY_KEY.ADDRESSES] });

  useEffect(() => {
    if (loadError) toast.error(loadError.message || "Unable to load account.");
  }, [loadError]);

  useEffect(() => {
    if (!loading && !customer) router.replace("/auth?returnTo=%2Faccount");
  }, [customer, loading, router]);

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    values: { name: customer?.name ?? "", email: customer?.email ?? "", phone: customer?.phone ?? "", gender: customer?.gender ?? "", image: undefined },
  });
  const passwordForm = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current_password: "", new_password: "", new_password_confirmation: "" },
  });
  const profileMutation = useGlobalMutation<unknown, Error, FormData>({ method: HTTP_METHOD.POST, url: ENDPOINT.CUSTOMER.PROFILE });
  const passwordMutation = useGlobalMutation<{ message: string }, Error, ChangePasswordValues>({ method: HTTP_METHOD.POST, url: ENDPOINT.CUSTOMER.CHANGE_PASSWORD });
  const deleteMutation = useGlobalMutation<unknown, Error, void>({ method: HTTP_METHOD.DELETE, url: ENDPOINT.CUSTOMER.PROFILE, getBody: () => undefined });
  const deleteAddress = useGlobalMutation<unknown, Error, string>({ method: HTTP_METHOD.DELETE, url: (addressId) => ENDPOINT.CUSTOMER.ADDRESS(addressId), getBody: () => undefined });
  const pending = profileMutation.isPending || passwordMutation.isPending || deleteMutation.isPending;
  const invalid = () => toast.error(FormSubmissionErrorMessage);

  if (loading) return <PageLoader />;
  if (!customer) return null;

  const submitProfile = async (values: ProfileValues) => {
    const profile = new FormData();
    (["name", "email", "phone", "gender"] as const).forEach((field) => {
      if (values[field] !== (customer[field] ?? "")) profile.append(field, values[field]);
    });
    const image = values.image?.[0];
    if (image?.size) profile.append("image", image);
    if (![...profile].length) return toast.info("No profile changes to save.");
    try {
      await profileMutation.mutateAsync(profile);
      await refreshCustomer(); toast.success("Profile updated.");
    } catch (reason) { toast.error(applyServerErrors(reason, profileForm.setError, ["name", "email", "phone", "gender", "image"], "Profile update failed.")); }
  };
  const changePassword = async (values: ChangePasswordValues) => {
    try {
      const result = await passwordMutation.mutateAsync(values);
      toast.success(result.message); passwordForm.reset();
    } catch (reason) { toast.error(applyServerErrors(reason, passwordForm.setError, ["current_password", "new_password", "new_password_confirmation"], "Password change failed.")); }
  };
  const deleteAccount = async () => {
    if (!confirm("Permanently delete your account? This cannot be undone.")) return;
    try {
      await deleteMutation.mutateAsync();
      router.push("/auth");
    } catch (reason) { toast.error(reason instanceof Error ? reason.message : "Account deletion failed."); }
  };
  const profileErrors = profileForm.formState.errors;
  const passwordErrors = passwordForm.formState.errors;
  return <main className={styles.dashboard}>
    <div className="container">
      <header className={styles.header}>
        <h1>My Account</h1>
        <div className={styles.headerMeta}><span>{customer.name} · {customer.email}</span></div>
      </header>
      <nav className={styles.nav} aria-label="Account sections">
        {(["profile", "addresses", "orders", "security"] as Tab[]).map((item) => <button type="button" key={item} className={`${styles.navButton} ${tab === item ? styles.activeTab : ""}`} onClick={() => { setTab(item); }} aria-pressed={tab === item}>{item}</button>)}
      </nav>
      {notice && <p role="alert" className={styles.notice}>{notice}</p>}

      {tab === "profile" && <section className={styles.section}><h2>Profile</h2><form onSubmit={profileForm.handleSubmit(submitProfile, invalid)} noValidate className={styles.formGrid}>
        <div className={`${styles.profileImage} ${styles.fullWidth}`}>
          {customer.image
            ? <Image src={customer.image} alt={`${customer.name}'s profile`} width={96} height={96} unoptimized />
            : <span aria-hidden="true">{customer.name.charAt(0).toUpperCase()}</span>}
          <label className={styles.formGroup}>Profile picture<input type="file" accept="image/jpeg,image/png,image/gif,image/webp" {...profileForm.register("image")} className={profileErrors.image ? styles.invalid : undefined} />{profileErrors.image && <span className={styles.errorText}>{String(profileErrors.image.message)}</span>}</label>
        </div>
        <label className={styles.formGroup}>Name<input {...profileForm.register("name")} className={profileErrors.name ? styles.invalid : undefined} />{profileErrors.name && <span className={styles.errorText}>{profileErrors.name.message}</span>}</label>
        <label className={styles.formGroup}>Email<input type="email" {...profileForm.register("email")} className={profileErrors.email ? styles.invalid : undefined} />{profileErrors.email && <span className={styles.errorText}>{profileErrors.email.message}</span>}</label>
        <label className={styles.formGroup}>Phone<input {...profileForm.register("phone", { onChange: (event) => { event.target.value = maskPhone(event.target.value); } })} inputMode="numeric" maxLength={10} className={profileErrors.phone ? styles.invalid : undefined} />{profileErrors.phone && <span className={styles.errorText}>{profileErrors.phone.message}</span>}</label>
        <label className={styles.formGroup}>Gender<select {...profileForm.register("gender")} className={profileErrors.gender ? styles.invalid : undefined}><option value="">Not specified</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select>{profileErrors.gender && <span className={styles.errorText}>{profileErrors.gender.message}</span>}</label>
        <div className={`${styles.actions} ${styles.fullWidth}`}><button className={styles.primaryButton} disabled={pending}>Save profile</button></div>
      </form></section>}

      {emailUnverified && (tab === "addresses" || tab === "orders") && <section className={styles.section}><p role="status" className={styles.notice}>Verify your email to view your {tab}.</p></section>}

      {tab === "addresses" && !emailUnverified && <section className={styles.section}>
        <div className={styles.sectionHeading}><h2>Addresses</h2><button type="button" className={styles.secondaryButton} onClick={() => setEditingAddress("new")}>Add address</button></div>
        {addresses.length === 0 ? <EmptyState {...EMPTY_STATE.ADDRESSES} actionLabel="Add address" action={<button type="button" className={styles.secondaryButton} onClick={() => setEditingAddress("new")}>Add address</button>} /> : <div className={styles.addressGrid}>{addresses.map((address) => <article key={address.id} className={styles.addressCard}>
          <h3>{address.label || "Address"}</h3><p>{address.name} · {address.phone}</p><p>{address.addresses?.[0]?.address}{address.addresses?.[0]?.landmark ? `, ${address.addresses[0].landmark}` : ""}</p>
          <div className={styles.addressBadges}>{address.billing_default && <span className={styles.badge}>Default billing</span>}{address.shipping_default && <span className={styles.badge}>Default shipping</span>}</div>
          <div className={styles.addressActions}>
            <button type="button" onClick={() => setEditingAddress(address)}>Edit</button>
            <button type="button" disabled={deleteAddress.isPending} onClick={async () => { try { await deleteAddress.mutateAsync(address.id); await loadAddresses(); } catch (reason) { toast.error(reason instanceof Error ? reason.message : "Unable to delete address."); } }}>Delete</button>
          </div>
        </article>)}</div>}
        {editingAddress && <AddressModal editing={editingAddress} locations={locations} defaultName={customer.name} defaultPhone={customer.phone || ""} onClose={() => setEditingAddress(null)} onSaved={loadAddresses} />}
      </section>}

      {tab === "orders" && !emailUnverified && <section className={styles.section}><div className={styles.sectionHeading}><div><span className="eyebrow">Purchase history</span><h2>Orders</h2></div><span className={styles.orderCount}>{orders.length} shown</span></div>
        {orders.length === 0 ? <EmptyState {...EMPTY_STATE.ORDERS} actionLabel="Start shopping" actionHref="/shop" /> : <div className={styles.orderList}>{orders.map((order) => <Link href={`/order/${order.id}`} key={order.id} className={styles.orderRow}>
          <div className={styles.orderIdentity}><span>Order</span><strong>{order.order_number}</strong></div>
          <div className={styles.orderFact}><span>Placed</span><time dateTime={order.order_date}>{formatDate(order.order_date)}</time></div>
          <div className={styles.orderFact}><span>Delivery</span><strong>{order.delivery_status || "pending"}</strong></div>
          <div className={`${styles.orderFact} ${styles.orderTotal}`}><span>Total</span><strong>Rs. {Number(order.total_amount).toLocaleString()}</strong></div>
          <span className={styles.orderArrow} aria-hidden="true">→</span>
        </Link>)}</div>}
        <ListPagination page={currentPage} total={lastPage} onChange={setPage} disabled={ordersQuery.isFetching} />
      </section>}

      {tab === "security" && <section className={styles.section}><h2>Security</h2>
        <form onSubmit={passwordForm.handleSubmit(changePassword, invalid)} noValidate className={styles.formGrid}>
          <label className={styles.formGroup}>Current password<input type="password" {...passwordForm.register("current_password")} className={passwordErrors.current_password ? styles.invalid : undefined} />{passwordErrors.current_password && <span className={styles.errorText}>{passwordErrors.current_password.message}</span>}</label>
          <label className={styles.formGroup}>New password<input type="password" {...passwordForm.register("new_password")} className={passwordErrors.new_password ? styles.invalid : undefined} />{passwordErrors.new_password && <span className={styles.errorText}>{passwordErrors.new_password.message}</span>}</label>
          <label className={styles.formGroup}>Confirm new password<input type="password" {...passwordForm.register("new_password_confirmation")} className={passwordErrors.new_password_confirmation ? styles.invalid : undefined} />{passwordErrors.new_password_confirmation && <span className={styles.errorText}>{passwordErrors.new_password_confirmation.message}</span>}</label>
          <div className={`${styles.actions} ${styles.fullWidth}`}><button className={styles.primaryButton} disabled={pending}>Change password</button></div>
        </form>
        <div className={styles.dangerZone}>
          <div><h2>Delete account</h2><p>Permanently remove your account and all its data.</p></div>
          <button type="button" className={`${styles.primaryButton} ${styles.dangerButton}`} disabled={pending} onClick={deleteAccount}>Delete account</button>
        </div>
      </section>}
    </div>
  </main>;
}
