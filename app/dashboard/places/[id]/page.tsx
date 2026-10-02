import { notFound } from "next/navigation";
import { placeRepository } from "@/lib/db/repositories/place.repository";
import { ownerRepository } from "@/lib/db/repositories/owner.repository";
import { updatePlaceAction } from "@/lib/admin/place-actions";
import PlaceForm from "../_components/place-form";
import { requirePermission } from "@/lib/auth/guards";

type Props = { params: Promise<{ id: string }> };

export default async function EditPlacePage({ params }: Props) {
  await requirePermission("LOCAIS_GERENCIAR");

  const { id } = await params;
  const place = await placeRepository.findById(id);

  if (!place) {
    notFound();
  }

  const owners = await ownerRepository.findAll();
  const updateAction = updatePlaceAction.bind(null, id);

  return (
    <div className="w-full h-screen p-8 flex flex-col overflow-hidden">
      <div className="mb-6 shrink-0">
        <h1 className="text-xl font-semibold text-gray-900">Editar Local</h1>
        <p className="mt-1 text-sm text-gray-500">
          Editando informações de: <strong>{place.name}</strong>
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm flex flex-col flex-1 min-h-0">
        <PlaceForm
          action={updateAction}
          submitLabel="Salvar alterações"
          owners={owners}
          defaultValues={place}
        />
      </div>
    </div>
  );
}
