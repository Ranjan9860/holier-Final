"use client";

import { STORAGE_KEY } from "@/constants/storage-key";
import EmptyState from "@/components/ui/shared/EmptyState";
import { EMPTY_STATE } from "@/constants/empty-state";
import { submitEsewaPayment, type EsewaPayment } from "@/lib/esewa";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-toastify";
import PageLoader from "@/components/PageLoader";
import AddressModal, { type Address, type ShippingLocation } from "@/app/(protected)/account/components/AddressModal";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { storefrontRequest } from "@/lib/api/client";
import { FormSubmissionErrorMessage } from "@/constants/form-error-message";
import { guestCheckoutSchema, type GuestCheckoutValues } from "@/schema/address";
import ENDPOINT from "@/services/endpoints";
import { applyServerErrors } from "@/utils/form";
import { maskPhone } from "@/lib/format";
import styles from "./Checkout.module.css";

type PaymentMethod = { id: string; payment_mode_name: string; payment_type: string };
type OrderResult = { data: { id: string; order_number: string; guest_access_token?: string; payment?: EsewaPayment } };
type AddressTarget = "shipping" | "billing";
type BuyNowItem = { productId: string; variantId?: string; quantity: number; title: string; image?: string; unitPrice: number; subtotal?: number; discountAmount?: number; taxAmount?: number; lineTotal: number };

function readBuyNow(): BuyNowItem | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(STORAGE_KEY.BUY_NOW);
  if (!raw) return null;
  sessionStorage.removeItem(STORAGE_KEY.BUY_NOW);
  try { return JSON.parse(raw); } catch { return null; }
}

