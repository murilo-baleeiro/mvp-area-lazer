import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { userRepository } from "@/lib/db/repositories/user.repository";
import { groupRepository } from "@/lib/db/repositories/group.repository";
import { updateUserAction } from "@/lib/admin/user-actions";
import UserForm from "../_components/user-form";

export const metadata: Metadata = { title: "Editar Usuário | Área Lazer" };

type Props = { params: Promise<{ id: string }> };

export default async function EditUserPage({ params }: Props) {
  const { id } = await params;
  const [user, groups, groupIds] = await Promise.all([
    userRepository.findById(id),
    groupRepository.findAll(),
    groupRepository.getUserGroupIds(id),
  ]);

  if (!user) notFound();

  // Bind do userId no server action
  const updateAction = updateUserAction.bind(null, id);

  return (
    <div className="w-full h-screen p-8 flex flex-col overflow-hidden">
      <div className="mb-6 shrink-0">
        <h1 className="text-xl font-semibold text-gray-900">Editar usuário</h1>
        <p className="mt-1 text-sm text-gray-500">
          Editando: <strong>{user.name}</strong>
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm flex flex-col flex-1 min-h-0">
        <UserForm
          action={updateAction}
          groups={groups}
          defaultGroupIds={groupIds}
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

