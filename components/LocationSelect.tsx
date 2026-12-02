"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { storefrontRequest } from "@/lib/api/client";
import ENDPOINT from "@/services/endpoints";
import styles from "./LocationSelect.module.css";

export type ShippingLocation = { id: string; label: string };
type LocationPage = { data: ShippingLocation[]; meta: { current_page: number; per_page: number; total: number } };

/** Searchable, paginated delivery-location picker. The list is large, so it is fetched 50 at a time. */
export default function LocationSelect({ id, value, selectedLabel, onChange, invalid, disabled, placeholder = "Search delivery location" }: {
  id?: string;
  value: string;
  selectedLabel?: string;
  onChange: (location: ShippingLocation) => void;
  invalid?: boolean;
  disabled?: boolean;
  placeholder?: string;
}) {
  const listId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const latest = useRef(0);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<ShippingLocation[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (search: string, nextPage: number) => {
    const request = ++latest.current;
    setLoading(true);
    setError("");
    try {
      const result = await storefrontRequest<LocationPage>(ENDPOINT.SHIPPING.LOCATIONS({ search: search.trim(), page: nextPage }));
      if (request !== latest.current) return;
      setOptions((current) => (nextPage === 1 ? result.data : [...current, ...result.data]));
      setPage(result.meta.current_page);
      setTotal(result.meta.total);
    } catch (reason) {
      if (request === latest.current) setError(reason instanceof Error ? reason.message : "Unable to load locations.");
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => void load(query, 1), query ? 250 : 0);
    return () => clearTimeout(timer);
  }, [open, query, load]);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => { if (!wrapper.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const choose = (location: ShippingLocation) => {
    onChange(location);
    setOpen(false);
    setQuery("");
  };

  return <div className={styles.wrapper} ref={wrapper}>
    <input
      id={id}
      className={`${styles.input} ${invalid ? styles.invalid : ""}`}
      role="combobox"
      aria-expanded={open}
      aria-controls={listId}
      aria-autocomplete="list"
      autoComplete="off"
      disabled={disabled}
      placeholder={placeholder}
      value={open ? query : selectedLabel || ""}
      onFocus={() => setOpen(true)}
      onChange={(event) => { setOpen(true); setQuery(event.target.value); }}
      onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}
    />
    {open && <ul id={listId} className={styles.list} role="listbox">
      {options.map((option) => <li key={option.id} role="option" aria-selected={option.id === value}>
        <button type="button" className={`${styles.option} ${option.id === value ? styles.selected : ""}`} onClick={() => choose(option)}>{option.label}</button>
      </li>)}
      {loading && <li className={styles.status} role="status">Loading locations…</li>}
      {!loading && error && <li className={styles.status} role="alert">{error}</li>}
      {!loading && !error && options.length === 0 && <li className={styles.status}>No matching locations.</li>}
      {!loading && !error && options.length < total && <li><button type="button" className={styles.more} onClick={() => void load(query, page + 1)}>Show more locations</button></li>}
    </ul>}
  </div>;
}
