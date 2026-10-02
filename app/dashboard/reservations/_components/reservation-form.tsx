"use client";

import { useActionState, useState, useEffect, useRef } from "react";
import Link from "next/link";
import * as Icons from "lucide-react";
import type { Place } from "@/lib/db/schema";
import type { Customer } from "@/lib/db/schema";
import DateRangePicker from "./date-range-picker";

type Props = {
  action: (prev: any, formData: FormData) => Promise<any>;
  submitLabel: string;
  places: Place[];
  customers: Customer[];
  defaultValues?: {
    placeId?: string;
    customerId?: string;
    startDate?: string;
    endDate?: string;
    startTime?: string;
    endTime?: string;
    status?: string;
    paymentStatus?: string;
    amount?: number; // em centavos
    notes?: string | null;
  };
};

const timeOptions = Array.from({ length: 48 }).map((_, i) => {
  const h = Math.floor(i / 2);
  const m = i % 2 === 0 ? "00" : "30";
  return `${String(h).padStart(2, '0')}:${m}`;
});

export default function ReservationForm({ action, submitLabel, places, customers, defaultValues = {} }: Props) {
  const [state, formAction, pending] = useActionState(action, null);

  const [placeId, setPlaceId] = useState(defaultValues.placeId || "");
  const [customerId, setCustomerId] = useState(defaultValues.customerId || "");
  const [startDate, setStartDate] = useState(defaultValues.startDate || "");
  const [endDate, setEndDate] = useState(defaultValues.endDate || "");
  const [startTime, setStartTime] = useState(defaultValues.startTime || "");
  const [endTime, setEndTime] = useState(defaultValues.endTime || "");
  const [status, setStatus] = useState(defaultValues.status || "PENDENTE");
  const [paymentStatus, setPaymentStatus] = useState(defaultValues.paymentStatus || "PENDENTE");
  const [notes, setNotes] = useState(defaultValues.notes || "");

  const initialAmount = defaultValues.amount !== undefined 
    ? (defaultValues.amount / 100).toFixed(2)
    : "";
  const [amount, setAmount] = useState(initialAmount);

  const isMounted = useRef(false);

  const [customerSearch, setCustomerSearch] = useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  // Inicializar o campo de busca de cliente se já houver um selecionado
  useEffect(() => {
    if (customerId) {
      const c = customers.find(x => x.id === customerId);
      if (c) {
        setCustomerSearch(`${c.name} (${c.phone})`);
      }
    }
  }, [customerId, customers]);

  const filteredCustomers = customerSearch.length >= 3 
    ? customers.filter(c => 
        c.name.toLowerCase().includes(customerSearch.toLowerCase()) || 
        c.phone.includes(customerSearch)
      ).slice(0, 5) // limitar a 5 resultados para não poluir
    : [];

  const handleCustomerSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomerSearch(val);
    if (customerId) setCustomerId(""); // Limpa o ID se o usuário voltar a digitar
    setShowCustomerDropdown(val.length >= 3);
  };

  const selectCustomer = (c: Customer) => {
    setCustomerId(c.id);
    setCustomerSearch(`${c.name} (${c.phone})`);
    setShowCustomerDropdown(false);
  };

  const handleCustomerKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab" && showCustomerDropdown && filteredCustomers.length > 0) {
      e.preventDefault();
      selectCustomer(filteredCustomers[0]);
    } else if (e.key === "Escape") {
      setShowCustomerDropdown(false);
    }
  };

  const [placeSearch, setPlaceSearch] = useState("");
  const [showPlaceDropdown, setShowPlaceDropdown] = useState(false);

  // Inicializar o campo de busca de local se já houver um selecionado
  useEffect(() => {
    if (placeId) {
      const p = places.find(x => x.id === placeId);
      if (p) {
        setPlaceSearch(p.name);
      }
    }
  }, [placeId, places]);

  const filteredPlaces = placeSearch.length >= 3 
    ? places.filter(p => 
        p.name.toLowerCase().includes(placeSearch.toLowerCase())
      ).slice(0, 5)
    : [];

  const handlePlaceSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setPlaceSearch(val);
    if (placeId) setPlaceId(""); // Limpa o ID se o usuário voltar a digitar
    setShowPlaceDropdown(val.length >= 3);
  };

  const selectPlace = (p: Place) => {
    setPlaceId(p.id);
    setPlaceSearch(p.name);
    setShowPlaceDropdown(false);
  };

  const handlePlaceKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab" && showPlaceDropdown && filteredPlaces.length > 0) {
      e.preventDefault();
      selectPlace(filteredPlaces[0]);
    } else if (e.key === "Escape") {
      setShowPlaceDropdown(false);
    }
  };

  // Sincronizar com os valores retornados do servidor em caso de erro
  useEffect(() => {
    if (state?.values) {
      if (state.values.placeId) setPlaceId(state.values.placeId);
      if (state.values.customerId) setCustomerId(state.values.customerId);
      if (state.values.startDate) setStartDate(state.values.startDate);
      if (state.values.endDate) setEndDate(state.values.endDate);
      if (state.values.startTime) setStartTime(state.values.startTime);
      if (state.values.endTime) setEndTime(state.values.endTime);
      if (state.values.status) setStatus(state.values.status);
      if (state.values.paymentStatus) setPaymentStatus(state.values.paymentStatus);
      if (state.values.amount !== undefined) setAmount((state.values.amount / 100).toFixed(2));
      if (state.values.notes !== undefined) setNotes(state.values.notes);
    }
  }, [state]);

  // Cálculo automático do valor
  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true;
      return;
    }

    if (!placeId || !startDate || !startTime || !endTime) return;
    
    const place = places.find(p => p.id === placeId);
    if (!place) return;

    const start = new Date(`${startDate}T12:00:00Z`);
    const end = endDate ? new Date(`${endDate}T12:00:00Z`) : start;
    const daysDiff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    if (place.priceType === "DAILY") {
      const total = (place.price / 100) * daysDiff;
      setAmount(total.toFixed(2));
    } else {
      // HOURLY
      const [startH, startM] = startTime.split(':').map(Number);
      const [endH, endM] = endTime.split(':').map(Number);
      
      const hoursDiff = (endH + endM / 60) - (startH + startM / 60);
      
      let totalHours = (daysDiff - 1) * 24 + hoursDiff;
      if (totalHours < 0) totalHours = 0;

      const total = (place.price / 100) * totalHours;
      setAmount(total.toFixed(2));
    }
  }, [placeId, startDate, endDate, startTime, endTime, places]);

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

            <div className="flex flex-col gap-1 relative">
              <label htmlFor="customerSearch" className="text-sm font-medium text-gray-700">
                Cliente *
              </label>
              <input type="hidden" name="customerId" value={customerId} />
              <input
                id="customerSearch"
                type="text"
                autoComplete="off"
                required={!customerId}
                value={customerSearch}
                onChange={handleCustomerSearchChange}
                onKeyDown={handleCustomerKeyDown}
                onBlur={() => setTimeout(() => setShowCustomerDropdown(false), 150)}
                onFocus={() => { if (customerSearch.length >= 3) setShowCustomerDropdown(true); }}
                placeholder="Digite o nome ou telefone..."
                className={`rounded border px-3 py-2 text-sm outline-none focus:ring-1 ${!customerId && customerSearch.length > 0 ? "border-yellow-400 focus:border-yellow-500 focus:ring-yellow-500" : "border-gray-300 focus:border-gray-500 focus:ring-gray-500"}`}
              />
              {showCustomerDropdown && (
                <div className="absolute top-[66px] left-0 w-full bg-white border border-gray-200 rounded-md shadow-lg z-50 overflow-hidden">
                  {filteredCustomers.length > 0 ? (
                    <ul className="max-h-48 overflow-y-auto">
                      {filteredCustomers.map((c, i) => (
                        <li 
                          key={c.id} 
                          onMouseDown={(e) => { e.preventDefault(); selectCustomer(c); }}
                          className={`px-3 py-2 text-sm cursor-pointer hover:bg-gray-100 ${i === 0 ? "bg-gray-50" : ""}`}
                        >
                          <div className="font-medium text-gray-900">{c.name}</div>
                          <div className="text-xs text-gray-500">{c.phone}</div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="px-3 py-3 text-sm text-gray-500 text-center">Nenhum cliente encontrado.</div>
                  )}
                </div>
              )}
              {state?.fieldErrors?.customerId && <p className="text-xs text-red-600">{state.fieldErrors.customerId}</p>}
              {!customerId && customerSearch.length > 0 && !showCustomerDropdown && (
                <p className="text-xs text-yellow-600">Selecione um cliente da lista.</p>
              )}
            </div>

            <div className="flex flex-col gap-1 relative">
              <label htmlFor="placeSearch" className="text-sm font-medium text-gray-700">
                Local *
              </label>
              <input type="hidden" name="placeId" value={placeId} />
              <input
                id="placeSearch"
                type="text"
                autoComplete="off"
                required={!placeId}
                value={placeSearch}
                onChange={handlePlaceSearchChange}
                onKeyDown={handlePlaceKeyDown}
                onBlur={() => setTimeout(() => setShowPlaceDropdown(false), 150)}
                onFocus={() => { if (placeSearch.length >= 3) setShowPlaceDropdown(true); }}
                placeholder="Digite o nome do local..."
                className={`rounded border px-3 py-2 text-sm outline-none focus:ring-1 ${!placeId && placeSearch.length > 0 ? "border-yellow-400 focus:border-yellow-500 focus:ring-yellow-500" : "border-gray-300 focus:border-gray-500 focus:ring-gray-500"}`}
              />
              {showPlaceDropdown && (
                <div className="absolute top-[66px] left-0 w-full bg-white border border-gray-200 rounded-md shadow-lg z-50 overflow-hidden">
                  {filteredPlaces.length > 0 ? (
                    <ul className="max-h-48 overflow-y-auto">
                      {filteredPlaces.map((p, i) => (
                        <li 
                          key={p.id} 
                          onMouseDown={(e) => { e.preventDefault(); selectPlace(p); }}
                          className={`px-3 py-2 text-sm cursor-pointer hover:bg-gray-100 ${i === 0 ? "bg-gray-50" : ""}`}
                        >
                          <div className="font-medium text-gray-900">{p.name}</div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="px-3 py-3 text-sm text-gray-500 text-center">Nenhum local encontrado.</div>
                  )}
                </div>
              )}
              {state?.fieldErrors?.placeId && <p className="text-xs text-red-600">{state.fieldErrors.placeId}</p>}
              {!placeId && placeSearch.length > 0 && !showPlaceDropdown && (
                <p className="text-xs text-yellow-600">Selecione um local da lista.</p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">
                Período da Reserva *
              </label>
              <DateRangePicker 
                initialStartDate={startDate}
                initialEndDate={endDate}
                onRangeChange={(start, end) => {
                  setStartDate(start);
                  setEndDate(end);
                }}
              />
              {(state?.fieldErrors?.startDate || state?.fieldErrors?.endDate) && (
                <p className="text-xs text-red-600">
                  {state.fieldErrors.startDate || state.fieldErrors.endDate}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="startTime" className="text-sm font-medium text-gray-700">
                  Entrada *
                </label>
                <select
                  id="startTime"
                  name="startTime"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                >
                  <option value="" disabled>--:--</option>
                  {timeOptions.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                {state?.fieldErrors?.startTime && <p className="text-xs text-red-600">{state.fieldErrors.startTime}</p>}
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="endTime" className="text-sm font-medium text-gray-700">
                  Saída *
                </label>
                <select
                  id="endTime"
                  name="endTime"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                >
                  <option value="" disabled>--:--</option>
                  {timeOptions.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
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
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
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
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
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
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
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
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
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
