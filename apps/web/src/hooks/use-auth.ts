import {
  authApi,
  isApiError,
  queryKeys,
  type AuthUser,
  type LinkInput,
  type LoginInput,
  type RegisterInput,
} from "@/lib/api";
import { queryClient } from "@/lib/query-client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

export function useMe() {
  return useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: async (): Promise<AuthUser | null> => {
      try {
        return await authApi.me();
      } catch (error) {
        if (isApiError(error) && error.status === 401) return null;
        throw error;
      }
    },
    retry: false,
  });
}

export function useLogin() {
  return useMutation({
    mutationFn: (input: LoginInput) => authApi.login(input),
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.auth.me, user);
      toast.success(`Bienvenido, ${user.displayName}`);
    },
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (input: RegisterInput) => authApi.register(input),
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.auth.me, user);
      toast.success(`Bienvenido, ${user.displayName}`);
    },
  });
}

export function useLinkableUsers() {
  return useQuery({
    queryKey: queryKeys.auth.linkable,
    queryFn: () => authApi.linkableUsers(),
    retry: false,
  });
}

export function useLink() {
  return useMutation({
    mutationFn: (input: LinkInput) => authApi.link(input),
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.auth.me, user);
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.linkable });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      toast.success(`Vinculado a ${user.username}`);
    },
  });
}

export function useLogout() {
  return useMutation({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.auth.me, null);
      toast.success("Sesión cerrada");
    },
  });
}
