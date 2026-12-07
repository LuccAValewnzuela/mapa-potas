import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_ñ]{3,20}$/i, "Username must be 3-20 characters: a-z, 0-9, _");

export const passwordSchema = z.string().min(8, "Password must be at least 8 characters").max(128);

export const displayNameSchema = z.string().trim().min(1).max(40);

export const registerSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
});

export const adminCredentialsSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  displayName: displayNameSchema,
});

export type RegisterDto = z.infer<typeof registerSchema>;
