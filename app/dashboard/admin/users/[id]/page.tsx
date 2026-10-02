import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { userRepository } from "@/lib/db/repositories/user.repository";
import { updateUserAction } from "@/lib/admin/user-actions";
import UserForm from "../_components/user-form";

export const metadata: Metadata = { title: "Editar Usuário | Área Lazer" };

type Props = { params: Promise<{ id: string }> };

export default async function EditUserPage({ params }: Props) {
  const { id } = await params;
  const user = await userRepository.findById(id);

  if (!user) notFound();

  // Bind do userId no server action
  const updateAction = updateUserAction.bind(null, id);

  return (
    <div className="p-8 max-w-lg">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Editar usuário</h1>
        <p className="mt-1 text-sm text-gray-500">
          Editando: <strong>{user.name}</strong>
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <UserForm
          action={updateAction}
          submitLabel="Salvar alterações"
          showActive
          defaultValues={{
            name: user.name,
            username: user.username,
            role: user.role,
            active: user.active,
          }}
        />
      </div>
    </div>
  );
}
