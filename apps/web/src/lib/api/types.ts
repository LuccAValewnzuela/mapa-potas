export type UserStatus = "pending" | "active" | "rejected";

export type UserRole = "member" | "admin";

export type AuthUser = {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
  status: UserStatus;
  role: UserRole;
  createdAt: string;
  needsLink: boolean;
};

export type LinkableUser = {
  id: string;
  username: string;
  createdAt: string;
};

export type User = {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
  isPlaceholder: boolean;
  status: UserStatus;
  role: UserRole;
  createdAt: string;
  claimedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  createdBy: string | null;
};

export type Place = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  createdBy: string | null;
  createdAt: string;
}

export type Event = {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
  place: Place | null;
  latitude: number;
  longitude: number;
  occurredAt: string;
  note: string | null;
  createdAt: string;
};

export type Comment = {
  id: string;
  eventId: string;
  userId: string;
  parentId: string | null;
  username: string;
  displayName: string;
  avatarKey: string | null;
  body: string;
  createdAt: string;
};

export type EventDetail = Event & {
  comments: Comment[];
  photoIds: string[];
  photos: Photo[];
};

export type Photo = {
  id: string;
  eventId: string;
  uploadedBy: string;
  mimeType: string;
  createdAt: string;
  url: string;
};

export type PhotoUploadUrl =
  | { mode: "local" }
  | {
      mode: "direct";
      uploadUrl: string;
      storageKey: string;
      headers: Record<string, string>;
    };

export type UserStats = {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
  total: number;
  month: number;
  lastEventAt: string | null;
};

export type LoginInput = {
  username: string;
  password: string;
};

export type RegisterInput = {
  username: string;
  password: string;
};

export type LinkInput = {
  placeholderUserId: string;
};

export type CreatePlaceholderInput = {
  username: string;
};

export type EventQuery = {
  includeInactive?: boolean;
  userIds?: string[];
  from?: string;
  to?: string;
};

export type CreateEventInput = {
  userId: string;
  placeId?: string | null;
  latitude: number;
  longitude: number;
  occurredAt: string;
  note?: string | null;
};

export type CreatePlaceInput = {
  name: string;
  latitude: number;
  longitude: number;
};

export type SearchPlacesInput = {
  q: string;
  lat?: number;
  lng?: number;
  limit?: number;
};

export type UpdateEventInput = {
  latitude?: number;
  longitude?: number;
  occurredAt?: string;
  note?: string | null;
};

export type CreateCommentInput = {
  body: string;
  parentId?: string | null;
};

export type AdminUserQuery = {
  status?: UserStatus;
  role?: UserRole;
  placeholder?: boolean;
};
