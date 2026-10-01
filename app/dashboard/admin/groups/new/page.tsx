import type { Metadata } from "next";
import { createGroupAction } from "@/lib/admin/group-actions";
import GroupForm from "../_components/group-form";

export const metadata: Metadata = { title: "Novo Grupo | Área Lazer" };

export default function NewGroupPage() {
  return (
    <div className="w-full h-screen p-8 flex flex-col overflow-hidden">
      <div className="mb-6 shrink-0">
        <h1 className="text-xl font-semibold text-gray-900">Novo grupo</h1>
        <p className="mt-1 text-sm text-gray-500">
          Crie um novo grupo e defina suas permissões
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm flex flex-col flex-1 min-h-0">
        <GroupForm action={createGroupAction} submitLabel="Criar grupo" />
      </div>
    </div>
  );
}
