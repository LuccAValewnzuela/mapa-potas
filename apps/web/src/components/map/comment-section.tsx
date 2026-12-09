import { useLoginDialog } from "@/components/auth/login-dialog-context";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/user-avatar";
import { useMe } from "@/hooks/use-auth";
import { useCreateComment, useDeleteComment } from "@/hooks/use-comments";
import { isApiError, userAvatarUrl, type Comment } from "@/lib/api";
import { cn, formatEventDate } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    Loader2Icon,
    MessageCircleIcon,
    RotateCcwIcon,
    Trash2Icon,
} from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const commentSchema = z.object({
    body: z
        .string()
        .trim()
        .min(1, "Escribe un comentario")
        .max(1000, "El comentario debe tener 1000 caracteres o menos"),
});

type CommentValues = z.infer<typeof commentSchema>;

type CommentSectionProps = {
    eventId: string;
    comments: Comment[];
    isLoading: boolean;
    isError: boolean;
    error?: unknown;
    onRetry: () => void;
};

function toErrorMessage(error: unknown, fallback: string) {
    return isApiError(error) ? error.message : fallback;
}

type CommentComposerProps = {
    eventId: string;
    parentId?: string | null;
    placeholder: string;
    submitLabel: string;
    autoFocus?: boolean;
    onCancel?: () => void;
    onSubmitted?: () => void;
};

function CommentComposer({
    eventId,
    parentId = null,
    placeholder,
    submitLabel,
    autoFocus = false,
    onCancel,
    onSubmitted,
}: CommentComposerProps) {
    const createComment = useCreateComment(eventId);
    const textareaId = useId();
    const [submitError, setSubmitError] = useState<string | null>(null);
    const form = useForm<CommentValues>({
        resolver: zodResolver(commentSchema),
        defaultValues: { body: "" },
    });
    const bodyError = form.formState.errors.body?.message;

    async function onSubmit(values: CommentValues) {
        setSubmitError(null);
        try {
            await createComment.mutateAsync({
                body: values.body,
                parentId: parentId ?? null,
            });
            form.reset();
            toast.success(parentId ? "Respuesta añadida" : "Comentario añadido");
            onSubmitted?.();
        } catch (error) {
            setSubmitError(toErrorMessage(error, "No se pudo añadir el comentario"));
        }
    }

    return (
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-2">
            <Textarea
                id={textareaId}
                placeholder={placeholder}
                maxLength={1000}
                autoFocus={autoFocus}
                aria-invalid={Boolean(bodyError)}
                disabled={createComment.isPending}
                {...form.register("body")}
            />
            {bodyError ? <p className="text-xs text-destructive">{bodyError}</p> : null}
            {submitError ? (
                <p className="text-xs text-destructive" role="alert">
                    {submitError}
                </p>
            ) : null}
            <div className="flex items-center gap-2">
                <Button type="submit" variant="accent" size="xs" disabled={createComment.isPending}>
                    {createComment.isPending ? (
                        <>
                            <Loader2Icon className="animate-spin" />
                            Publicando...
                        </>
                    ) : (
                        submitLabel
                    )}
                </Button>
                {onCancel ? (
                    <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        onClick={onCancel}
                        disabled={createComment.isPending}
                    >
                        Cancelar
                    </Button>
                ) : null}
            </div>
        </form>
    );
}

type CommentItemProps = {
    comment: Comment;
    canComment: boolean;
    canDelete: boolean;
    replyOpen: boolean;
    isDeleting: boolean;
    onToggleReply: () => void;
    onDelete: () => void;
    children?: ReactNode;
};

function CommentItem({
    comment,
    canComment,
    canDelete,
    replyOpen,
    isDeleting,
    onToggleReply,
    onDelete,
    children,
}: CommentItemProps) {
    const isReply = comment.parentId !== null;

    return (
        <div className={cn("flex gap-2 border-b border-border/50 pb-3", isReply && "pl-2")}>
            <UserAvatar
                displayName={comment.displayName}
                src={userAvatarUrl(comment.username, comment.avatarKey)}
                className="size-6 text-[10px]"
            />
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span className="font-medium">{comment.displayName}</span>
                    <span className="text-muted-foreground">@{comment.username}</span>
                    <time
                        className="text-muted-foreground"
                        dateTime={comment.createdAt}
                    >
                        {formatEventDate(comment.createdAt)}
                    </time>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm">
                    {comment.body}
                </p>
                <div className="mt-1 flex items-center gap-1">
                    {canComment && !isReply ? (
                        <Button
                            type="button"
                            size="xs"
                            variant="ghost"
                            onClick={onToggleReply}
                        >
                            {replyOpen ? (
                                "Cerrar respuesta"
                            ) : (
                                <>
                                    <MessageCircleIcon />
                                    Responder
                                </>
                            )}
                        </Button>
                    ) : null}
                    {canDelete ? (
                        <Button
                            type="button"
                            size="icon-xs"
                            variant="destructive"
                            title={isReply ? "Eliminar respuesta" : "Eliminar comentario"}
                            aria-label={isReply ? "Eliminar respuesta" : "Eliminar comentario"}
                            onClick={onDelete}
                            disabled={isDeleting}
                        >
                            <Trash2Icon />
                        </Button>
                    ) : null}
                </div>
                {replyOpen ? <div className="mt-2">{children}</div> : null}
            </div>
        </div>
    );
}

