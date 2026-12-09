export { cn } from "cn"

export function formatEventDate(value: string) {
    return new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(new Date(value));
}

const USER_STATUS_LABELS: Record<string, string> = {
    pending: "pendiente",
    active: "activo",
    rejected: "rechazado",
};

const USER_ROLE_LABELS: Record<string, string> = {
    member: "miembro",
    admin: "admin",
};

export function formatUserStatus(status: string) {
    return USER_STATUS_LABELS[status] ?? status;
}

export function formatUserRole(role: string) {
    return USER_ROLE_LABELS[role] ?? role;
}