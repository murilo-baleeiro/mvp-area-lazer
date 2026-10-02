import type { Metadata } from "next";
import Link from "next/link";
import * as Icons from "lucide-react";
import { ownerRepository } from "@/lib/db/repositories/owner.repository";
import { deleteOwnerAction } from "@/lib/admin/owner-actions";
import { requirePermission } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Proprietários | Área Lazer" };

export default async function OwnersPage() {
  await requirePermission("LOCAIS_VER");

  const owners = await ownerRepository.findAll();

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Proprietários</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gerencie sua base de Proprietários e contatos
          </p>
        </div>
        <Link
          href="/dashboard/owners/new"
          className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 transition-colors"
        >
          Novo Proprietário
        </Link>
      </div>

      {owners.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 mb-4">
            <Icons.Users className="h-6 w-6 text-gray-400" />
          </div>
          <h3 className="text-sm font-medium text-gray-900">Nenhum Proprietário cadastrado</h3>
          <p className="mt-1 text-sm text-gray-500">
            Comece adicionando Proprietários manualmente ou aguarde a integração com o WhatsApp.
          </p>
          <div className="mt-6">
            <Link
              href="/dashboard/owners/new"
              className="inline-flex items-center rounded-md bg-gray-900 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
            >
              <Icons.Plus className="-ml-0.5 mr-1.5 h-5 w-5" aria-hidden="true" />
              Cadastrar Proprietário
            </Link>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden bg-white shadow-sm ring-1 ring-gray-300 sm:rounded-lg">
          <table className="min-w-full divide-y divide-gray-300">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6">
                  Proprietário
                </th>
                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                  Contato
                </th>
                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                  Data de Cadastro
                </th>
                <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {owners.map((owner) => (
                <tr key={owner.id}>
                  <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center">
                        <Icons.User className="h-4 w-4 text-gray-500" />
                      </div>
                      <div>
                        {owner.name}
                        {owner.document && (
                          <span className="block text-xs font-normal text-gray-400">
                            Doc: {owner.document}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                    <div className="flex flex-col">
                      <span className="flex items-center gap-1.5 text-gray-900">
                        <Icons.Phone className="h-3.5 w-3.5 text-gray-400" />
                        {owner.phone}
                      </span>
                      {owner.email && (
                        <span className="flex items-center gap-1.5 mt-0.5 text-xs">
                          <Icons.Mail className="h-3.5 w-3.5 text-gray-400" />
                          {owner.email}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                    {new Date(owner.createdAt).toLocaleDateString("pt-BR")}
                  </td>
                  <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                    <div className="flex justify-end gap-3">
                      <Link
                        href={`/dashboard/owners/${owner.id}`}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        Editar
                      </Link>
                      <form
                        action={async () => {
                          "use server";
                          await deleteOwnerAction(owner.id);
                        }}
                      >
                        <button
                          type="submit"
                          className="text-red-600 hover:text-red-900"
                        >
                          Excluir
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
