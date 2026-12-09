import { api, toQueryString } from "./client";
import { ApiError } from "./errors";
import type {
  AdminUserQuery,
  AuthUser,
  Comment,
  CreateCommentInput,
  CreateEventInput,
  CreatePlaceholderInput,
  CreatePlaceInput,
  Event,
  EventDetail,
  EventQuery,
  LinkInput,
  LinkableUser,
  LoginInput,
  Photo,
  PhotoUploadUrl,
  Place,
  RegisterInput,
  SearchPlacesInput,
  UpdateEventInput,
  User,
  UserStats,
} from "./types";

export const authApi = {
  me: () => api.get<AuthUser>("/auth/me"),
  login: (input: LoginInput) => api.post<AuthUser>("/auth/login", input),
  register: (input: RegisterInput) => api.post<AuthUser>("/auth/register", input),
  linkableUsers: () => api.get<LinkableUser[]>("/auth/linkable-users"),
  link: (input: LinkInput) => api.post<AuthUser>("/auth/link", input),
  logout: () => api.post<void>("/auth/logout"),
};

export const usersApi = {
  createPlaceholder: (input: CreatePlaceholderInput) => api.post<User>("/admin/users", input),
  list: () => api.get<User[]>("/users"),
  getByUsername: (username: string) =>
    api.get<User>(`/users/${encodeURIComponent(username)}`),
  adminList: (query: AdminUserQuery = {}) =>
    api.get<User[]>(`/admin/users${toQueryString(query)}`),
  approve: (id: string) =>
    api.post<User>(`/admin/users/${encodeURIComponent(id)}/approve`),
  reject: (id: string) =>
    api.post<User>(`/admin/users/${encodeURIComponent(id)}/reject`),
  uploadAvatar: async (file: File) => {
    const upload = await api.post<PhotoUploadUrl>("/users/me/avatar/upload-url", {
      contentType: file.type,
      size: file.size,
    });

    if (upload.mode === "local") {
      const body = new FormData();
      body.append("photo", file);
      return api.post<User>("/users/me/avatar", body);
    }

    const response = await fetch(upload.uploadUrl, {
      method: "PUT",
      headers: upload.headers,
      body: file,
    });
    if (!response.ok) {
      throw new ApiError(response.status, "upload_failed", "No se pudo subir el avatar");
    }

    return api.post<User>("/users/me/avatar/complete", {
      storageKey: upload.storageKey,
      contentType: file.type,
    });
  },
  removeAvatar: () => api.delete("/users/me/avatar"),
};

export const eventsApi = {
  list: (query: EventQuery = {}) =>
    api.get<Event[]>(
      `/events${toQueryString({
        includeInactive: query.includeInactive,
        userIds: query.userIds,
        from: query.from,
        to: query.to,
      })}`,
    ),
  get: (id: string) => api.get<EventDetail>(`/events/${encodeURIComponent(id)}`),
  create: (input: CreateEventInput) => api.post<Event>("/events", input),
  update: (id: string, input: UpdateEventInput) =>
    api.patch<Event>(`/events/${encodeURIComponent(id)}`, input),
  createComment: (eventId: string, input: CreateCommentInput) =>
    api.post<Comment>(
      `/events/${encodeURIComponent(eventId)}/comments`,
      input,
    ),
  deleteComment: (id: string) =>
    api.delete(`/comments/${encodeURIComponent(id)}`),
  deleteEvent: (id: string) => api.delete(`/events/${encodeURIComponent(id)}`),
};

export const placesApi = {
  create: (input: CreatePlaceInput) => api.post<Place>("/places", input),
  search: (input: SearchPlacesInput, options?: { signal?: AbortSignal }) =>
    api.get<Place[]>(
      `/places/search${toQueryString({
        q: input.q,
        lat: input.lat,
        lng: input.lng,
        limit: input.limit,
      })}`,
      options,
    ),
};

export const photosApi = {
  upload: async (eventId: string, file: File) => {
    const encodedEventId = encodeURIComponent(eventId);
    const upload = await api.post<PhotoUploadUrl>(
      `/events/${encodedEventId}/photos/upload-url`,
      { contentType: file.type, size: file.size },
    );

    if (upload.mode === "local") {
      const body = new FormData();
      body.append("photo", file);
      return api.post<Photo>(`/events/${encodedEventId}/photos`, body);
    }

    const response = await fetch(upload.uploadUrl, {
      method: "PUT",
      headers: upload.headers,
      body: file,
    });
    if (!response.ok) {
      throw new ApiError(response.status, "upload_failed", "No se pudo subir la foto");
    }

    return api.post<Photo>(`/events/${encodedEventId}/photos/complete`, {
      storageKey: upload.storageKey,
      contentType: file.type,
    });
  },
  remove: (id: string) => api.delete(`/photos/${encodeURIComponent(id)}`),
};

export const statsApi = {
  ranking: () => api.get<UserStats[]>("/stats/ranking"),
  user: (username: string) =>
    api.get<UserStats>(`/stats/users/${encodeURIComponent(username)}`),
};