export function CommentSection({
    eventId,
    comments,
    isLoading,
    isError,
    error,
    onRetry,
}: CommentSectionProps) {
    const meQuery = useMe();
    const { openLoginDialog } = useLoginDialog();
    const deleteComment = useDeleteComment(eventId);
    const [replyingToId, setReplyingToId] = useState<string | null>(null);

    const me = meQuery.data;
    const canComment = me?.status === "active";
    const canDelete = Boolean(me && me.status === "active" && me.role === "admin");

    const rootComments = comments.filter((comment) => comment.parentId === null);
    const repliesByParent = new Map<string, Comment[]>();
    for (const comment of comments) {
        if (comment.parentId === null) continue;
        const replies = repliesByParent.get(comment.parentId) ?? [];
        replies.push(comment);
        repliesByParent.set(comment.parentId, replies);
    }
    const rootIds = new Set(rootComments.map((comment) => comment.id));
    const orphanReplies = comments.filter(
        (comment) => comment.parentId !== null && !rootIds.has(comment.parentId),
    );

    function handleDelete(comment: Comment) {
        deleteComment.mutate(comment.id, {
            onSuccess: () => {
                const message = comment.parentId
                    ? "Respuesta eliminada"
                    : repliesByParent.has(comment.id)
                      ? "Comentario y respuestas eliminados"
                      : "Comentario eliminado";
                toast.success(message);
                if (replyingToId === comment.id) setReplyingToId(null);
            },
            onError: (deleteError) => {
                toast.error(toErrorMessage(deleteError, "No se pudo eliminar el comentario"));
            },
        });
    }

    let content: ReactNode;
    if (isLoading) {
        content = (
            <p
                className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"
                role="status"
            >
                <Loader2Icon className="size-4 animate-spin" />
                Cargando comentarios...
            </p>
        );
    } else if (isError) {
        content = (
            <div
                className="mt-2 flex flex-wrap items-center gap-2 rounded-md border border-dashed p-3 text-sm text-muted-foreground"
                role="alert"
            >
                <span>{toErrorMessage(error, "No se pudieron cargar los comentarios")}</span>
                <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={onRetry}
                >
                    <RotateCcwIcon />
                    Reintentar
                </Button>
            </div>
        );
    } else {
        content = (
            <>
                {meQuery.isPending ? (
                    <p className="mt-2 text-sm text-muted-foreground">
                        Comprobando tu sesión...
                    </p>
                ) : canComment ? (
                    <div className="mt-2">
                        <CommentComposer
                            eventId={eventId}
                            placeholder="Escribe un comentario..."
                            submitLabel="Publicar comentario"
                        />
                    </div>
                ) : me ? (
                    <p className="mt-2 text-sm text-muted-foreground">
                        Solo los usuarios activos pueden comentar.
                    </p>
                ) : (
                    <div className="mt-2 flex flex-col gap-2">
                        <p className="text-sm text-muted-foreground">
                            Inicia sesión para unirte a la conversación.
                        </p>
                        <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            onClick={openLoginDialog}
                        >
                            Iniciar sesión
                        </Button>
                    </div>
                )}

                {rootComments.length === 0 && orphanReplies.length === 0 ? (
                    <div className="mt-3 rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                        Aún no hay comentarios
                    </div>
                ) : (
                    <div className="mt-3 flex flex-col gap-4">
                        {rootComments.map((comment) => {
                            const replies = repliesByParent.get(comment.id) ?? [];
                            return (
                                <div key={comment.id} className="flex flex-col gap-3">
                                    <CommentItem
                                        comment={comment}
                                        canComment={canComment}
                                        canDelete={canDelete}
                                        replyOpen={replyingToId === comment.id}
                                        isDeleting={deleteComment.isPending}
                                        onToggleReply={() =>
                                            setReplyingToId((current) =>
                                                current === comment.id ? null : comment.id,
                                            )
                                        }
                                        onDelete={() => handleDelete(comment)}
                                    >
                                        <CommentComposer
                                            eventId={eventId}
                                            parentId={comment.id}
                                            placeholder={`Responde a ${comment.displayName}...`}
                                            submitLabel="Publicar respuesta"
                                            autoFocus
                                            onCancel={() => setReplyingToId(null)}
                                            onSubmitted={() => setReplyingToId(null)}
                                        />
                                    </CommentItem>
                                    {replies.length > 0 ? (
                                        <div className="ml-8 flex flex-col gap-3 border-l pl-3">
                                            {replies.map((reply) => (
                                                <CommentItem
                                                    key={reply.id}
                                                    comment={reply}
                                                    canComment={canComment}
                                                    canDelete={canDelete}
                                                    replyOpen={false}
                                                    isDeleting={deleteComment.isPending}
                                                    onToggleReply={() => undefined}
                                                    onDelete={() => handleDelete(reply)}
                                                />
                                            ))}
                                        </div>
                                    ) : null}
                                </div>
                            );
                        })}
                        {orphanReplies.map((comment) => (
                            <CommentItem
                                key={comment.id}
                                comment={comment}
                                canComment={canComment}
                                canDelete={canDelete}
                                replyOpen={false}
                                isDeleting={deleteComment.isPending}
                                onToggleReply={() => undefined}
                                onDelete={() => handleDelete(comment)}
                            />
                        ))}
                    </div>
                )}
            </>
        );
    }

    return (
        <section>
            <h3 className="text-sm font-semibold">Comentarios</h3>
            {content}
        </section>
    );
}
