import { usePlaceSearch } from "@/hooks/use-place-search";
import {
    isGeocodingAvailable,
    MIN_SEARCH_QUERY_LENGTH,
    type GeocodeResult,
} from "@/lib/geocoding";
import type { MapPoint } from "@/lib/map-config";
import { cn } from "cn";
import { Loader2Icon, RotateCcwIcon, SearchIcon, XIcon } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

type PlaceSearchProps = {
    center: MapPoint;
    onSelect: (result: GeocodeResult) => void;
    onClear: () => void;
    className?: string;
};

export function PlaceSearch({ center, onSelect, onClear, className }: PlaceSearchProps) {
    const [query, setQuery] = useState("");
    const [activeIndex, setActiveIndex] = useState(0);
    const listId = useId();
    const search = usePlaceSearch(query, center);
    const isTyping = query.trim().length >= MIN_SEARCH_QUERY_LENGTH;
    const results = isTyping && !search.error ? (search.data ?? []) : [];

    function clear() {
        setQuery("");
        setActiveIndex(0);
        onClear();
    }

    function select(result: GeocodeResult) {
        setQuery("");
        setActiveIndex(0);
        onSelect(result);
    }

    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "Escape") {
            if (!query) return;
            event.stopPropagation();
            event.preventDefault();
            clear();
            return;
        }

        if (results.length === 0) return;

        if (event.key === "ArrowDown") {
            event.preventDefault();
            setActiveIndex((index) => (index + 1) % results.length);
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((index) => (index - 1 + results.length) % results.length);
        } else if (event.key === "Enter") {
            event.preventDefault();
            select(results[activeIndex] ?? results[0]);
        }
    }

    return (
        <div
            className={cn(
                "pointer-events-none absolute inset-x-3 top-3 z-[1100] flex justify-center sm:inset-x-auto sm:left-4 sm:justify-start",
                className,
            )}
        >
            <div className="pointer-events-auto w-full max-w-sm sm:w-80 lg:w-96">
                <div className="app-surface flex items-center gap-2 rounded-xl px-2.5 py-1 shadow-none focus-within:ring-2 focus-within:ring-marker/40">
                    <SearchIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <Input
                        type="search"
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setActiveIndex(0);
                        }}
                        onKeyDown={handleKeyDown}
                        disabled={!isGeocodingAvailable}
                        placeholder={
                            isGeocodingAvailable
                                ? "Buscar..."
                                : "Búsqueda de lugares no disponible"
                        }
                        aria-label="Buscar un lugar"
                        role="combobox"
                        aria-expanded={isTyping}
                        aria-controls={listId}
                        aria-autocomplete="list"
                        aria-activedescendant={
                            results.length > 0 ? `${listId}-option-${activeIndex}` : undefined
                        }
                        className="h-8 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 [&::-webkit-search-cancel-button]:hidden"
                    />
                    {query ? (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Limpiar búsqueda"
                            onClick={clear}
                        >
                            <XIcon />
                        </Button>
                    ) : null}
                </div>

                {isTyping ? (
                    <div className="app-surface mt-1 overflow-hidden rounded-xl">
                        {search.error ? (
                            <div className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm">
                                <span className="text-muted-foreground">
                                    No se pudieron buscar lugares.
                                </span>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => void search.refetch()}
                                >
                                    <RotateCcwIcon />
                                    Reintentar
                                </Button>
                            </div>
                        ) : search.isFetching && results.length === 0 ? (
                            <div className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground">
                                <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
                                Buscando...
                            </div>
                        ) : results.length === 0 ? (
                            <p className="px-3 py-2.5 text-sm text-muted-foreground">
                                No se encontraron lugares.
                            </p>
                        ) : (
                            <ul id={listId} role="listbox" aria-label="Lugares" className="max-h-72 overflow-y-auto p-1">
                                {results.map((result, index) => (
                                    <li
                                        key={result.id}
                                        id={`${listId}-option-${index}`}
                                        role="option"
                                        aria-selected={index === activeIndex}
                                        onMouseEnter={() => setActiveIndex(index)}
                                        onClick={() => select(result)}
                                        className={cn(
                                            "flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm",
                                            index === activeIndex && "bg-marker-soft text-foreground",
                                        )}
                                    >
                                        <SearchIcon
                                            className="size-3.5 shrink-0 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate">{result.label}</span>
                                            {result.categories.length > 0 ? (
                                                <span className="block truncate text-xs text-muted-foreground">
                                                    {result.categories.slice(0, 2).join(" · ")}
                                                </span>
                                            ) : null}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <p className="border-t px-3 py-1.5 text-[0.7rem] text-muted-foreground">
                            Con tecnología de MapTiler
                        </p>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
