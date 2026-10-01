"use client";

import * as Icons from "lucide-react";
import { useActionState } from "react";
import type { GroupWithPermissions } from "@/lib/db/repositories/group.repository";

type Props = {
  action: (prev: any, formData: FormData) => Promise<any>;
  groups: GroupWithPermissions[];
  defaultGroupIds?: string[];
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
  groups,
  defaultGroupIds = [],
  submitLabel,
  defaultValues = {},
  showActive = false,
  showPassword = true,
}: Props) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form action={formAction} className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-y-auto pr-2 pb-4">
        <div className="grid md:grid-cols-3 gap-8">
      
      {/* Esquerda: Informações do usuário */}
      <div className="col-span-1 flex flex-col gap-5">
        {state?.error && (
          <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-600 shrink-0">
            {state.error}
          </p>
        )}

        {/* Nome */}
        <div className="flex flex-col gap-1 shrink-0">
          <label htmlFor="name" className="text-sm font-medium text-gray-700">
            Nome completo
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
        <div className="flex flex-col gap-1 shrink-0">
          <label
            htmlFor="username"
            className="text-sm font-medium text-gray-700"
          >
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
            <p className="text-xs text-red-600">
              {state.fieldErrors.username}
            </p>
          )}
        </div>

        {/* Senha */}
        <div className="flex flex-col gap-1 shrink-0">
          <label
            htmlFor="password"
            className="text-sm font-medium text-gray-700"
          >
            {showPassword && !defaultValues.username
              ? "Senha"
              : "Nova senha (em branco = manter)"}
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required={!defaultValues.username}
            className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
          />
          {state?.fieldErrors?.password && (
            <p className="text-xs text-red-600">
              {state.fieldErrors.password}
            </p>
          )}
        </div>

        {/* Perfil */}
        <div className="flex flex-col gap-1 shrink-0">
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
          <div className="flex flex-col gap-1 shrink-0">
            <label
              htmlFor="active"
              className="text-sm font-medium text-gray-700"
            >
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
      </div>

      {/* Direita: Grupos de acesso */}
      <div className="md:col-span-2 flex flex-col gap-3">
        <p className="text-sm font-medium text-gray-700 shrink-0">Grupos de acesso</p>
        {groups.length > 0 ? (
          <div className="flex-1 rounded-lg border border-gray-200 bg-gray-50/50 p-5">
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 content-start">
              {groups.map((group) => {
                const Icon = (Icons as any)[group.icon || "Shield"] || Icons.Shield;
                return (
                  <label
                    key={group.id}
                    title={group.description || undefined}
                    className="group flex items-center cursor-pointer rounded-md border px-4 h-12 shadow-sm transition-all bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50 has-checked:bg-blue-600 has-checked:border-blue-600 has-checked:hover:bg-blue-700"
                  >
                    <input
                      type="checkbox"
                      name="groupIds"
                      value={group.id}
                      defaultChecked={defaultGroupIds.includes(group.id)}
                      className="sr-only"
                    />
                    <Icon className="w-5 h-5 mr-3 shrink-0 text-gray-400 group-has-checked:text-blue-200 transition-colors" />
                    <span className="flex-1 min-w-0 text-left text-sm font-medium text-gray-700 group-has-checked:text-white truncate">
                      {group.name}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center rounded-lg border border-gray-200 bg-gray-50/50 text-sm text-gray-500">
            Nenhum grupo de acesso criado.
          </div>
        )}
      </div>
      
        </div>
      </div>

      <div className="flex gap-3 pt-4 shrink-0 border-t border-gray-100">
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

