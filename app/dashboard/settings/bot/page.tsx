import { db } from "@/lib/db";
import { autoReplies } from "@/lib/db/schema";
import { desc, isNull } from "drizzle-orm";
import { createAutoReplyAction, deleteAutoReplyAction, toggleAutoReplyAction } from "@/lib/admin/whatsapp-actions";
import * as Icons from "lucide-react";
import KeywordInput from "./_components/keyword-input";

export default async function BotSettingsPage() {
  const { requireAdmin } = await import("@/lib/auth/guards");
  await requireAdmin();

  const rules = await db.select().from(autoReplies).where(isNull(autoReplies.deletedAt)).orderBy(desc(autoReplies.createdAt));
  const hasGreeting = rules.some(r => r.isGreeting);

  return (
    <div className="p-8 h-full flex flex-col overflow-y-auto">
      <div className="mb-6 shrink-0">
        <h1 className="text-xl font-semibold text-gray-900">Respostas Automáticas (Bot)</h1>
        <p className="mt-1 text-sm text-gray-500">
          Crie regras de mensagens automáticas. Use * como curinga (ex: preç* atende preço e preços).
        </p>
      </div>

      <div className="max-w-2xl">
        <div className="rounded-lg border border-gray-200 bg-white p-8 shadow-sm flex flex-col">
          <form action={createAutoReplyAction} className="bg-gray-50 p-4 rounded-lg border border-gray-100 mb-6 flex flex-col gap-4">
            <h3 className="text-sm font-medium text-gray-700">Nova Regra de Resposta</h3>

            {!hasGreeting && (
              <div className="flex items-center gap-2 mb-2">
                <input type="checkbox" id="isGreeting" name="isGreeting" value="true" className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500" />
                <label htmlFor="isGreeting" className="text-sm font-medium text-gray-700">Usar como Saudação (enviada na 1ª mensagem do dia)</label>
              </div>
            )}

            <KeywordInput />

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

            <div className="flex flex-col gap-1">
              <label htmlFor="delay" className="text-xs font-medium text-gray-500">Tempo de espera antes de responder (segundos):</label>
              <input
                type="number"
                id="delay"
                name="delay"
                defaultValue={5}
                min={0}
                className="w-full sm:w-1/3 rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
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
                <li key={rule.id} className="py-3 flex flex-col gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 mb-1 flex items-center flex-wrap gap-1">
                      {rule.isGreeting ? (
                        <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded mr-2">Saudação</span>
                      ) : (
                        <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded mr-2 shrink-0">Se conter:</span>
                      )}
                      {!rule.isGreeting && rule.keyword.split(',').map((kw, i) => (
                        <span key={i} className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded border border-gray-200">{kw}</span>
                      ))}
                      <span className="ml-2 text-xs text-gray-500 font-normal shrink-0">
                        (Atraso: {rule.delay}s)
                      </span>
                    </p>
                    <div className="flex items-center gap-4 w-full">
                      <p className="flex-1 min-w-0 text-sm text-gray-600 bg-gray-50 p-2 rounded border border-gray-100">
                        {rule.response}
                      </p>

                      <div className="flex items-center gap-2 shrink-0">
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
                    </div>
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
