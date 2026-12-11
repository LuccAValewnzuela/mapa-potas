import { z } from "zod";

export const searchPlacesQuerySchema = z.object({
  q: z.string().trim().min(1).max(100),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  limit: z.coerce.number().int().min(1).max(20).default(8),
});

export type SearchPlacesQueryDto = z.infer<typeof searchPlacesQuerySchema>;