export default function Checkout() {
  const { customer, emailUnverified } = useAuth();
  const { cart, summary, loading: cartLoading, refreshCart } = useCart();
  const router = useRouter();
  const [buyNow] = useState<BuyNowItem | null>(readBuyNow);
  const [payments, setPayments] = useState<PaymentMethod[]>([]);
  const [locations, setLocations] = useState<ShippingLocation[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [paymentId, setPaymentId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [billingId, setBillingId] = useState("");
  const [shippingId, setShippingId] = useState("");
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [picker, setPicker] = useState<AddressTarget | null>(null);
  const [addingAddress, setAddingAddress] = useState(false);
  const [pending, setPending] = useState(false);
  const { register, handleSubmit, setError, formState: { errors } } = useForm<GuestCheckoutValues>({
    resolver: zodResolver(guestCheckoutSchema),
    defaultValues: { name: "", email: "", phone: "", address: "", landmark: "" },
  });
  const fieldError = (name: keyof GuestCheckoutValues) => errors[name]?.message;

  const loadAddresses = useCallback(async () => {
    const payload = await storefrontRequest<{ data: Address[] }>(ENDPOINT.CUSTOMER.ADDRESSES);
    setAddresses(payload.data);
    setShippingId((current) => current || payload.data.find((item) => item.shipping_default)?.id || payload.data[0]?.id || "");
    setBillingId((current) => current || payload.data.find((item) => item.billing_default)?.id || payload.data[0]?.id || "");
  }, []);
  const loadOptions = useCallback(async () => {
    const [paymentPayload, locationPayload] = await Promise.all([
      storefrontRequest<{ data: PaymentMethod[] }>(ENDPOINT.CUSTOMER.PAYMENT_METHODS),
      storefrontRequest<{ data: ShippingLocation[] }>(ENDPOINT.SHIPPING.LOCATIONS),
    ]);
    setPayments(paymentPayload.data); setLocations(locationPayload.data);
    setPaymentId((current) => current || paymentPayload.data[0]?.id || "");
    if (customer && !emailUnverified) await loadAddresses();
  }, [customer, emailUnverified, loadAddresses]);
  useEffect(() => {
    // Checkout choices come from tenant configuration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadOptions()
      .catch((reason) => toast.error(reason instanceof Error ? reason.message : "Unable to load checkout."))
      .finally(() => setOptionsLoading(false));
  }, [loadOptions]);

  const selectAddress = (address: Address, target: AddressTarget) => {
    if (target === "shipping") {
      setShippingId(address.id);
      if (sameAsShipping) setBillingId(address.id);
    } else {
      setBillingId(address.id);
    }
    setPicker(null);
  };

  const submit = async (form?: GuestCheckoutValues) => {
    if (pending) return;
    setPending(true);
    try {
      let cartId: string | undefined;
      if (!buyNow) {
        const latest = await refreshCart();
        cartId = latest.cartId;
        if (!latest.cart.length) throw new Error("Your cart is empty.");
        const unavailable = latest.cart.find((item) => !item.inStock);
        if (unavailable) throw new Error(`${unavailable.title} is no longer available in the requested quantity.`);
      }
      let path: string = ENDPOINT.ORDERS.CREATE;
      let tokenKind: "cart" | undefined;
      let body: Record<string, unknown> = { payment_method_id: paymentId };
      if (customer) {
        body = { ...body, cart_id: cartId, billing_address_id: sameAsShipping ? shippingId : billingId, shipping_address_id: shippingId };
      } else {
        const location = locations.find((item) => item.id === locationId);
        if (!location) throw new Error("Choose a shipping location.");
        const address = { addresses: [{ province_id: location.province.id, district_id: location.district?.id || null, area_code: location.area_code, address: form?.address, landmark: form?.landmark }] };
        body = { ...body, name: form?.name, email: form?.email, phone: form?.phone, billing_address: address, shipping_address: address };
        path = ENDPOINT.ORDERS.GUEST_CREATE;
        tokenKind = buyNow ? undefined : "cart";
      }
      // Buy Now bypasses the cart entirely — order this single item instead of whatever's in the cart.
      if (buyNow) body = { ...body, items: [{ product_id: buyNow.productId, variant_id: buyNow.variantId, quantity: buyNow.quantity }] };
      const result = await storefrontRequest<OrderResult>(path, { method: "POST", body: JSON.stringify(body) }, tokenKind);
      if (customer) {
        await refreshCart();
        if (!submitEsewaPayment(result.data.payment)) router.push(`/order/${result.data.id}`);
      }
      else {
        localStorage.removeItem(STORAGE_KEY.CART_TOKEN);
        await refreshCart();
        if (!submitEsewaPayment(result.data.payment)) router.push(`/order/guest/${result.data.order_number}?guest_access_token=${encodeURIComponent(result.data.guest_access_token || "")}`);
      }
    } catch (reason) {
      toast.error(applyServerErrors(reason, setError, ["name", "email", "phone", "address", "landmark"], "Order submission failed."));
      setPending(false);
    }
  };

  if (cartLoading && cart.length === 0 && !buyNow) return <PageLoader />;
  if (!cart.length && !buyNow) return <section className={styles.checkoutSection}><EmptyState {...EMPTY_STATE.CHECKOUT} actionLabel="Continue shopping" actionHref="/shop" /></section>;
  if (optionsLoading) return <PageLoader />;

  const savedLocation = addresses.find((address) => address.id === shippingId)?.addresses?.[0];
  const location = customer
    ? locations.find((item) => item.province.id === savedLocation?.province_id && (item.district?.id || null) === (savedLocation?.district_id || null) && item.area_code === (savedLocation?.area_code || null))
    : locations.find((item) => item.id === locationId);
  const shippingCharge = Number(location?.charge || 0);
  const shippingAddress = addresses.find((item) => item.id === shippingId);
  const billingAddress = addresses.find((item) => item.id === billingId);
  const pickerTarget = picker;

  // Buy Now uses the backend product price pair captured when the customer chose the item.
  const orderItems = buyNow ? [{ id: "buy-now", title: buyNow.title, quantity: buyNow.quantity, lineTotal: buyNow.lineTotal }] : cart;
  const orderSubtotal = buyNow ? buyNow.subtotal ?? buyNow.lineTotal : summary.subtotal;
  const orderDiscount = buyNow ? buyNow.discountAmount ?? 0 : summary.discountAmount;
  const orderTax = buyNow ? buyNow.taxAmount ?? 0 : summary.taxAmount;
  const orderTotal = buyNow ? buyNow.lineTotal : summary.total;

  return <section className={styles.checkoutSection}><div className={styles.checkoutContainer}><div className={styles.pageHeading}><h1>Checkout</h1></div>
    <form onSubmit={customer ? (event) => { event.preventDefault(); void submit(); } : handleSubmit(submit, () => toast.error(FormSubmissionErrorMessage))} noValidate><div className={styles.checkoutGrid}><div className={styles.billingSection}>
      {customer ? <div className={styles.sectionBlock}><div className={styles.sectionHeading}><h2>Delivery address</h2></div>
        {addresses.length === 0 ? <div className={styles.addressEmpty}>
          <p>No saved addresses yet.</p>
          <button type="button" className={styles.secondaryButton} onClick={() => setAddingAddress(true)}>Add address</button>
        </div> : <>
          <label className={styles.checkboxRow}>
            <input type="checkbox" checked={sameAsShipping} onChange={(event) => { const checked = event.target.checked; setSameAsShipping(checked); if (checked) setBillingId(shippingId); }} />
            Billing address same as shipping
          </label>
          <div className={styles.addressCardsGrid}>
            <AddressSummary title="Shipping address" address={shippingAddress} onChange={() => setPicker("shipping")} />
            {!sameAsShipping && <AddressSummary title="Billing address" address={billingAddress} onChange={() => setPicker("billing")} />}
          </div>
        </>}
      </div> : <div className={styles.sectionBlock}><div className={styles.sectionHeading}><h2>Contact and delivery</h2></div><div className={styles.formGrid}>
        <div className={`${styles.formGroup} ${styles.fullWidth}`}><label htmlFor="name">Name</label><input id="name" {...register("name")} className={fieldError("name") ? styles.invalid : undefined} />{fieldError("name") && <span className={styles.errorText}>{fieldError("name")}</span>}</div>
        <div className={`${styles.formGroup} ${styles.fullWidth}`}><label htmlFor="email">Email</label><input id="email" type="email" {...register("email")} className={fieldError("email") ? styles.invalid : undefined} />{fieldError("email") && <span className={styles.errorText}>{fieldError("email")}</span>}</div>
        <div className={`${styles.formGroup} ${styles.fullWidth}`}><label htmlFor="phone">Phone</label><input id="phone" {...register("phone", { onChange: (event) => { event.target.value = maskPhone(event.target.value); } })} inputMode="numeric" maxLength={10} className={fieldError("phone") ? styles.invalid : undefined} />{fieldError("phone") && <span className={styles.errorText}>{fieldError("phone")}</span>}</div>
        <div className={`${styles.formGroup} ${styles.fullWidth}`}><label htmlFor="location">Delivery location</label><select id="location" value={locationId} onChange={(event) => setLocationId(event.target.value)} required><option value="" disabled>Select a delivery location</option>{locations.map((item) => <option key={item.id} value={item.id}>{item.province.name} — {item.name}</option>)}</select></div>
        <div className={`${styles.formGroup} ${styles.fullWidth}`}><label htmlFor="address">Street address</label><textarea id="address" rows={4} {...register("address")} className={fieldError("address") ? styles.invalid : undefined} />{fieldError("address") && <span className={styles.errorText}>{fieldError("address")}</span>}</div>
        <div className={`${styles.formGroup} ${styles.fullWidth}`}><label htmlFor="landmark">Landmark</label><input id="landmark" {...register("landmark")} className={fieldError("landmark") ? styles.invalid : undefined} />{fieldError("landmark") && <span className={styles.errorText}>{fieldError("landmark")}</span>}</div>
      </div></div>}
    </div><div className={styles.orderSection}><div className={styles.orderBox}><div className={styles.orderHeading}><h2>Your order</h2></div>
      <div className={styles.orderProducts}>{orderItems.map((item) => <div key={item.id} className={styles.orderProduct}><div className={styles.productName}><span>{item.title}</span><span className={styles.quantity}>× {item.quantity}</span></div><span className={styles.productSubtotal}>Rs. {item.lineTotal.toLocaleString()}</span></div>)}</div>
      <div className={styles.totalArea}><div className={styles.totalRow}><span>Subtotal (excl. VAT)</span><strong>Rs. {orderSubtotal.toLocaleString()}</strong></div>{orderDiscount > 0 && <div className={styles.totalRow}><span>Discount</span><strong>- Rs. {orderDiscount.toLocaleString()}</strong></div>}<div className={styles.totalRow}><span>VAT</span><strong>Rs. {orderTax.toLocaleString()}</strong></div><div className={styles.totalRow}><span>Shipment</span><strong>Rs. {shippingCharge.toLocaleString()}</strong></div><div className={styles.grandTotal}><span>Total</span><strong>Rs. {(orderTotal + shippingCharge).toLocaleString()}</strong></div></div>
    </div><div className={styles.paymentBox}><div className={styles.orderHeading}><h2>Payment method</h2></div>
      <div className={styles.paymentGrid}>{payments.map((payment) => <button key={payment.id} type="button" className={`${styles.paymentOption} ${paymentId === payment.id ? styles.activePayment : ""}`} onClick={() => setPaymentId(payment.id)}>{payment.payment_mode_name}</button>)}</div>
      {emailUnverified && <p role="alert" className={styles.errorText}>Verify your email to place your order. We sent a link to {customer?.email}.</p>}
      <button type="submit" className={styles.placeOrderButton} disabled={pending || emailUnverified || !paymentId || (customer ? !shippingId || (!sameAsShipping && !billingId) : !locationId)}>{pending ? "Placing order…" : "Place Order"}</button>
    </div></div></div></form>
    {pickerTarget && <dialog className={styles.modal} aria-labelledby="address-picker-title" ref={(el) => { if (el && !el.open) { el.showModal(); el.querySelector<HTMLElement>("[class*=addressOption]")?.focus(); } }} onClose={() => setPicker(null)} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className={styles.modalHeading}><h3 id="address-picker-title">Choose {pickerTarget} address</h3><button type="button" className={styles.modalClose} aria-label="Close" onClick={(event) => event.currentTarget.closest("dialog")?.close()}>×</button></div>
      <div className={styles.addressList}>{addresses.map((address) => <button type="button" key={address.id} className={styles.addressOption} onClick={() => selectAddress(address, pickerTarget)}>
        <span className={styles.addressName}>{address.label || address.name}</span>
        <span>{address.name} · {address.phone}</span>
        <span>{address.full_address}</span>
      </button>)}</div>
      <button type="button" className={styles.secondaryButton} onClick={() => { setPicker(null); setAddingAddress(true); }}>Add new address</button>
    </dialog>}
    {addingAddress && <AddressModal editing="new" locations={locations} defaultName={customer?.name} defaultPhone={customer?.phone || ""} onClose={() => setAddingAddress(false)} onSaved={loadAddresses} />}
  </div></section>;
}

function AddressSummary({ title, address, onChange }: { title: string; address?: Address; onChange: () => void }) {
  return <div className={styles.addressSummary}>
    <div className={styles.addressSummaryHeading}><h3>{title}</h3><button type="button" className={styles.secondaryButton} onClick={onChange}>Change</button></div>
    {address ? <div className={styles.addressDetails}>
      <span>{address.name} · {address.phone}</span>
      <span>{address.full_address}</span>
    </div> : <p>Select an address.</p>}
  </div>;
}
