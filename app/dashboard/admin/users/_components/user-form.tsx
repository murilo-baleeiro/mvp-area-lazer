"use client";

import { useActionState } from "react";

type Props = {
  action: (prev: any, formData: FormData) => Promise<any>;
  submitLabel: string;
  defaultValues?: {
    name?: string;
    username?: string;
    role?: string;
    active?: boolean;
  };
  showActive?: boolean;
  showPassword?: boolean;
};

export default function UserForm({
  action,
  submitLabel,
  defaultValues = {},
  showActive = false,
  showPassword = true,
}: Props) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state?.error && (
        <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-600">
          {state.error}
        </p>
      )}

      {/* Nome */}
      <div className="flex flex-col gap-1">
        <label htmlFor="name" className="text-sm font-medium text-gray-700">
          Nome{" "}
          <span className="text-xs font-normal">
            (exibido ao atender clientes)
          </span>
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          defaultValue={defaultValues.name}
          className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
        />
        {state?.fieldErrors?.name && (
          <p className="text-xs text-red-600">{state.fieldErrors.name}</p>
        )}
      </div>

      {/* Usuário */}
      <div className="flex flex-col gap-1">
        <label htmlFor="username" className="text-sm font-medium text-gray-700">
          Nome de usuário
        </label>
        <input
          id="username"
          name="username"
          type="text"
          required={!defaultValues.username}
          readOnly={!!defaultValues.username}
          defaultValue={defaultValues.username}
          className={`rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500 ${
            defaultValues.username ? "bg-gray-50 text-gray-500" : ""
          }`}
        />
        {state?.fieldErrors?.username && (
          <p className="text-xs text-red-600">{state.fieldErrors.username}</p>
        )}
      </div>

      {/* Senha */}
      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-sm font-medium text-gray-700">
          {showPassword && !defaultValues.username
            ? "Senha"
            : "Nova senha (em branco = manter)"}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required={!defaultValues.username}
          minLength={8}
          className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
        />
        <p className="text-xs text-gray-400">
          Mínimo 8 caracteres, ao menos 1 letra e 1 número.
        </p>
        {state?.fieldErrors?.password && (
          <p className="text-xs text-red-600">{state.fieldErrors.password}</p>
        )}
      </div>

      {/* Perfil */}
      <div className="flex flex-col gap-1">
        <label htmlFor="role" className="text-sm font-medium text-gray-700">
          Perfil
        </label>
        <select
          id="role"
          name="role"
          defaultValue={defaultValues.role ?? "OPERATOR"}
          className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
        >
          <option value="OPERATOR">Operador</option>
          <option value="ADMIN">Administrador</option>
        </select>
      </div>

      {/* Status (só na edição) */}
      {showActive && (
        <div className="flex flex-col gap-1">
          <label htmlFor="active" className="text-sm font-medium text-gray-700">
            Status
          </label>
          <select
            id="active"
            name="active"
            defaultValue={defaultValues.active !== false ? "true" : "false"}
            className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
          >
            <option value="true">Ativo</option>
            <option value="false">Inativo</option>
          </select>
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-60 transition-colors"
        >
          {pending ? "Salvando..." : submitLabel}
        </button>
        <a
          href="/dashboard/admin/users"
          className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          Cancelar
        </a>
      </div>
    </form>
  );
}
