import { z } from "zod";

export const userQuerySchema = z.object({
  status: z.enum(["pending", "active", "rejected"]).optional(),
  role: z.enum(["member", "admin"]).optional(),
  placeholder: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === "true")),
});

export type UserQueryDto = z.infer<typeof userQuerySchema>;
