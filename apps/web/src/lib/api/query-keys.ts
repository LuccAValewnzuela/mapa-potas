import type { AdminUserQuery, EventQuery } from "./types";

export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
    linkable: ["auth", "linkable-users"] as const,
  },
  users: {
    all: ["users"] as const,
    detail: (username: string) => ["users", username] as const,
  },
  events: {
    all: ["events"] as const,
    list: (query: EventQuery) => ["events", "list", query] as const,
    detail: (id: string) => ["events", "detail", id] as const,
  },
  comments: {
    all: ["comments"] as const,
  },
  places: {
    all: ["places"] as const,
    search: (query: string, lat: number, lng: number) =>
      ["places", "search", query, lat, lng] as const,
    localSearch: (query: string, lat: number, lng: number) =>
      ["places", "local-search", query, lat, lng] as const,
  },
  photos: {
    all: ["photos"] as const,
  },
  stats: {
    ranking: ["stats", "ranking"] as const,
    user: (username: string) => ["stats", "user", username] as const,
  },
  admin: {
    all: ["admin", "users"] as const,
    users: (query: AdminUserQuery) => ["admin", "users", query] as const,
  },
};
