import { notFound } from "next/navigation";
import { ownerRepository } from "@/lib/db/repositories/owner.repository";
import { updateOwnerAction } from "@/lib/admin/owner-actions";
import OwnerForm from "../_components/owner-form";
import { requirePermission } from "@/lib/auth/guards";

type Props = { params: Promise<{ id: string }> };

export default async function EditOwnerPage({ params }: Props) {
  await requirePermission("LOCAIS_GERENCIAR");

  const { id } = await params;
  const owner = await ownerRepository.findById(id);

  if (!owner) {
    notFound();
  }

  const updateAction = updateOwnerAction.bind(null, id);

  return (
    <div className="w-full h-screen p-8 flex flex-col overflow-hidden">
      <div className="mb-6 shrink-0">
        <h1 className="text-xl font-semibold text-gray-900">Editar Proprietário</h1>
        <p className="mt-1 text-sm text-gray-500">
          Editando informações de: <strong>{owner.name}</strong>
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm flex flex-col flex-1 min-h-0">
        <OwnerForm
          action={updateAction}
          submitLabel="Salvar alterações"
          defaultValues={owner}
        />
      </div>
    </div>
  );
}
