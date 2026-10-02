"use client";

import { useActionState, useState, useEffect } from "react";
import Link from "next/link";
import * as Icons from "lucide-react";

type Props = {
  action: (prev: any, formData: FormData) => Promise<any>;
  submitLabel: string;
  defaultValues?: {
    name?: string;
    phone?: string;
    email?: string | null;
    document?: string | null;
    notes?: string | null;
  };
};

function maskPhone(value: string) {
  let v = value.replace(/\D/g, '');
  if (v.length > 11) v = v.substring(0, 11);
  if (v.length <= 10) {
    v = v.replace(/(\d{2})(\d)/, '($1) $2');
    v = v.replace(/(\d{4})(\d)/, '$1-$2');
  } else {
    v = v.replace(/(\d{2})(\d)/, '($1) $2');
    v = v.replace(/(\d{5})(\d)/, '$1-$2');
  }
  return v;
}

function maskDocument(value: string) {
  let v = value.replace(/\D/g, '');
  if (v.length > 14) v = v.substring(0, 14);
  if (v.length <= 11) {
    v = v.replace(/(\d{3})(\d)/, '$1.$2');
    v = v.replace(/(\d{3})(\d)/, '$1.$2');
    v = v.replace(/(\d{3})(\d{1,2})/, '$1-$2');
  } else {
    v = v.replace(/(\d{2})(\d)/, '$1.$2');
    v = v.replace(/(\d{3})(\d)/, '$1.$2');
    v = v.replace(/(\d{3})(\d)/, '$1/$2');
    v = v.replace(/(\d{4})(\d)/, '$1-$2');
  }
  return v;
}

export default function OwnerForm({ action, submitLabel, defaultValues = {} }: Props) {
  const [state, formAction, pending] = useActionState(action, null);

  const [phoneValue, setPhoneValue] = useState("");
  const [documentValue, setDocumentValue] = useState("");

  useEffect(() => {
    const p = state?.values?.phone ?? defaultValues.phone;
    const d = state?.values?.document ?? defaultValues.document;
    if (p) setPhoneValue(maskPhone(p));
    if (d) setDocumentValue(maskDocument(d));
  }, [state?.values?.phone, state?.values?.document, defaultValues.phone, defaultValues.document]);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhoneValue(maskPhone(e.target.value));
  };

  const handleDocumentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDocumentValue(maskDocument(e.target.value));
  };

  return (
    <form action={formAction} className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-y-auto pr-2 pb-4">
        <div className="grid md:grid-cols-3 gap-8">
          
          {/* Esquerda: Informações Principais */}
          <div className="col-span-1 flex flex-col gap-5">
            {state?.error && (
              <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-600">
                {state.error}
              </p>
            )}

            <div className="flex flex-col gap-1">
              <label htmlFor="name" className="text-sm font-medium text-gray-700">
                Nome do Proprietário *
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Icons.User className="h-4 w-4 text-gray-400" />
                </div>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  defaultValue={state?.values?.name ?? defaultValues.name}
                  placeholder="Nome completo"
                  className="w-full rounded border border-gray-300 pl-10 pr-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                />
              </div>
              {state?.fieldErrors?.name && <p className="text-xs text-red-600">{state.fieldErrors.name}</p>}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="phone" className="text-sm font-medium text-gray-700">
                Telefone / WhatsApp *
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Icons.Phone className="h-4 w-4 text-gray-400" />
                </div>
                <input
                  id="phone"
                  name="phone"
                  type="text"
                  required
                  value={phoneValue}
                  onChange={handlePhoneChange}
                  placeholder="(00) 00000-0000"
                  className="w-full rounded border border-gray-300 pl-10 pr-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                />
              </div>
              {state?.fieldErrors?.phone && <p className="text-xs text-red-600">{state.fieldErrors.phone}</p>}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="email" className="text-sm font-medium text-gray-700">
                E-mail <span className="text-gray-400 font-normal">(opcional)</span>
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Icons.Mail className="h-4 w-4 text-gray-400" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  defaultValue={state?.values?.email ?? defaultValues.email ?? ""}
                  placeholder="Proprietário@email.com"
                  className="w-full rounded border border-gray-300 pl-10 pr-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="document" className="text-sm font-medium text-gray-700">
                Documento <span className="text-gray-400 font-normal">(opcional)</span>
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Icons.FileText className="h-4 w-4 text-gray-400" />
                </div>
                <input
                  id="document"
                  name="document"
                  type="text"
                  value={documentValue}
                  onChange={handleDocumentChange}
                  placeholder="CPF ou CNPJ"
                  className="w-full rounded border border-gray-300 pl-10 pr-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                />
              </div>
            </div>
          </div>

          {/* Direita: Observações / Contexto da IA */}
          <div className="md:col-span-2 flex flex-col gap-3">
            <p className="text-sm font-medium text-gray-700">
              Observações / Contexto (IA)
            </p>
            <div className="flex-1 rounded-lg border border-gray-200 bg-gray-50/50 p-5 flex flex-col">
              <p className="text-xs text-gray-500 mb-3">
                Utilize este espaço para registrar preferências do Proprietário, anotações de negociação ou 
                deixe que a futura Inteligência Artificial do WhatsApp registre os resumos de conversas aqui.
              </p>
              <textarea
                id="notes"
                name="notes"
                defaultValue={state?.values?.notes ?? defaultValues.notes ?? ""}
                placeholder="Ex: Proprietário tem preferência por locações aos finais de semana e busca locais com churrasqueira grande..."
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
          href="/dashboard/owners"
          className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
