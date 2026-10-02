"use client";

import { useActionState } from "react";
import Link from "next/link";
import * as Icons from "lucide-react";
import type { Place } from "@/lib/db/schema";
import type { Customer } from "@/lib/db/schema";

type Props = {
  action: (prev: any, formData: FormData) => Promise<any>;
  submitLabel: string;
  places: Place[];
  customers: Customer[];
  defaultValues?: {
    placeId?: string;
    customerId?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
    status?: string;
    paymentStatus?: string;
    amount?: number; // em centavos
    notes?: string | null;
  };
};

export default function ReservationForm({ action, submitLabel, places, customers, defaultValues = {} }: Props) {
  const [state, formAction, pending] = useActionState(action, null);

  const defaultAmount = defaultValues.amount !== undefined 
    ? (defaultValues.amount / 100).toFixed(2)
    : "";

  return (
    <form action={formAction} className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-y-auto pr-2 pb-4">
        <div className="grid md:grid-cols-3 gap-8">
          
          {/* Esquerda: Dados Principais */}
          <div className="col-span-1 flex flex-col gap-5">
            {state?.error && (
              <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-600">
                {state.error}
              </p>
            )}

            <div className="flex flex-col gap-1">
              <label htmlFor="customerId" className="text-sm font-medium text-gray-700">
                Cliente *
              </label>
              <select
                id="customerId"
                name="customerId"
                required
                defaultValue={defaultValues.customerId || ""}
                className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
              >
                <option value="" disabled>Selecione um cliente</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
                ))}
              </select>
              {state?.fieldErrors?.customerId && <p className="text-xs text-red-600">{state.fieldErrors.customerId}</p>}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="placeId" className="text-sm font-medium text-gray-700">
                Local *
              </label>
              <select
                id="placeId"
                name="placeId"
                required
                defaultValue={defaultValues.placeId || ""}
                className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
              >
                <option value="" disabled>Selecione um local</option>
                {places.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              {state?.fieldErrors?.placeId && <p className="text-xs text-red-600">{state.fieldErrors.placeId}</p>}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="date" className="text-sm font-medium text-gray-700">
                Data da Reserva *
              </label>
              <input
                id="date"
                name="date"
                type="date"
                required
                defaultValue={defaultValues.date}
                className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
              />
              {state?.fieldErrors?.date && <p className="text-xs text-red-600">{state.fieldErrors.date}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="startTime" className="text-sm font-medium text-gray-700">
                  Entrada *
                </label>
                <input
                  id="startTime"
                  name="startTime"
                  type="time"
                  required
                  defaultValue={defaultValues.startTime}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                />
                {state?.fieldErrors?.startTime && <p className="text-xs text-red-600">{state.fieldErrors.startTime}</p>}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="endTime" className="text-sm font-medium text-gray-700">
                  Saída *
                </label>
                <input
                  id="endTime"
                  name="endTime"
                  type="time"
                  required
                  defaultValue={defaultValues.endTime}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                />
                {state?.fieldErrors?.endTime && <p className="text-xs text-red-600">{state.fieldErrors.endTime}</p>}
              </div>
            </div>
          </div>

          {/* Direita: Status e Pagamento */}
          <div className="md:col-span-2 flex flex-col gap-5">
            <div className="grid sm:grid-cols-3 gap-5">
              <div className="flex flex-col gap-1">
                <label htmlFor="amount" className="text-sm font-medium text-gray-700">
                  Valor Acordado (R$) *
                </label>
                <input
                  id="amount"
                  name="amount"
                  type="number"
                  required
                  step="0.01"
                  min="0"
                  defaultValue={defaultAmount}
                  placeholder="0.00"
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                />
                {state?.fieldErrors?.amount && <p className="text-xs text-red-600">{state.fieldErrors.amount}</p>}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="status" className="text-sm font-medium text-gray-700">
                  Status da Reserva
                </label>
                <select
                  id="status"
                  name="status"
                  defaultValue={defaultValues.status ?? "PENDENTE"}
                  className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                >
                  <option value="PENDENTE">Pendente</option>
                  <option value="CONFIRMADA">Confirmada</option>
                  <option value="CONCLUIDA">Concluída</option>
                  <option value="CANCELADA">Cancelada</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="paymentStatus" className="text-sm font-medium text-gray-700">
                  Status do Pagamento
                </label>
                <select
                  id="paymentStatus"
                  name="paymentStatus"
                  defaultValue={defaultValues.paymentStatus ?? "PENDENTE"}
                  className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                >
                  <option value="PENDENTE">Pendente</option>
                  <option value="SINAL_PAGO">Sinal Pago (50%)</option>
                  <option value="TOTAL_PAGO">Total Pago</option>
                  <option value="REEMBOLSADO">Reembolsado</option>
                </select>
              </div>
            </div>

            <div className="flex-1 flex flex-col gap-1">
              <label htmlFor="notes" className="text-sm font-medium text-gray-700">
                Observações Adicionais
              </label>
              <textarea
                id="notes"
                name="notes"
                defaultValue={defaultValues.notes || ""}
                placeholder="Detalhes extras da reserva, pedidos do cliente, etc..."
                className="flex-1 w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500 resize-none min-h-[150px]"
              />
            </div>
          </div>

        </div>
      </div>

      <div className="flex gap-3 pt-4 shrink-0 border-t border-gray-100">
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-60 transition-colors"
        >
          {pending ? "Salvando..." : submitLabel}
        </button>
        <Link
          href="/dashboard/reservations"
          className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
