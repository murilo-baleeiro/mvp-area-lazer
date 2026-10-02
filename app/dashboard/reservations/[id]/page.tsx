import { notFound } from "next/navigation";
import { reservationRepository } from "@/lib/db/repositories/reservation.repository";
import { placeRepository } from "@/lib/db/repositories/place.repository";
import { customerRepository } from "@/lib/db/repositories/customer.repository";
import { updateReservationAction } from "@/lib/admin/reservation-actions";
import ReservationForm from "../_components/reservation-form";

type Props = { params: Promise<{ id: string }> };

export default async function EditReservationPage({ params }: Props) {
  const { id } = await params;
  
  const [reservation, places, customers] = await Promise.all([
    reservationRepository.findById(id),
    placeRepository.findAll(),
    customerRepository.findAll(),
  ]);

  if (!reservation) {
    notFound();
  }

  const updateAction = updateReservationAction.bind(null, id);

  return (
    <div className="w-full h-screen p-8 flex flex-col overflow-hidden">
      <div className="mb-6 shrink-0">
        <h1 className="text-xl font-semibold text-gray-900">Editar Reserva</h1>
        <p className="mt-1 text-sm text-gray-500">
          Atualize os dados e o status da reserva ou pagamento
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm flex flex-col flex-1 min-h-0">
        <ReservationForm
          action={updateAction}
          submitLabel="Salvar alterações"
          places={places}
          customers={customers}
          defaultValues={reservation}
        />
      </div>
    </div>
  );
}
