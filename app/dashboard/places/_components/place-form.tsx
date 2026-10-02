"use client";

import { useActionState } from "react";
import * as Icons from "lucide-react";
import Link from "next/link";

type Props = {
  action: (prev: any, formData: FormData) => Promise<any>;
  submitLabel: string;
  defaultValues?: {
    name?: string;
    address?: string;
    maxCapacity?: number;
    price?: number; // in cents
    ownerName?: string;
    ownerPhone?: string;
    active?: boolean;
  };
};

export default function PlaceForm({ action, submitLabel, defaultValues = {} }: Props) {
  const [state, formAction, pending] = useActionState(action, null);

  // Format price from cents to display string (e.g. 5000 -> "50.00")
  const defaultPrice = defaultValues.price !== undefined 
    ? (defaultValues.price / 100).toFixed(2)
    : "";

  return (
    <form action={formAction} className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-y-auto pr-2 pb-4">
        <div className="grid md:grid-cols-2 gap-8">
          
          {/* Informações Principais */}
          <div className="flex flex-col gap-5">
            {state?.error && (
              <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-600">
                {state.error}
              </p>
            )}

            <div className="flex flex-col gap-1">
              <label htmlFor="name" className="text-sm font-medium text-gray-700">
                Nome do Estabelecimento
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                defaultValue={defaultValues.name}
                placeholder="Ex: Espaço Sol Nascente"
                className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
              />
              {state?.fieldErrors?.name && <p className="text-xs text-red-600">{state.fieldErrors.name}</p>}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="address" className="text-sm font-medium text-gray-700">
                Endereço Completo
              </label>
              <input
                id="address"
                name="address"
                type="text"
                required
                defaultValue={defaultValues.address}
                placeholder="Rua, Número, Bairro, Cidade"
                className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
              />
              {state?.fieldErrors?.address && <p className="text-xs text-red-600">{state.fieldErrors.address}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="maxCapacity" className="text-sm font-medium text-gray-700">
                  Lotação Máxima
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                    <Icons.Users className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    id="maxCapacity"
                    name="maxCapacity"
                    type="number"
                    required
                    min="1"
                    defaultValue={defaultValues.maxCapacity}
                    placeholder="Ex: 100"
                    className="w-full rounded border border-gray-300 pl-10 pr-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                  />
                </div>
                {state?.fieldErrors?.maxCapacity && <p className="text-xs text-red-600">{state.fieldErrors.maxCapacity}</p>}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="price" className="text-sm font-medium text-gray-700">
                  Valor da Reserva
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                    <span className="text-gray-500 sm:text-sm">R$</span>
                  </div>
                  <input
                    id="price"
                    name="price"
                    type="number"
                    required
                    step="0.01"
                    min="0"
                    defaultValue={defaultPrice}
                    placeholder="0.00"
                    className="w-full rounded border border-gray-300 pl-10 pr-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                  />
                </div>
                {state?.fieldErrors?.price && <p className="text-xs text-red-600">{state.fieldErrors.price}</p>}
              </div>
            </div>
          </div>

          {/* Dados do Proprietário e Status */}
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <label htmlFor="ownerName" className="text-sm font-medium text-gray-700">
                Nome do Proprietário
              </label>
              <input
                id="ownerName"
                name="ownerName"
                type="text"
                required
                defaultValue={defaultValues.ownerName}
                placeholder="Ex: João da Silva"
                className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
              />
              {state?.fieldErrors?.ownerName && <p className="text-xs text-red-600">{state.fieldErrors.ownerName}</p>}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="ownerPhone" className="text-sm font-medium text-gray-700">
                Contato (WhatsApp)
              </label>
              <input
                id="ownerPhone"
                name="ownerPhone"
                type="text"
                required
                defaultValue={defaultValues.ownerPhone}
                placeholder="(00) 00000-0000"
                className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
              />
              {state?.fieldErrors?.ownerPhone && <p className="text-xs text-red-600">{state.fieldErrors.ownerPhone}</p>}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="active" className="text-sm font-medium text-gray-700">
                Status do Local
              </label>
              <select
                id="active"
                name="active"
                defaultValue={defaultValues.active !== false ? "true" : "false"}
                className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
              >
                <option value="true">Ativo (Disponível para reservas)</option>
                <option value="false">Inativo (Bloqueado)</option>
              </select>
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
          href="/dashboard/places"
          className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
