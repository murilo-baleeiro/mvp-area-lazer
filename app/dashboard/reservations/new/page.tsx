import { placeRepository } from "@/lib/db/repositories/place.repository";
import { customerRepository } from "@/lib/db/repositories/customer.repository";
import { createReservationAction } from "@/lib/admin/reservation-actions";
import ReservationForm from "../_components/reservation-form";

export default async function NewReservationPage() {
  const places = await placeRepository.findAll();
  const customers = await customerRepository.findAll();

  return (
    <div className="w-full h-screen p-8 flex flex-col overflow-hidden">
      <div className="mb-6 shrink-0">
        <h1 className="text-xl font-semibold text-gray-900">Nova Reserva</h1>
        <p className="mt-1 text-sm text-gray-500">
          Vincule um cliente a um local em uma data específica
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm flex flex-col flex-1 min-h-0">
        <ReservationForm
          action={createReservationAction}
          submitLabel="Criar reserva"
          places={places}
          customers={customers}
        />
      </div>
    </div>
  );
}
