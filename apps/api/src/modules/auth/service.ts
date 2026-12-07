import { AppError } from "../../lib/errors";
import { hashPassword, verifyPassword } from "../../lib/password";
import type { LinkableUserDto } from "./dto/linkable-user.dto";
import type { LinkInput, LoginInput, RegisterInput } from "./models/credentials";
import type { Session } from "./models/session";
import type { User } from "./models/user";
import {
  AuthRepository,
  LinkNotAllowedError,
  PlaceholderUnavailableError,
  UsernameTakenError,
} from "./repository";

const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

export class AuthService {
  static async register(input: RegisterInput) {
    const passwordHash = await hashPassword(input.password);
    let user;
    try {
      user = await AuthRepository.insertRegistration({
        displayName: input.username,
        passwordHash,
      });
    } catch (error) {
      if (error instanceof UsernameTakenError) {
        throw new AppError(409, "username_taken", "Username already taken");
      }
      throw error;
    }

    const session = await AuthService.openSession(user.id);
    return { user: AuthService.toUser(user), session };
  }

  static async linkableUsers(userId: string): Promise<LinkableUserDto[]> {
    const user = await AuthRepository.findUserById(userId);
    if (!user || user.status !== "pending" || user.isPlaceholder || !user.passwordHash) {
      throw new AppError(403, "link_not_allowed", "Only newly registered users can link an account");
    }

    return AuthRepository.findLinkableUsers();
  }

  static async link(input: LinkInput) {
    const expiresAt = new Date(Date.now() + SESSION_MS);
    try {
      const result = await AuthRepository.claimRegistration({
        registrationId: input.userId,
        placeholderId: input.placeholderUserId,
        expiresAt,
      });
      return {
        user: AuthService.toUser(result.user),
        session: { id: result.session.id, expiresAt: result.session.expiresAt },
      };
    } catch (error) {
      if (error instanceof LinkNotAllowedError) {
        throw new AppError(403, "link_not_allowed", "Only newly registered users can link an account");
      }
      if (error instanceof PlaceholderUnavailableError) {
        throw new AppError(409, "placeholder_unavailable", "Pending user is no longer available");
      }
      throw error;
    }
  }

  static async login(input: LoginInput) {
    const user = await AuthRepository.findUserByUsername(input.username);
    if (!user?.passwordHash || !(await verifyPassword(user.passwordHash, input.password))) {
      throw new AppError(401, "invalid_credentials", "Invalid username or password");
    }

    const session = await AuthService.openSession(user.id);
    return { user: AuthService.toUser(user), session };
  }

  static async logout(sessionId: string) {
    await AuthRepository.deleteSession(sessionId);
  }

  private static toUser(user: {
    id: string;
    username: string;
    displayName: string;
    avatarKey: string | null;
    status: User["status"];
    role: User["role"];
    createdAt: Date;
  }): User {
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      avatarKey: user.avatarKey,
      status: user.status,
      role: user.role,
      createdAt: user.createdAt,
      needsLink: user.status === "pending",
    };
  }

  private static async openSession(userId: string): Promise<Session> {
    const expiresAt = new Date(Date.now() + SESSION_MS);
    const session = await AuthRepository.insertSession(userId, expiresAt);
    return { id: session.id, expiresAt: session.expiresAt };
  }
}
