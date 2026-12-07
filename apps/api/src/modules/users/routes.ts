import { Hono } from "hono";
import {
  type AuthEnv,
  optionalUser,
  requireActiveUser,
  requireAdmin,
} from "../../middleware/auth";
import { UsersController } from "./controller";

export const userRoutes = new Hono<AuthEnv>();

userRoutes.get("/:username/avatar", optionalUser, UsersController.getAvatar);
userRoutes.get("/", UsersController.getUsers);
userRoutes.get("/:username", UsersController.getByUsername);

userRoutes.post("/me/avatar/upload-url", requireActiveUser, UsersController.createAvatarUploadUrl);
userRoutes.post("/me/avatar/complete", requireActiveUser, UsersController.completeAvatarUpload);
userRoutes.post("/me/avatar", requireActiveUser, UsersController.uploadAvatar);
userRoutes.delete("/me/avatar", requireActiveUser, UsersController.removeAvatar);

export const adminUserRoutes = new Hono<AuthEnv>();

adminUserRoutes.use(requireAdmin);
adminUserRoutes.post("/", UsersController.create);
adminUserRoutes.get("/", UsersController.getAdminUsers);
adminUserRoutes.post("/:id/approve", UsersController.approve);
adminUserRoutes.post("/:id/reject", UsersController.reject);
