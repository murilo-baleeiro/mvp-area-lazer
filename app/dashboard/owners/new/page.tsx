import { createOwnerAction } from "@/lib/admin/owner-actions";
import OwnerForm from "../_components/owner-form";
import { requirePermission } from "@/lib/auth/guards";

export default async function NewOwnerPage() {
  await requirePermission("LOCAIS_GERENCIAR");

  return (
    <div className="w-full h-screen p-8 flex flex-col overflow-hidden">
      <div className="mb-6 shrink-0">
        <h1 className="text-xl font-semibold text-gray-900">Novo Proprietário</h1>
        <p className="mt-1 text-sm text-gray-500">
          Cadastre as informações de contato do Proprietário
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm flex flex-col flex-1 min-h-0">
        <OwnerForm action={createOwnerAction} submitLabel="Cadastrar Proprietário" />
      </div>
    </div>
  );
}
