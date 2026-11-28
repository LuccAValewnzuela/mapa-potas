import { z } from "zod";

export const linkSchema = z.object({
  placeholderUserId: z.uuid(),
});

export type LinkDto = z.infer<typeof linkSchema>;
