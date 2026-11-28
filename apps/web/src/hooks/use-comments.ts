import { eventsApi, queryKeys, type CreateCommentInput } from "@/lib/api";
import { queryClient } from "@/lib/query-client";
import { useMutation } from "@tanstack/react-query";

function invalidateComments(eventId: string) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(eventId) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.comments.all });
}

export function useCreateComment(eventId: string) {
  return useMutation({
    mutationFn: (input: CreateCommentInput) => eventsApi.createComment(eventId, input),
    onSuccess: () => {
      invalidateComments(eventId);
    },
  });
}

export function useDeleteComment(eventId: string) {
  return useMutation({
    mutationFn: (commentId: string) => eventsApi.deleteComment(commentId),
    onSuccess: () => {
      invalidateComments(eventId);
    },
  });
}
