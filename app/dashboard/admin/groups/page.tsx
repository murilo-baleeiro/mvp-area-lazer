import type { Metadata } from "next";
import Link from "next/link";
import * as Icons from "lucide-react";
import { groupRepository } from "@/lib/db/repositories/group.repository";
import { PERMISSION_LABELS } from "@/lib/auth/permissions";
import { deleteGroupAction } from "@/lib/admin/group-actions";

export const metadata: Metadata = { title: "Grupos de Acesso | Área Lazer" };

export default async function GroupsPage() {
  const groups = await groupRepository.findAll();

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            Grupos de Acesso
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Crie grupos e defina as permissões de cada um
          </p>
        </div>
        <Link
          href="/dashboard/admin/groups/new"
          className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 transition-colors"
        >
          Novo grupo
        </Link>
      </div>

      {groups.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center">
          <p className="text-sm text-gray-500">Nenhum grupo criado ainda.</p>
          <Link
            href="/dashboard/admin/groups/new"
            className="mt-3 inline-block text-sm text-gray-900 underline"
          >
            Criar primeiro grupo
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((group) => {
            const Icon = (Icons as any)[group.icon || "Shield"] || Icons.Shield;
            return (
              <div
                key={group.id}
                className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 text-gray-600 shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <h2 className="text-sm font-semibold text-gray-900">
                        {group.name}
                      </h2>
                      <span className="text-xs text-gray-400 ml-1">
                        • {group.permissions.length} permissão
                        {group.permissions.length !== 1 ? "ões" : ""}
                      </span>
                    </div>
                  {group.description && (
                    <p className="mt-0.5 text-sm text-gray-500">
                      {group.description}
                    </p>
                  )}
                  {group.permissions.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {group.permissions.map((perm) => (
                        <span
                          key={perm}
                          className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-600"
                        >
                          {PERMISSION_LABELS[perm as keyof typeof PERMISSION_LABELS] ?? perm}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 ml-4 shrink-0">
                  <Link
                    href={`/dashboard/admin/groups/${group.id}`}
                    className="text-xs text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    Editar
                  </Link>
                  <form
                    action={async () => {
                      "use server";
                      await deleteGroupAction(group.id);
                    }}
                  >
                    <button
                      type="submit"
                      className="text-xs text-red-500 hover:text-red-700 transition-colors"
                    >
                      Excluir
                    </button>
                  </form>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

