"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-toastify";
import { HTTP_METHOD } from "@/constants/http-method";
import { FormSubmissionErrorMessage } from "@/constants/form-error-message";
import { useGlobalMutation } from "@/hooks/api/useGlobalMutation";
import { maskPhone } from "@/lib/format";
import { addressSchema, type AddressValues } from "@/schema/address";
import ENDPOINT from "@/services/endpoints";
import { applyServerErrors } from "@/utils/form";
import styles from "./AccountDashboard.module.css";

export type AddressPart = { province_id?: string; district_id?: string | null; area_code?: string | null; address?: string; landmark?: string };
export type Address = { id: string; name: string; phone: string; label?: string; billing_default?: boolean; shipping_default?: boolean; full_address?: string; addresses?: AddressPart[] };
export type ShippingLocation = { id: string; province: { id: string; name: string }; district: { id: string; name: string } | null; area_code: string | null; name: string; charge: number };

/** Shared add/edit address modal — used by the Account addresses tab and Checkout. */
export default function AddressModal({ editing, locations, defaultName, defaultPhone, onClose, onSaved }: {
  editing: Address | "new";
  locations: ShippingLocation[];
  defaultName?: string;
  defaultPhone?: string;
  onClose: () => void;
  onSaved: () => Promise<unknown> | void;
}) {
  const current = editing === "new" ? undefined : editing;
  const part = current?.addresses?.[0];
  const locationId = locations.find((location) => location.province.id === part?.province_id && (location.district?.id || null) === (part?.district_id || null) && location.area_code === (part?.area_code || null))?.id;

  const { register, handleSubmit, setError, formState: { errors } } = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      name: current?.name || defaultName || "",
      phone: current?.phone || defaultPhone || "",
      label: current?.label || "home",
      location_id: locationId || "",
      address: part?.address || "",
      landmark: part?.landmark || "",
      billing_default: Boolean(current?.billing_default),
      shipping_default: current ? Boolean(current.shipping_default) : true,
    },
  });
  const fieldError = (name: keyof AddressValues) => errors[name]?.message;
  const save = useGlobalMutation<unknown, Error, Record<string, unknown>>({
    method: HTTP_METHOD.POST,
    url: editing === "new" ? ENDPOINT.CUSTOMER.ADDRESSES : ENDPOINT.CUSTOMER.ADDRESS(editing.id),
  });

  const submit = async (values: AddressValues) => {
    const location = locations.find((item) => item.id === values.location_id);
    if (!location) return setError("location_id", { message: "Choose a delivery location." });
    const payload = {
      name: values.name, phone: values.phone, label: values.label,
      billing_default: values.billing_default, shipping_default: values.shipping_default,
      address_role: "both",
      addresses: [{ province_id: location.province.id, district_id: location.district?.id || null, area_code: location.area_code, address: values.address, landmark: values.landmark }],
    };
    try {
      await save.mutateAsync(payload);
      await onSaved();
      toast.success("Address saved.");
      onClose();
    } catch (reason) {
      toast.error(applyServerErrors(reason, setError, ["name", "phone", "label", "location_id", "address", "landmark"], "Address update failed."));
    }
  };
  const pending = save.isPending;

  return <div className={styles.modalOverlay} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className={styles.modal} role="dialog" aria-modal="true" aria-label={current ? "Edit address" : "Add address"}>
      <div className={styles.modalHeading}><h3>{current ? "Edit address" : "Add address"}</h3><button type="button" className={styles.modalClose} aria-label="Close" onClick={onClose}>×</button></div>
      <form onSubmit={handleSubmit(submit, () => toast.error(FormSubmissionErrorMessage))} noValidate className={styles.addressForm}>
        <div className={styles.formGrid}>
          <label className={styles.formGroup}>Name<input {...register("name")} className={fieldError("name") ? styles.invalid : undefined} />{fieldError("name") && <span className={styles.errorText}>{fieldError("name")}</span>}</label>
          <label className={styles.formGroup}>Phone<input {...register("phone", { onChange: (event) => { event.target.value = maskPhone(event.target.value); } })} inputMode="numeric" maxLength={10} className={fieldError("phone") ? styles.invalid : undefined} />{fieldError("phone") && <span className={styles.errorText}>{fieldError("phone")}</span>}</label>
          <label className={styles.formGroup}>Label<input {...register("label")} className={fieldError("label") ? styles.invalid : undefined} />{fieldError("label") && <span className={styles.errorText}>{fieldError("label")}</span>}</label>
          <label className={`${styles.formGroup} ${styles.fullWidth}`}>Delivery location<select {...register("location_id")} className={fieldError("location_id") ? styles.invalid : undefined}><option value="">Choose a location</option>{locations.map((location) => <option key={location.id} value={location.id}>{location.province.name} — {location.name}</option>)}</select>{fieldError("location_id") && <span className={styles.errorText}>{fieldError("location_id")}</span>}</label>
          <label className={`${styles.formGroup} ${styles.fullWidth}`}>Street address<textarea {...register("address")} className={fieldError("address") ? styles.invalid : undefined} />{fieldError("address") && <span className={styles.errorText}>{fieldError("address")}</span>}</label>
          <label className={`${styles.formGroup} ${styles.fullWidth}`}>Landmark<input {...register("landmark")} className={fieldError("landmark") ? styles.invalid : undefined} />{fieldError("landmark") && <span className={styles.errorText}>{fieldError("landmark")}</span>}</label>
          <label className={`${styles.checkboxRow} ${styles.fullWidth}`}><input type="checkbox" {...register("billing_default")} /> Default billing</label>
          <label className={`${styles.checkboxRow} ${styles.fullWidth}`}><input type="checkbox" {...register("shipping_default")} /> Default shipping</label>
        </div>
        <div className={styles.actions}>
          <button className={styles.primaryButton} disabled={pending}>Save address</button>
          <button type="button" className={styles.secondaryButton} onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>
  </div>;
}
