"use client";

import { useActionState, useState, useEffect } from "react";
import * as Icons from "lucide-react";
import Link from "next/link";
import type { Owner } from "@/lib/db/schema";

type Props = {
  action: (prev: any, formData: FormData) => Promise<any>;
  submitLabel: string;
  owners: Owner[];
  defaultValues?: {
    name?: string;
    address?: string;
    maxCapacity?: number;
    price?: number; // in cents
    priceType?: string; // HOURLY | DAILY
    minDaysBetweenReservations?: number;
    ownerId?: string;
    active?: boolean;
  };
};

export default function PlaceForm({ action, submitLabel, owners, defaultValues = {} }: Props) {
  const [state, formAction, pending] = useActionState(action, null);

  const [ownerSearch, setOwnerSearch] = useState("");
  const [showOwnerDropdown, setShowOwnerDropdown] = useState(false);
  const [ownerId, setOwnerId] = useState(defaultValues.ownerId || "");

  useEffect(() => {
    if (ownerId) {
      const o = owners.find(x => x.id === ownerId);
      if (o) {
        setOwnerSearch(`${o.name} (${o.phone})`);
      }
    }
  }, [ownerId, owners]);

  const filteredOwners = ownerSearch.length >= 3 
    ? owners.filter(o => 
        o.name.toLowerCase().includes(ownerSearch.toLowerCase()) || 
        o.phone.includes(ownerSearch)
      ).slice(0, 5)
    : [];

  const handleOwnerSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setOwnerSearch(val);
    if (ownerId) setOwnerId("");
    setShowOwnerDropdown(val.length >= 3);
  };

  const selectOwner = (o: Owner) => {
    setOwnerId(o.id);
    setOwnerSearch(`${o.name} (${o.phone})`);
    setShowOwnerDropdown(false);
  };

  const handleOwnerKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab" && showOwnerDropdown && filteredOwners.length > 0) {
      e.preventDefault();
      selectOwner(filteredOwners[0]);
    } else if (e.key === "Escape") {
      setShowOwnerDropdown(false);
    }
  };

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

            <div className="grid grid-cols-3 gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="maxCapacity" className="text-sm font-medium text-gray-700 truncate">
                  Lotação Máx.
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
                <label htmlFor="priceType" className="text-sm font-medium text-gray-700 truncate">
                  Cobrança
                </label>
                <select
                  id="priceType"
                  name="priceType"
                  defaultValue={defaultValues.priceType || "DAILY"}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                >
                  <option value="DAILY">Diária</option>
                  <option value="HOURLY">Hora</option>
                </select>
                {state?.fieldErrors?.priceType && <p className="text-xs text-red-600">{state.fieldErrors.priceType}</p>}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="price" className="text-sm font-medium text-gray-700 truncate">
                  Valor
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
                    className="w-full rounded border border-gray-300 pl-10 pr-2 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                  />
                </div>
                {state?.fieldErrors?.price && <p className="text-xs text-red-600">{state.fieldErrors.price}</p>}
              </div>
            </div>
          </div>

          {/* Dados do Proprietário e Status */}
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1 relative">
              <label htmlFor="ownerSearch" className="text-sm font-medium text-gray-700">
                Proprietário *
              </label>
              <input type="hidden" name="ownerId" value={ownerId} />
              <input
                id="ownerSearch"
                type="text"
                autoComplete="off"
                required={!ownerId}
                value={ownerSearch}
                onChange={handleOwnerSearchChange}
                onKeyDown={handleOwnerKeyDown}
                onBlur={() => setTimeout(() => setShowOwnerDropdown(false), 150)}
                onFocus={() => { if (ownerSearch.length >= 3) setShowOwnerDropdown(true); }}
                placeholder="Digite o nome ou telefone..."
                className={`rounded border px-3 py-2 text-sm outline-none focus:ring-1 ${!ownerId && ownerSearch.length > 0 ? "border-yellow-400 focus:border-yellow-500 focus:ring-yellow-500" : "border-gray-300 focus:border-gray-500 focus:ring-gray-500"}`}
              />
              {showOwnerDropdown && (
                <div className="absolute top-[66px] left-0 w-full bg-white border border-gray-200 rounded-md shadow-lg z-50 overflow-hidden">
                  {filteredOwners.length > 0 ? (
                    <ul className="max-h-48 overflow-y-auto">
                      {filteredOwners.map((o, i) => (
                        <li 
                          key={o.id} 
                          onMouseDown={(e) => { e.preventDefault(); selectOwner(o); }}
                          className={`px-3 py-2 text-sm cursor-pointer hover:bg-gray-100 ${i === 0 ? "bg-gray-50" : ""}`}
                        >
                          <div className="font-medium text-gray-900">{o.name}</div>
                          <div className="text-xs text-gray-500">{o.phone}</div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="px-3 py-3 text-sm text-gray-500 text-center">Nenhum proprietário encontrado.</div>
                  )}
                </div>
              )}
              {state?.fieldErrors?.ownerId && <p className="text-xs text-red-600">{state.fieldErrors.ownerId}</p>}
              {!ownerId && ownerSearch.length > 0 && !showOwnerDropdown && (
                <p className="text-xs text-yellow-600">Selecione um proprietário da lista.</p>
              )}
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

            <div className="flex flex-col gap-1">
              <label htmlFor="minDaysBetweenReservations" className="text-sm font-medium text-gray-700">
                Intervalo Mínimo (em dias)
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Icons.CalendarClock className="h-4 w-4 text-gray-400" />
                </div>
                <input
                  id="minDaysBetweenReservations"
                  name="minDaysBetweenReservations"
                  type="number"
                  required
                  min="0"
                  defaultValue={defaultValues.minDaysBetweenReservations ?? 0}
                  placeholder="Ex: 1"
                  className="w-full rounded border border-gray-300 pl-10 pr-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                />
              </div>
              <p className="text-xs text-gray-500">Dias bloqueados entre uma reserva e outra.</p>
              {state?.fieldErrors?.minDaysBetweenReservations && <p className="text-xs text-red-600">{state.fieldErrors.minDaysBetweenReservations}</p>}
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
