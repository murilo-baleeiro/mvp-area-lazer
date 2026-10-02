import WaConnection from "./_components/wa-connection";
import { db } from "@/lib/db";
import { autoReplies } from "@/lib/db/schema";
import { desc, isNull } from "drizzle-orm";
import { createAutoReplyAction, deleteAutoReplyAction, toggleAutoReplyAction } from "@/lib/admin/whatsapp-actions";
import * as Icons from "lucide-react";

export default async function WhatsAppSettingsPage() {
  const { requireAdmin } = await import("@/lib/auth/guards");
  await requireAdmin();

  const rules = await db.select().from(autoReplies).where(isNull(autoReplies.deletedAt)).orderBy(desc(autoReplies.createdAt));

  return (
    <div className="p-8 h-full flex flex-col overflow-y-auto">
      <div className="mb-6 shrink-0">
        <h1 className="text-xl font-semibold text-gray-900">WhatsApp & Automação</h1>
        <p className="mt-1 text-sm text-gray-500">
          Vincule o número da plataforma e crie regras de mensagens automáticas.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8 items-start">
        {/* Painel Esquerdo: Conexão */}
        <div className="rounded-lg border border-gray-200 bg-white p-8 shadow-sm">
          <WaConnection />
        </div>

        {/* Painel Direito: Regras Automáticas */}
        <div className="rounded-lg border border-gray-200 bg-white p-8 shadow-sm flex flex-col">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Respostas Automáticas (Bot)</h2>

          <form action={createAutoReplyAction} className="bg-gray-50 p-4 rounded-lg border border-gray-100 mb-6 flex flex-col gap-3">
            <h3 className="text-sm font-medium text-gray-700">Nova Regra de Resposta</h3>

            <div className="flex flex-col gap-1">
              <label htmlFor="keyword" className="text-xs font-medium text-gray-500">Se o cliente enviar a palavra-chave:</label>
              <input
                type="text"
                id="keyword"
                name="keyword"
                placeholder="Ex: valor, endereço, orcamento"
                required
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="response" className="text-xs font-medium text-gray-500">Responder automaticamente com:</label>
              <textarea
                id="response"
                name="response"
                placeholder="Ex: Nossas locações começam a partir de R$ 500,00..."
                required
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 resize-none h-20"
              />
            </div>

            <button type="submit" className="mt-1 self-start rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 transition-colors">
              Adicionar Regra
            </button>
          </form>

          <h3 className="text-sm font-medium text-gray-900 mb-3">Regras Ativas</h3>
          {rules.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4">
              Nenhuma regra configurada.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {rules.map(rule => (
                <li key={rule.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 mb-1">
                      <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded mr-2">Se conter:</span>
                      {rule.keyword}
                    </p>
                    <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded border border-gray-100">
                      {rule.response}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pt-1">
                    <form action={toggleAutoReplyAction.bind(null, rule.id, rule.active)}>
                      <button
                        type="submit"
                        title={rule.active ? "Desativar regra" : "Ativar regra"}
                        className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors ${rule.active ? 'text-green-600 bg-green-50 hover:bg-green-100' : 'text-gray-400 bg-gray-100 hover:bg-gray-200'}`}
                      >
                        {rule.active ? <Icons.ToggleRight className="w-5 h-5" /> : <Icons.ToggleLeft className="w-5 h-5" />}
                      </button>
                    </form>

                    <form action={deleteAutoReplyAction.bind(null, rule.id)}>
                      <button type="submit" title="Excluir regra" className="w-8 h-8 flex items-center justify-center rounded-full text-red-500 bg-red-50 hover:bg-red-100 transition-colors">
                        <Icons.Trash2 className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
