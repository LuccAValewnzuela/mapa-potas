import type { SessionUser } from "../modules/auth/models/session-user";
import type { Event } from "../modules/events/models/event";
import type { Photo } from "../modules/photos/models/photo";
import { AppError } from "./errors";

export function isActiveAdmin(user: SessionUser | null | undefined): boolean {
  return user?.status === "active" && user.role === "admin";
}

export function assertCanUploadPhoto(actor: SessionUser, event: Event) {
  if (actor.status !== "active") {
    throw new AppError(403, "forbidden", "Active users only");
  }
  if (isActiveAdmin(actor)) return;
  if (actor.id !== event.userId) {
    throw new AppError(403, "forbidden", "You can only add photos to your own potas");
  }
}

export function assertCanDeletePhoto(actor: SessionUser, photo: Photo) {
  if (actor.status !== "active") {
    throw new AppError(403, "forbidden", "Active users only");
  }
  if (isActiveAdmin(actor)) return;
  if (photo.uploadedBy !== actor.id) {
    throw new AppError(403, "forbidden", "You can only delete your own photos");
  }
}
