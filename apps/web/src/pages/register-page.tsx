import { useLoginDialog } from "@/components/auth/login-dialog-context";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMe, useRegister } from "@/hooks/use-auth";
import { isApiError } from "@/lib/api";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Navigate, useNavigate } from "react-router-dom";
import { z } from "zod";

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_ñ]{3,20}$/i, "Usa de 3 a 20 caracteres: letras, números, _"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(128),
});

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const me = useMe();
  const register = useRegister();
  const navigate = useNavigate();
  const { openLoginDialog } = useLoginDialog();
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: "", password: "" },
  });

  if (!me.isPending && me.data) {
    return <Navigate to={me.data.needsLink ? "/link" : "/"} replace />;
  }

  function onSubmit(values: RegisterValues) {
    register.mutate(values, {
      onSuccess: () => navigate("/link", { replace: true }),
    });
  }

  const errorMessage = register.error
    ? isApiError(register.error)
      ? register.error.message
      : "No se pudo crear la cuenta"
    : null;

  return (
    <div className="flex h-full items-center justify-center overflow-auto p-4">
      <Card className="w-full max-w-sm bg-gradient-to-b from-card to-marker-soft/15 ring-marker-border/30">
        <CardHeader>
          <CardTitle>Crear cuenta</CardTitle>
          <CardDescription>
            Elige un nick y una contraseña. A continuación vincularás la cuenta a un usuario
            pendiente creado por un administrador.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="register-username">Nick</Label>
              <Input
                id="register-username"
                autoComplete="username"
                autoFocus
                {...form.register("username")}
              />
              {form.formState.errors.username ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.username.message}
                </p>
              ) : null}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="register-password">Contraseña</Label>
              <Input
                id="register-password"
                type="password"
                autoComplete="new-password"
                {...form.register("password")}
              />
              {form.formState.errors.password ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.password.message}
                </p>
              ) : null}
            </div>
            {errorMessage ? <p className="text-sm text-destructive">{errorMessage}</p> : null}
            <Button type="submit" variant="accent" disabled={register.isPending}>
              {register.isPending ? "Creando..." : "Crear cuenta"}
            </Button>
            <Button type="button" variant="link" onClick={openLoginDialog}>
              ¿Ya tienes una cuenta? Inicia sesión
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
