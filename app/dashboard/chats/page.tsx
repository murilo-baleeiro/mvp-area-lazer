import { db } from "@/lib/db";
import { chats } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
import * as Icons from "lucide-react";
import Link from "next/link";

export default async function ChatsIndexPage() {
  const chatList = await db.select().from(chats).orderBy(desc(chats.lastMessageAt));

  return (
    <div className="flex h-screen bg-white">
      {/* Lista de Chats (Esquerda) */}
      <div className="w-1/3 border-r border-gray-200 flex flex-col h-full bg-gray-50/30">
        <div className="p-4 border-b border-gray-200 bg-white flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Atendimentos</h2>
          <Link href="/dashboard/settings/whatsapp" className="text-gray-400 hover:text-gray-600 transition-colors" title="Configurar WhatsApp">
            <Icons.Settings className="w-5 h-5" />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto">
          {chatList.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">
              Nenhuma conversa registrada ainda.
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {chatList.map((chat) => (
                <li key={chat.id}>
                  <Link href={`/dashboard/chats/${chat.id}`} className="block p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-medium text-gray-900 truncate pr-4">{chat.name || chat.phone}</span>
                      {chat.unreadCount > 0 && (
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-green-500 text-white text-[10px] font-bold shrink-0">
                          {chat.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 truncate">{chat.lastMessage}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Área de Chat (Direita) - Vazia no índice */}
      <div className="flex-1 flex flex-col items-center justify-center bg-gray-50/50">
        <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mb-4">
          <Icons.MessageSquare className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-medium text-gray-900">Nenhum chat selecionado</h3>
        <p className="text-sm text-gray-500 mt-1">Selecione uma conversa na lista para visualizar as mensagens.</p>
      </div>
    </div>
  );
}
