import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { groupRepository } from "@/lib/db/repositories/group.repository";
import { updateGroupAction } from "@/lib/admin/group-actions";
import GroupForm from "../_components/group-form";

export const metadata: Metadata = { title: "Editar Grupo | Área Lazer" };

type Props = { params: Promise<{ id: string }> };

export default async function EditGroupPage({ params }: Props) {
  const { id } = await params;
  const group = await groupRepository.findById(id);

  if (!group) notFound();

  const updateAction = updateGroupAction.bind(null, id);

  return (
    <div className="w-full h-screen p-8 flex flex-col overflow-hidden">
      <div className="mb-6 shrink-0">
        <h1 className="text-xl font-semibold text-gray-900">Editar grupo</h1>
        <p className="mt-1 text-sm text-gray-500">
          Editando permissões de: <strong>{group.name}</strong>
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm flex flex-col flex-1 min-h-0">
        <GroupForm
          action={updateAction}
          submitLabel="Salvar alterações"
          defaultValues={{
            name: group.name,
            description: group.description ?? undefined,
            permissions: group.permissions,
          }}
        />
      </div>
    </div>
  );
}
