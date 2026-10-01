import type { Metadata } from "next";
import { groupRepository } from "@/lib/db/repositories/group.repository";
import { createUserAction } from "@/lib/admin/user-actions";
import UserForm from "../_components/user-form";

export const metadata: Metadata = { title: "Novo Usuário | Área Lazer" };

export default async function NewUserPage() {
  const groups = await groupRepository.findAll();

  return (
    <div className="w-full h-screen p-8 flex flex-col overflow-hidden">
      <div className="mb-6 shrink-0">
        <h1 className="text-xl font-semibold text-gray-900">Novo usuário</h1>
        <p className="mt-1 text-sm text-gray-500">
          Preencha os dados para cadastrar um novo usuário
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm flex flex-col flex-1 min-h-0">
        <UserForm
          action={createUserAction}
          groups={groups}
          submitLabel="Criar usuário"
        />
      </div>
    </div>
  );
}

