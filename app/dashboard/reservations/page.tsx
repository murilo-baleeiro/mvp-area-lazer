import type { Metadata } from "next";
import Link from "next/link";
import * as Icons from "lucide-react";
import { reservationRepository } from "@/lib/db/repositories/reservation.repository";
import { deleteReservationAction } from "@/lib/admin/reservation-actions";
import { requirePermission } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Reservas | Área Lazer" };

const statusColors = {
  PENDENTE: "bg-yellow-100 text-yellow-800",
  CONFIRMADA: "bg-blue-100 text-blue-800",
  CONCLUIDA: "bg-green-100 text-green-800",
  CANCELADA: "bg-red-100 text-red-800",
};

const paymentColors = {
  PENDENTE: "bg-yellow-100 text-yellow-800",
  SINAL_PAGO: "bg-purple-100 text-purple-800",
  TOTAL_PAGO: "bg-green-100 text-green-800",
  REEMBOLSADO: "bg-gray-100 text-gray-800",
};

const formatCurrency = (cents: number) => {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
};

export default async function ReservationsPage() {
  await requirePermission("RESERVAS_VER");

  const reservations = await reservationRepository.findAllWithDetails();

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="mb-6 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Reservas</h1>
          <p className="mt-1 text-sm text-gray-500">
            Acompanhe o calendário de locações e pagamentos
          </p>
        </div>
        <Link
          href="/dashboard/reservations/new"
          className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 transition-colors"
        >
          Nova reserva
        </Link>
      </div>

      {reservations.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center flex-1">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 mb-4">
            <Icons.Calendar className="h-6 w-6 text-gray-400" />
          </div>
          <h3 className="text-sm font-medium text-gray-900">Nenhuma reserva encontrada</h3>
          <p className="mt-1 text-sm text-gray-500">
            Crie sua primeira reserva selecionando um local e um cliente.
          </p>
          <div className="mt-6">
            <Link
              href="/dashboard/reservations/new"
              className="inline-flex items-center rounded-md bg-gray-900 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-gray-700"
            >
              <Icons.Plus className="-ml-0.5 mr-1.5 h-5 w-5" aria-hidden="true" />
              Criar reserva
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-auto rounded-lg border border-gray-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-gray-300">
            <thead className="bg-gray-50 sticky top-0 z-10">
              <tr>
                <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6">
                  Data e Local
                </th>
                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                  Cliente
                </th>
                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                  Status
                </th>
                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">
                  Pagamento
                </th>
                <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {reservations.map((reservation) => {
                const startObj = new Date(`${reservation.startDate}T12:00:00Z`);
                const endObj = new Date(`${reservation.endDate}T12:00:00Z`);
                
                const startStr = startObj.toLocaleDateString("pt-BR");
                const endStr = endObj.toLocaleDateString("pt-BR");
                
                const dateDisplay = startStr === endStr ? startStr : `${startStr} a ${endStr}`;

                return (
                  <tr key={reservation.id}>
                    <td className="whitespace-nowrap py-4 pl-4 pr-3 sm:pl-6">
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-gray-900">
                          {dateDisplay}
                        </span>
                        <span className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                          <Icons.Clock className="w-3 h-3" />
                          {reservation.startTime} às {reservation.endTime}
                        </span>
                        <span className="text-xs font-medium text-indigo-600 mt-1">
                          📍 {reservation.placeName}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                      <div className="flex flex-col">
                        <span className="font-medium text-gray-900">{reservation.customerName}</span>
                        <span className="text-xs text-gray-400 mt-0.5">{reservation.customerPhone}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[reservation.status as keyof typeof statusColors]}`}>
                        {reservation.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm">
                      <div className="flex flex-col items-start gap-1">
                        <span className="font-semibold text-gray-900">
                          {formatCurrency(reservation.amount)}
                        </span>
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium tracking-wide ${paymentColors[reservation.paymentStatus as keyof typeof paymentColors]}`}>
                          {reservation.paymentStatus.replace("_", " ")}
                        </span>
                      </div>
                    </td>
                    <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                      <div className="flex justify-end gap-3">
                        <Link
                          href={`/dashboard/reservations/${reservation.id}`}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          Editar
                        </Link>
                        <form
                          action={async () => {
                            "use server";
                            await deleteReservationAction(reservation.id);
                          }}
                        >
                          <button
                            type="submit"
                            className="text-red-600 hover:text-red-900"
                          >
                            Excluir
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
