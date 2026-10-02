import { createPlaceAction } from "@/lib/admin/place-actions";
import { ownerRepository } from "@/lib/db/repositories/owner.repository";
import PlaceForm from "../_components/place-form";

export default async function NewPlacePage() {
  const owners = await ownerRepository.findAll();
  return (
    <div className="w-full h-screen p-8 flex flex-col overflow-hidden">
      <div className="mb-6 shrink-0">
        <h1 className="text-xl font-semibold text-gray-900">Novo Local</h1>
        <p className="mt-1 text-sm text-gray-500">
          Cadastre um novo estabelecimento para locação
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm flex flex-col flex-1 min-h-0">
        <PlaceForm action={createPlaceAction} submitLabel="Cadastrar local" owners={owners} />
      </div>
    </div>
  );
}
