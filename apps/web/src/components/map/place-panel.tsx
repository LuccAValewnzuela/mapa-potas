import { ChevronRightIcon, PlusIcon } from "lucide-react";
import { userAvatarUrl, type Event, type Place } from "@/lib/api";
import { formatEventDate } from "@/lib/utils";
import { Button } from "../ui/button";
import { UserAvatar } from "../user-avatar";
import type { PlaceGroup } from "./group-events";
import { PanelShell } from "./panel-shell";

type PlacePanelProps = {
    group: PlaceGroup;
    onClose: () => void;
    onSelectEvent: (event: Event) => void;
    onCreatePota: (place: Place) => void;
};

export function PlacePanel({ group, onClose, onSelectEvent, onCreatePota }: PlacePanelProps) {
    const people = new Set(group.events.map((event) => event.userId)).size;

    return (
        <PanelShell
            title={group.place.name}
            subtitle={`${group.events.length} ${group.events.length === 1 ? "pota" : "potas"} · ${people} ${people === 1 ? "persona" : "personas"}`}
            onClose={onClose}
        >
            <Button
                type="button"
                variant="accent"
                size="sm"
                className="mb-3 w-full"
                onClick={() => onCreatePota(group.place)}
            >
                <PlusIcon />
                Nueva pota
            </Button>

            <ul className="flex flex-col border-t border-border/60">
                {group.events.map((event) => (
                    <li key={event.id} className="border-b border-border/60">
                        <button
                            type="button"
                            onClick={() => onSelectEvent(event)}
                            className="flex w-full items-center gap-3 px-2 py-3 text-left transition-colors hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <UserAvatar
                                displayName={event.displayName}
                                src={userAvatarUrl(event.username, event.avatarKey)}
                            />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium">
                                    {event.displayName}
                                </span>
                                <span className="block text-xs text-muted-foreground">
                                    {formatEventDate(event.occurredAt)}
                                </span>
                            </span>
                            <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
                        </button>
                    </li>
                ))}
            </ul>
        </PanelShell>
    );
}
