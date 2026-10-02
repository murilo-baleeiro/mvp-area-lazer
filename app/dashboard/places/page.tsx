import type { Metadata } from "next";
import Link from "next/link";
import * as Icons from "lucide-react";
import { placeRepository } from "@/lib/db/repositories/place.repository";
import { deletePlaceAction } from "@/lib/admin/place-actions";

export const metadata: Metadata = { title: "Locais | Área Lazer" };

export default async function PlacesPage() {
  const places = await placeRepository.findAll();

  const formatCurrency = (cents: number) => {
    return (cents / 100).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  };

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Locais</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gerencie os estabelecimentos disponíveis para locação
          </p>
        </div>
        <Link
          href="/dashboard/places/new"
          className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 transition-colors"
        >
          Novo local
        </Link>
      </div>

      {places.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center">
          <p className="text-sm text-gray-500">Nenhum local cadastrado ainda.</p>
          <Link
            href="/dashboard/places/new"
            className="mt-3 inline-block text-sm text-gray-900 underline"
          >
            Cadastrar primeiro local
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {places.map((place) => (
            <div
              key={place.id}
              className="flex flex-col rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden"
            >
              <div className="p-5 flex-1">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-gray-900">
                      {place.name}
                    </h2>
                    <p className="mt-1 text-sm text-gray-500 flex items-center gap-1">
                      <Icons.MapPin className="w-4 h-4" />
                      <span className="truncate" title={place.address}>{place.address}</span>
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                      place.active
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {place.active ? "Ativo" : "Inativo"}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4 text-sm text-gray-600">
                  <div className="flex flex-col">
                    <span className="text-xs text-gray-400">Lotação</span>
                    <span className="font-medium text-gray-900">{place.maxCapacity} pessoas</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs text-gray-400">Valor base</span>
                    <span className="font-medium text-gray-900">{formatCurrency(place.price)}</span>
                  </div>
                  <div className="flex flex-col col-span-2">
                    <span className="text-xs text-gray-400">Proprietário</span>
                    <span className="font-medium text-gray-900">
                      {place.ownerName} <span className="text-gray-500 font-normal">({place.ownerPhone})</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-5 py-3 bg-gray-50 border-t border-gray-100">
                <Link
                  href={`/dashboard/places/${place.id}`}
                  className="text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors"
                >
                  Editar
                </Link>
                <form
                  action={async () => {
                    "use server";
                    await deletePlaceAction(place.id);
                  }}
                >
                  <button
                    type="submit"
                    className="text-sm font-medium text-red-600 hover:text-red-800 transition-colors"
                  >
                    Excluir
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
