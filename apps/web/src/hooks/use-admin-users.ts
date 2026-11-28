import { queryKeys, usersApi, type AdminUserQuery, type CreatePlaceholderInput } from "@/lib/api";
import { queryClient } from "@/lib/query-client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

export function useAdminUsers(query: AdminUserQuery = {}) {
  return useQuery({
    queryKey: queryKeys.admin.users(query),
    queryFn: () => usersApi.adminList(query),
  });
}

export function useCreatePlaceholder() {
  return useMutation({
    mutationFn: (input: CreatePlaceholderInput) => usersApi.createPlaceholder(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.linkable });
      toast.success("Pending user created");
    },
  });
}
