import { Hono } from "hono";
import { type AuthEnv, optionalUser, requireActiveUser } from "../../middleware/auth";
import { PhotosController } from "./controller";

export const photoRoutes = new Hono<AuthEnv>();

photoRoutes.get("/:id", optionalUser, PhotosController.getBytes);
photoRoutes.delete("/:id", requireActiveUser, PhotosController.delete);

export const eventPhotoRoutes = new Hono<AuthEnv>();

eventPhotoRoutes.post("/:id/photos/upload-url", requireActiveUser, PhotosController.createUploadUrl);
eventPhotoRoutes.post("/:id/photos/complete", requireActiveUser, PhotosController.completeUpload);
eventPhotoRoutes.post("/:id/photos", requireActiveUser, PhotosController.upload);
