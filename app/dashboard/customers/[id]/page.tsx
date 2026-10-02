import { notFound } from "next/navigation";
import { customerRepository } from "@/lib/db/repositories/customer.repository";
import { updateCustomerAction } from "@/lib/admin/customer-actions";
import CustomerForm from "../_components/customer-form";

type Props = { params: Promise<{ id: string }> };

export default async function EditCustomerPage({ params }: Props) {
  const { id } = await params;
  const customer = await customerRepository.findById(id);

  if (!customer) {
    notFound();
  }

  const updateAction = updateCustomerAction.bind(null, id);

  return (
    <div className="w-full h-screen p-8 flex flex-col overflow-hidden">
      <div className="mb-6 shrink-0">
        <h1 className="text-xl font-semibold text-gray-900">Editar Cliente</h1>
        <p className="mt-1 text-sm text-gray-500">
          Editando informações de: <strong>{customer.name}</strong>
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm flex flex-col flex-1 min-h-0">
        <CustomerForm
          action={updateAction}
          submitLabel="Salvar alterações"
          defaultValues={customer}
        />
      </div>
    </div>
  );
}
