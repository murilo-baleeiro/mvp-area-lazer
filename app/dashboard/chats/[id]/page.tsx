import { db } from "@/lib/db";
import { chats, chatMessages } from "@/lib/db/schema";
import { eq, desc, asc } from "drizzle-orm";
import * as Icons from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ id: string }> };

export default async function ChatDetailPage({ params }: Props) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);

  const [chat] = await db.select().from(chats).where(eq(chats.id, decodedId)).limit(1);

  if (!chat) {
    notFound();
  }

  const messages = await db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.chatId, decodedId))
    .orderBy(asc(chatMessages.timestamp));

  // O ideal seria marcar como lido aqui (zerar unreadCount), mas como é um Server Component simples pro MVP:
  if (chat.unreadCount > 0) {
    await db.update(chats).set({ unreadCount: 0 }).where(eq(chats.id, decodedId));
  }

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
          <ul className="divide-y divide-gray-100">
            {chatList.map((c) => {
              const isActive = c.id === decodedId;
              return (
                <li key={c.id}>
                  <Link
                    href={`/dashboard/chats/${encodeURIComponent(c.id)}`}
                    className={`block p-4 transition-colors ${isActive ? 'bg-indigo-50/50 border-l-4 border-indigo-500' : 'hover:bg-gray-50'}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className={`font-medium truncate pr-4 ${isActive ? 'text-indigo-900' : 'text-gray-900'}`}>
                        {c.name || c.phone}
                      </span>
                      {c.unreadCount > 0 && c.id !== decodedId && (
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-green-500 text-white text-[10px] font-bold shrink-0">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className={`text-sm truncate ${isActive ? 'text-indigo-700' : 'text-gray-500'}`}>
                      {c.lastMessage}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Área de Chat (Direita) */}
      <div className="flex-1 flex flex-col h-full bg-[#EFEAE2]">
        {/* Header do Chat */}
        <div className="h-16 px-6 border-b border-gray-200 bg-white flex items-center shrink-0 shadow-sm z-10">
          <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center mr-4">
            <Icons.User className="w-5 h-5 text-gray-500" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-gray-900">{chat.name}</h2>
            <p className="text-xs text-gray-500">{chat.phone}</p>
          </div>
        </div>

        {/* Mensagens */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-2">
          {messages.map((msg) => {
            const time = new Date(msg.timestamp).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
            return (
              <div key={msg.id} className={`flex ${msg.fromMe ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[70%] rounded-lg px-4 py-2 shadow-sm ${msg.fromMe ? 'bg-[#D9FDD3] text-gray-900 rounded-tr-none' : 'bg-white text-gray-900 rounded-tl-none'}`}>
                  <p className="text-sm wrap-break-word whitespace-pre-wrap">{msg.body}</p>
                  <span className="text-[10px] text-gray-500 float-right mt-1 ml-2">{time}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Input Manual */}
        <div className="p-4 bg-[#F0F2F5] shrink-0">
          <form
            action={async (formData) => {
              "use server";
              const { sendChatMessageAction } = await import("@/lib/admin/whatsapp-actions");
              await sendChatMessageAction(decodedId, formData);
            }}
            className="flex gap-2 items-center"
          >
            <input
              type="text"
              name="body"
              placeholder="Digite uma mensagem..."
              required
              autoComplete="off"
              className="flex-1 bg-white rounded-lg px-4 py-3 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-500"
            />
            <button type="submit" className="w-12 h-12 rounded-full bg-[#00A884] hover:bg-[#008f6f] transition-colors flex items-center justify-center text-white shrink-0">
              <Icons.Send className="w-5 h-5 ml-1" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
