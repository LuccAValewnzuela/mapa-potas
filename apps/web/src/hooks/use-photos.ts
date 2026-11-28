import { photosApi, queryKeys } from "@/lib/api";
import { queryClient } from "@/lib/query-client";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

function invalidateEventPhotos(eventId: string) {
  queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(eventId) });
  queryClient.invalidateQueries({ queryKey: queryKeys.photos.all });
}

export function useUploadPhoto(eventId: string) {
  return useMutation({
    mutationFn: (file: File) => photosApi.upload(eventId, file),
    onSuccess: () => {
      invalidateEventPhotos(eventId);
      toast.success("Photo added");
    },
  });
}

export function useDeletePhoto(eventId: string) {
  return useMutation({
    mutationFn: (photoId: string) => photosApi.remove(photoId),
    onSuccess: () => {
      invalidateEventPhotos(eventId);
      toast.success("Photo deleted");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not delete photo");
    },
  });
}
