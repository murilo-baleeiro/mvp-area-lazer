import type { Metadata } from "next";
import Link from "next/link";
import { userRepository } from "@/lib/db/repositories/user.repository";
import { deleteUserAction } from "@/lib/admin/user-actions";

export const metadata: Metadata = { title: "Usuários | Área Lazer" };

export default async function UsersPage() {
  const { requirePermission } = await import("@/lib/auth/guards");
  await requirePermission("USUARIOS_VER");

  const users = await userRepository.findAll();

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Usuários</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gerencie os usuários do sistema
          </p>
        </div>
        <Link
          href="/dashboard/admin/users/new"
          className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 transition-colors"
        >
          Novo usuário
        </Link>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 text-left font-medium text-gray-500">
                Nome
              </th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">
                Usuário
              </th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">
                Perfil
              </th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">
                Status
              </th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-gray-400"
                >
                  Nenhum usuário cadastrado.
                </td>
              </tr>
            )}
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 font-medium text-gray-900">
                  {user.name}
                </td>
                <td className="px-4 py-3 text-gray-600">{user.username}</td>
                <td className="px-4 py-3">
                  {user.role === "ADMIN" ? (
                    <span className="inline-flex items-center rounded-full bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700">
                      Admin
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                      Operador
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {user.active ? (
                    <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                      Ativo
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-600">
                      Inativo
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <Link
                      href={`/dashboard/admin/users/${user.id}`}
                      className="text-xs text-gray-500 hover:text-gray-900 transition-colors"
                    >
                      Editar
                    </Link>
                    {user.role !== "ADMIN" && (
                      <form
                        action={async () => {
                          "use server";
                          await deleteUserAction(user.id);
                        }}
                      >
                        <button
                          type="submit"
                          className="text-xs text-red-500 hover:text-red-700 transition-colors"
                        >
                          Excluir
                        </button>
                      </form>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
