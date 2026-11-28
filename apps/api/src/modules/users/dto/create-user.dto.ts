import { z } from "zod";
import { usernameSchema } from "../../auth/dto/register.dto";

export const createUserSchema = z.object({
  username: usernameSchema,
});

export type CreateUserDto = z.infer<typeof createUserSchema>;
