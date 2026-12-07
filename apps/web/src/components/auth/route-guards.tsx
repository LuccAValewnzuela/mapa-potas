import { useMe } from "@/hooks/use-auth";
import { Loader2Icon } from "lucide-react";
import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

function CheckingSession() {
  return (
    <div className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
      <Loader2Icon className="size-4 animate-spin" />
      Checking your session...
    </div>
  );
}

export function RequireLinked({ children }: { children: ReactNode }) {
  const me = useMe();
  if (me.isPending) return <CheckingSession />;
  if (me.data?.needsLink) return <Navigate to="/link" replace />;
  return <>{children}</>;
}

export function RequireUser({ children }: { children: ReactNode }) {
    const me = useMe();
    if (me.isPending) return <CheckingSession />;
    if (!me.data) return <Navigate to="/register" replace />;
    if (me.data.needsLink) return <Navigate to="/link" replace />;
    return <>{children}</>;
}

export function RequireSetup({ children }: { children: ReactNode }) {
  const me = useMe();
  if (me.isPending) return <CheckingSession />;
  if (!me.data) return <Navigate to="/register" replace />;
  if (!me.data.needsLink) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const me = useMe();
  if (me.isPending) return <CheckingSession />;
  if (!me.data) return <Navigate to="/register" replace />;
  if (me.data.role !== "admin" || me.data.status !== "active") {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}
