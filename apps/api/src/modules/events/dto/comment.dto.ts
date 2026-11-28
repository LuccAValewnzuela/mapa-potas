export type CommentDto = {
  id: string;
  eventId: string;
  userId: string;
  parentId: string | null;
  username: string;
  displayName: string;
  avatarKey: string | null;
  body: string;
  createdAt: Date;
};
