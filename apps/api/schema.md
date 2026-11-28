## Layout

apps/api/src/
  index.ts
  app.ts
  db/
  lib/errors.ts
  middleware/auth.ts
  modules/
    auth/     routes.ts controller.ts service.ts repository.ts
    users/
    events/     comments live here
    photos/
    places/
    stats/

## Routes

Public reads: map, event, comments, photo bytes, ranking, active user list, public profile.
POST   /auth/register        creates temporary pending user, needsLink
GET    /auth/linkable-users  requireUser, temporary registrations only
POST   /auth/link            requireUser, claims a placeholder irreversibly
POST   /auth/login
POST   /auth/logout          idempotent, clears cookie
GET    /auth/me              requireUser

GET    /users                active only, for the filter chips
GET    /users/:username
GET    /admin/users          requireAdmin, ?status&role&placeholder
POST   /admin/users          requireAdmin, creates passwordless placeholder
POST   /admin/users/:id/approve
POST   /admin/users/:id/reject

GET    /events               ?userIds&from&to&includeInactive (admin only)
GET    /events/:id           event + comments + photo ids + photos (admin can read inactive)
POST   /events               requireActive, admin may pass another userId
PATCH  /events/:id           requireActive, owner
DELETE /events/:id           requireActive, owner
POST   /events/:id/comments  requireActive, optional parentId for one-level replies
DELETE /comments/:id         requireAdmin, cascades replies

POST   /events/:id/photos/upload-url requireActive, own event or admin
POST   /events/:id/photos/complete   requireActive, own event or admin
POST   /events/:id/photos            requireActive, own event or admin
GET    /photos/:id           file bytes, admin can read inactive-author photos
DELETE /photos/:id           requireActive, uploader or admin

GET    /places/nearby        ?lat&lng&radius=75
POST   /places               requireActive

GET    /stats/ranking
GET    /stats/users/:username
GET    /health
