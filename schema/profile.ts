import { z } from "zod";
import { baseSchema } from "@/schema/base";

export const profileSchema = z.object({
  name: baseSchema.required("Name"),
  email: baseSchema.email(),
  phone: baseSchema.phoneOptional(),
  gender: z.string(),
  image: z.custom<FileList | undefined>().optional(),
});
export type ProfileValues = z.infer<typeof profileSchema>;
