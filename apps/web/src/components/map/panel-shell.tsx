import { ArrowLeftIcon, XIcon } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Button } from "../ui/button";

type PanelShellProps = {
    title: ReactNode;
    subtitle?: ReactNode;
    onClose: () => void;
    onBack?: () => void;
    children: ReactNode;
};

export function PanelShell({ title, subtitle, onClose, onBack, children }: PanelShellProps) {
    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") onClose();
        }

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    return (
        <aside className="app-surface absolute inset-y-3 right-3 z-[1000] flex w-[calc(100%-1.5rem)] animate-in flex-col overflow-hidden rounded-xl slide-in-from-right-4 duration-200 sm:inset-y-4 sm:right-4 sm:max-w-sm">
            <header className="relative flex shrink-0 items-start gap-2 border-b bg-card/60 p-4">
                {onBack ? (
                    <Button type="button" variant="ghost" size="icon" onClick={onBack} aria-label="Atrás">
                        <ArrowLeftIcon />
                    </Button>
                ) : null}
                <div className="min-w-0 flex-1">
                    <h2 className="truncate text-xl font-semibold tracking-tight">{title}</h2>
                    {subtitle ? (
                        <div className="mt-1 text-sm text-muted-foreground">{subtitle}</div>
                    ) : null}
                </div>
                <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Cerrar panel">
                    <XIcon />
                </Button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>
        </aside>
    );
}
