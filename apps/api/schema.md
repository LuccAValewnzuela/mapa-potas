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

GET    /events               ?userIds&from&to
GET    /events/:id           event + comments + photo ids
POST   /events               requireActive, admin may pass another userId
PATCH  /events/:id           requireActive, owner
DELETE /events/:id           requireActive, owner
POST   /events/:id/comments  requireActive
DELETE /comments/:id         requireActive, author

POST   /events/:id/photos    requireActive
GET    /photos/:id           file bytes
DELETE /photos/:id           requireActive, uploader

GET    /places/nearby        ?lat&lng&radius=75
POST   /places               requireActive

GET    /stats/ranking
GET    /stats/users/:username
GET    /health
