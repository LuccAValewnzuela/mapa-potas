import type { Photo } from "../models/photo";

export type PhotoDto = {
  id: string;
  eventId: string;
  uploadedBy: string;
  mimeType: string;
  createdAt: Date;
  url: string;
};

export function toPhotoDto(photo: Photo): PhotoDto {
  return {
    id: photo.id,
    eventId: photo.eventId,
    uploadedBy: photo.uploadedBy,
    mimeType: photo.mimeType,
    createdAt: photo.createdAt,
    url: `/photos/${photo.id}`,
  };
}
