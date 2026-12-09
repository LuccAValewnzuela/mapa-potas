# API Contract

## General

- Base URL: `http://localhost:3000`.
- JSON responses unless noted otherwise.
- Dates are serialized as ISO 8601 strings.
- Errors use:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Invalid input"
  }
}
```

Common status codes:

| Status | Meaning |
| --- | --- |
| `400` | Validation error or invalid JSON |
| `401` | Missing, invalid, or expired session |
| `403` | Insufficient permissions |
| `404` | Resource not found |
| `409` | Username already taken |
| `413` | Upload too large |
| `415` | Unsupported upload type |
| `500` | Internal error |

Unknown routes return a JSON `404` with code `not_found`.

## Authentication

The API uses an `httpOnly` cookie named `session`, valid for 30 days. The cookie is `SameSite=Lax` and becomes `Secure` when `NODE_ENV=production`.

User statuses:

- `pending`: can log in and read data, but cannot perform mutations.
- `active`: can perform mutations.
- `rejected`: can log in and read data, but cannot perform mutations.

Registration creates a temporary `pending` user (`needsLink: true`). The registrant must link to a placeholder created by an admin before using the app. Placeholders have no password and cannot log in until linked. Linking is mandatory and irreversible.

Admin endpoints require an `active` user with role `admin`.

### Register

```http
POST /auth/register
```

```json
{
  "username": "ana_g",
  "password": "password123"
}
```

- `username`: the registrant's nick, 3-20 characters, `a-z`, `0-9`, `_`; normalized to lowercase. It becomes the final user's `displayName` after linking.
- `password`: 8-128 characters. It becomes the final user's password after linking.

Returns `201` with `AuthUser` (`needsLink: true`), sets the session cookie, and creates a temporary `pending` user. Continue with the linking endpoints below.

### List linkable users

```http
GET /auth/linkable-users
```

Requires a temporary registered session. Returns `200` with unclaimed placeholders as `{ id, username, createdAt }[]`, sorted by username.

### Link a pending user

```http
POST /auth/link
```

```json
{
  "placeholderUserId": "d1f0c6d2-0d4e-4f6a-9b12-8f0e0b6f2a11"
}
```

Requires a temporary registered session. The linked user keeps the placeholder's `username` and id, takes the registrant's nick as `displayName` and password hash, and becomes `active`. Pre-existing events on that id become visible immediately. The temporary user and its sessions are deleted, a new session cookie is issued, and `200` with `AuthUser` is returned.

Returns `403` with code `link_not_allowed` if the session is not a temporary registration, and `409` with code `placeholder_unavailable` if the placeholder was already claimed. Linking cannot be undone.

### Login

```http
POST /auth/login
```

```json
{
  "username": "ana",
  "password": "password123"
}
```

Returns `200` with `AuthUser` and sets the session cookie.

### Current user

```http
GET /auth/me
```

Requires a valid session. Returns `200` with `AuthUser`.

### Logout

```http
POST /auth/logout
```

Idempotent. Deletes the session when a valid cookie is present, always clears the cookie, and returns `204`.

## Users

### List active users

```http
GET /users
```

Returns an array of active `User` objects sorted by username.

### Get public profile

```http
GET /users/:username
```

Returns an active `User`. Inactive users return `404`.

### Admin: create pending user

```http
POST /admin/users
```

```json
{
  "username": "ana"
}
```

Requires an active admin. Creates an unclaimed placeholder with `displayName` equal to `username`, no password, `status: "pending"`, and `created_by` set to the admin. Returns `201` with `User`.

### Admin: list users

```http
GET /admin/users?status=pending&placeholder=true
```

Requires an active admin. `status`, `role`, and `placeholder` filters are optional. Returns `User[]`.

### Admin: approve or reject

```http
POST /admin/users/:id/approve
POST /admin/users/:id/reject
```

Requires an active admin. Returns the updated `User`.

## Events

Events whose author is not active are hidden from public event reads. Active admins can opt in to seeing them.

### List events

```http
GET /events?userIds=uuid1,uuid2&from=2026-01-01&to=2026-12-31&includeInactive=true
```

- `userIds`: optional comma-separated list, maximum 100 UUIDs.
- `includeInactive`: optional boolean (`true` or `false`). Only active admins may pass `true`; otherwise the request returns `403`.
- `from` / `to`: optional ISO dates or date-times.
- A date-only `to` value includes the full UTC day.
- Results are sorted by `occurredAt` descending.

Returns `Event[]`.

### Event detail

```http
GET /events/:id
```

Returns `EventDetail`: the event, its comments from active authors, photo IDs, and photo metadata. A comment's `parentId` identifies a one-level reply. Inactive-author events are visible only to active admins.

### Create event

```http
POST /events
```

Requires an active user.

```json
{
  "userId": "d1f0c6d2-0d4e-4f6a-9b12-8f0e0b6f2a11",
  "latitude": -34.6037,
  "longitude": -58.3816,
  "occurredAt": "2026-11-13T10:00:00Z",
  "note": "Optional note",
  "placeId": "optional-place-uuid"
}
```

- `userId`: required UUID of the event author. Members may only use their own id; active admins may create events for any user, including unlinked placeholders.
- `latitude`: -90 to 90.
- `longitude`: -180 to 180.
- `occurredAt`: ISO date-time with an explicit offset.
- `note`: optional, maximum 500 characters.
- `placeId`: optional UUID of an existing `Place`. Returns `404` with code `place_not_found` if it does not exist.

Returns `201` with `Event`.

### Update event

```http
PATCH /events/:id
```

Requires an active user and event ownership. Accepts any subset of `latitude`, `longitude`, `occurredAt`, `note`, and `placeId`. An empty note is stored as `null`. A `null` `placeId` detaches the event from its place. Returns `Event`.

### Delete event

```http
DELETE /events/:id
```

Requires an active user and event ownership. Deletes comments and photo records via cascading foreign keys, removes photo files from disk, and returns `204`.

## Places

Places are shared globally: one place row represents a venue for all users. Events reference a place optionally; deleting a place keeps the events and clears their `placeId`.

### Nearby places

```http
GET /places/nearby?lat=-34.6037&lng=-58.3816&radius=75
```

- `lat` / `lng`: required coordinates.
- `radius`: optional, in meters, 1-1000, defaults to `75`.

Returns `NearbyPlace[]`: places within the radius sorted by distance ascending, each with an extra `distanceMeters` field.

### Search places

```http
GET /places/search?q=bar&lat=-34.6037&lng=-58.3816&limit=8
```

- `q`: required, 1-100 characters after trimming; case-insensitive match on `name`.
- `lat` / `lng`: optional coordinates used to prefer closer places when match quality is equal.
- `limit`: optional, 1-20, defaults to `8`.

Returns `Place[]` ordered by match quality (exact name, then prefix, then word start, then any substring), then by distance when `lat`/`lng` are provided, then alphabetically.

### Create place

```http
POST /places
```

Requires an active user.

```json
{
  "name": "Bar El Ejemplo",
  "latitude": -34.6037,
  "longitude": -58.3816
}
```

- `name`: 1-100 characters after trimming.
- `latitude`: -90 to 90.
- `longitude`: -180 to 180.

Returns `201` with `Place`.

## Comments

### Create comment

```http
POST /events/:id/comments
```

Requires an active user.

```json
{
  "body": "Comment text",
  "parentId": "optional-parent-comment-uuid"
}
```

- `body` must contain 1-1000 characters after trimming.
- `parentId` is optional and may be `null`. When present, it must be the id of a top-level comment on the same event; replies to replies are not supported.

Returns `404` with code `parent_comment_not_found` if the parent does not exist on this event, and `400` with code `invalid_parent_comment` if the parent is itself a reply. Otherwise returns `201` with `Comment`.

### Delete comment

```http
DELETE /comments/:id
```

Requires an active admin. Deleting a top-level comment also deletes its replies through a cascading foreign key. Returns `204`.

## Photos

Photos are hidden from public reads when their event author is inactive. Active admins can read them.

Members may upload only to their own potas (`event.userId` must equal the session user id). Active admins may upload to any pota, including potas whose author is pending or otherwise inactive.

Allowed MIME types:

- `image/jpeg`
- `image/png`
- `image/webp`
- `image/gif`

Maximum size: 10 MiB. Empty files and unsupported types are rejected.

### Upload photo

```http
POST /events/:id/photos
Content-Type: multipart/form-data
```

Requires an active user. Multipart field name: `photo`. Returns `201` with `Photo`.

### Create upload URL

```http
POST /events/:id/photos/upload-url
```

Requires an active user.

```json
{
  "contentType": "image/jpeg",
  "size": 12345
}
```

With local storage the response is `{ "mode": "local" }`; the client should then call the multipart endpoint. With object storage the response is `{ "mode": "direct", "uploadUrl": string, "storageKey": string, "headers": { "Content-Type": string } }`.

### Complete upload

```http
POST /events/:id/photos/complete
```

Requires an active user.

```json
{
  "storageKey": "photos/.../....jpg",
  "contentType": "image/jpeg"
}
```

Verifies the completed object and returns `201` with `Photo`.

### Get photo bytes

```http
GET /photos/:id
```

Public for photos on visible potas. Returns the file bytes with the stored image content type, immutable caching, and `X-Content-Type-Options: nosniff`. With object storage the endpoint redirects to a signed URL. Missing or hidden photos return `404`; active admins may read photos on inactive-author potas.

### Delete photo

```http
DELETE /photos/:id
```

Requires an active user. Allowed for the photo uploader or an active admin. The uploader does not have to own the event. Returns `204` and removes the file from disk.

`Photo.url` is relative to the API base, for example `/photos/<id>`.

## Stats

### Ranking

```http
GET /stats/ranking
```

Returns active users with at least one event, ordered by total events descending, last event descending, then username ascending.

### User stats

```http
GET /stats/users/:username
```

Returns stats for an active user. Returns `404` if the user does not exist or is inactive.

## Health

```http
GET /health
```

Returns `200`:

```json
{
  "status": "ok"
}
```

## Objects

### AuthUser

```ts
{
  id: string;
  username: string;
  displayName: string;
  status: "pending" | "active" | "rejected";
  role: "member" | "admin";
  createdAt: string;
  needsLink: boolean;
}
```

### User

```ts
{
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
  isPlaceholder: boolean;
  status: "pending" | "active" | "rejected";
  role: "member" | "admin";
  createdAt: string;
  claimedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  createdBy: string | null;
}
```

### Event

```ts
{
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
}
```

### Place

```ts
{
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  createdBy: string | null;
  createdAt: string;
}
```

### NearbyPlace

```ts
Place & {
  distanceMeters: number;
}
```

### EventDetail

```ts
Event & {
  comments: Comment[];
  photoIds: string[];
  photos: Photo[];
}
```

### Comment

```ts
{
  id: string;
  eventId: string;
  userId: string;
  parentId: string | null;
  username: string;
  displayName: string;
  avatarKey: string | null;
  body: string;
  createdAt: string;
}
```

### Photo

```ts
{
  id: string;
  eventId: string;
  uploadedBy: string;
  mimeType: string;
  createdAt: string;
  url: string;
}
```

### UserStats

```ts
{
  id: string;
  username: string;
  displayName: string;
  total: number;
  month: number;
  lastEventAt: string | null;
}
```

## Admin Seed

Create the first admin with an idempotent seed script:

```bash
ADMIN_USERNAME=admin \
ADMIN_PASSWORD=admin12345 \
ADMIN_DISPLAY_NAME=Admin \
pnpm --filter api db:seed
```

`ADMIN_USERNAME` and `ADMIN_PASSWORD` are required. `ADMIN_DISPLAY_NAME` defaults to `Admin`. If the username already exists, the seed ensures the account is `active` and an `admin`, but does not overwrite its password.
