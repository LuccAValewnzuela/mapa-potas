import { z } from "zod";
import { passwordSchema, usernameSchema } from "./register.dto";

export const loginSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
});

export type LoginDto = z.infer<typeof loginSchema>;
