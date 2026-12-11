export type UserStats = {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string | null;
  total: number;
  month: number;
  lastEventAt: Date | null;
};
