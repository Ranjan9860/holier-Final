import { z } from "zod";
import { baseSchema } from "@/schema/base";

export const addressSchema = z.object({
  name: baseSchema.required("Name"),
  phone: baseSchema.phone(),
  label: baseSchema.required("Label"),
  shipping_location_id: baseSchema.required("Delivery location"),
  address: baseSchema.required("Street address"),
  landmark: z.string().trim(),
  billing_default: z.boolean(),
  shipping_default: z.boolean(),
});
export type AddressValues = z.infer<typeof addressSchema>;

export const guestCheckoutSchema = z.object({
  name: baseSchema.required("Name"),
  email: baseSchema.email(),
  phone: baseSchema.phone(),
  address: baseSchema.required("Street address"),
  landmark: z.string().trim(),
});
export type GuestCheckoutValues = z.infer<typeof guestCheckoutSchema>;
