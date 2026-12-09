import { queryKeys, usersApi, type AuthUser } from "@/lib/api";
import { queryClient } from "@/lib/query-client";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

function invalidateAvatars() {
  queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
  queryClient.invalidateQueries({ queryKey: queryKeys.stats.ranking });
  queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
}

function setCurrentAvatar(avatarKey: string | null) {
  queryClient.setQueryData<AuthUser | null>(queryKeys.auth.me, (current) =>
    current ? { ...current, avatarKey } : current,
  );
}

export function useUploadAvatar() {
  return useMutation({
    mutationFn: (file: File) => usersApi.uploadAvatar(file),
    onSuccess: (user) => {
      setCurrentAvatar(user.avatarKey);
      invalidateAvatars();
      toast.success("Foto de perfil actualizada");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "No se pudo actualizar la foto de perfil");
    },
  });
}

export function useRemoveAvatar() {
  return useMutation({
    mutationFn: () => usersApi.removeAvatar(),
    onSuccess: () => {
      setCurrentAvatar(null);
      invalidateAvatars();
      toast.success("Foto de perfil eliminada");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "No se pudo eliminar la foto de perfil");
    },
  });
}
