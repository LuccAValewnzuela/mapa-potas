export type AuthUserDto = {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
  status: "pending" | "active" | "rejected";
  role: "member" | "admin";
  createdAt: Date;
  needsLink: boolean;
};
