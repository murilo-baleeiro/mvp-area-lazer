import type { Metadata } from "next";
import { createUserAction } from "@/lib/admin/user-actions";
import UserForm from "../_components/user-form";

export const metadata: Metadata = { title: "Novo Usuário | Área Lazer" };

export default async function NewUserPage() {
  return (
    <div className="p-8 max-w-lg">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Novo usuário</h1>
        <p className="mt-1 text-sm text-gray-500">
          Preencha os dados para cadastrar um novo usuário
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <UserForm
          action={createUserAction}
          submitLabel="Criar usuário"
        />
      </div>
    </div>
  );
}
