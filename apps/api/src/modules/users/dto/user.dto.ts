export type UserDto = {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
  isPlaceholder: boolean;
  status: "pending" | "active" | "rejected";
  role: "member" | "admin";
  createdAt: Date;
  claimedAt: Date | null;
  reviewedAt: Date | null;
  reviewedBy: string | null;
  createdBy: string | null;
};
