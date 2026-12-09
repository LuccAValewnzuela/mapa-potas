import { eventsApi, queryKeys, type EventQuery } from "@/lib/api";
import { queryClient } from "@/lib/query-client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";


function invalidateEventQueries() {
    queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
}

export function useEvents(query: EventQuery = {}) {
    return useQuery({
        queryKey: queryKeys.events.list(query),
        queryFn: () => eventsApi.list(query),
    });
}

export function useDeleteEvent() {
    return useMutation({
        mutationFn: (eventId: string) => eventsApi.deleteEvent(eventId),
        onSuccess: () => {
            invalidateEventQueries();
            toast.success("Pota eliminada");
        },
        onError: (error) => {
            toast.error(error instanceof Error ? error.message : "No se pudo eliminar la pota");
        }
    });
}