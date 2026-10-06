export const dynamic = "force-dynamic";
import { db } from "@/lib/db";
import { chats, chatMessages, customers, owners } from "@/lib/db/schema";
import { eq, desc, asc, isNull , and} from "drizzle-orm";
import * as Icons from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import ChatRealtime from "./_components/chat-realtime";
import ChatInput from "./_components/chat-input";
import { requirePermission } from "@/lib/auth/guards";

type Props = { params: Promise<{ id: string }> };

function formatWhatsAppText(text: string) {
  if (!text) return text;
  const parts = text.split(/(\*[^\*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <strong key={i} className="font-semibold">{part.slice(1, -1)}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}

export default async function ChatDetailPage({ params }: Props) {
  await requirePermission("ATENDIMENTOS_VER");

  const { id } = await params;
  const decodedId = decodeURIComponent(id);


  const [chatResult] = await db
    .select({ chat: chats, customerDeletedAt: customers.deletedAt })
    .from(chats)
    .leftJoin(customers, eq(chats.phone, customers.phone))
    .where(eq(chats.id, decodedId))
    .limit(1);

  if (!chatResult) {
    notFound();
  }
  
  const { chat, customerDeletedAt } = chatResult;
  const isCurrentChatDeleted = customerDeletedAt !== null;

  const { outboundMessages } = await import("@/lib/db/schema");

  const dbMessages = await db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.chatId, decodedId))
    .orderBy(asc(chatMessages.timestamp));

  const dbOutbound = await db
    .select()
    .from(outboundMessages)
    .where(eq(outboundMessages.chatId, decodedId))
    .orderBy(asc(outboundMessages.createdAt));

  // Mescla as mensagens reais com as que ainda estão na fila de envio (para aparecer instantaneamente)
  const allMessages = [
    ...dbMessages.map(m => ({ ...m, isPending: false })),
    ...dbOutbound.map(m => ({
      id: m.id,
      chatId: m.chatId,
      body: m.body,
      fromMe: true, // Se tá no outbound, foi enviado pelo atendente/robô
      timestamp: m.createdAt,
      isPending: true
    }))
  ].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  // O ideal seria marcar como lido aqui (zerar unreadCount), mas como é um Server Component simples pro MVP:
  if (chat.unreadCount > 0) {
    await db.update(chats).set({ unreadCount: 0 }).where(eq(chats.id, decodedId));
  }

  function normalizePhone(phone: string | null) {
    if (!phone) return "";
    let num = phone.replace(/\D/g, "");
    if (num.startsWith("55") && num.length > 11) {
      num = num.substring(2);
    }
    return num;
  }

  const allOwners = await db.select({ phone: owners.phone }).from(owners);
  const ownerPhones = new Set(allOwners.map(o => normalizePhone(o.phone)).filter(Boolean));

  const rawChats = await db
    .select({ chat: chats, customerDeletedAt: customers.deletedAt })
    .from(chats)
    .leftJoin(customers, eq(chats.phone, customers.phone))
    .where(isNull(chats.deletedAt))
    .orderBy(desc(chats.lastMessageAt));

  const chatListRaw = rawChats.filter(c => !ownerPhones.has(normalizePhone(c.chat.phone)));

  const globalUpdateAt = chatListRaw.length > 0 ? chatListRaw[0].chat.lastMessageAt : "";
  const totalUnread = chatListRaw.reduce((acc, curr) => acc + curr.chat.unreadCount, 0);

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      {/* Lista de Chats (Esquerda) */}
      <div className="w-[350px] shrink-0 border-r border-gray-200 flex flex-col h-full bg-gray-50/30">
        <div className="p-4 border-b border-gray-200 bg-white flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Atendimentos</h2>
          <Link href="/dashboard/settings/whatsapp" className="text-gray-400 hover:text-gray-600 transition-colors" title="Configurar WhatsApp">
            <Icons.Settings className="w-5 h-5" />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto">
          <ul className="divide-y divide-gray-100">
            {chatListRaw.map(({ chat: c, customerDeletedAt }) => {
              const isActive = c.id === decodedId;
              const isDeleted = customerDeletedAt !== null;
              return (
                <li key={c.id}>
                  <Link
                    href={`/dashboard/chats/${encodeURIComponent(c.id)}`}
                    className={`block p-4 transition-colors ${isActive ? 'bg-indigo-50/50 border-l-4 border-indigo-500' : 'hover:bg-gray-50'} ${isDeleted ? 'opacity-60 grayscale' : ''}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <div className="flex items-center gap-2 pr-4 truncate">
                        <span className={`font-medium truncate ${isActive ? 'text-indigo-900' : 'text-gray-900'}`}>
                          {c.name || c.phone}
                        </span>
                        {isDeleted && <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-200 text-gray-500 font-medium shrink-0">Apagado</span>}
                      </div>
                      {c.unreadCount > 0 && c.id !== decodedId && (
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-green-500 text-white text-[10px] font-bold shrink-0">
                          {c.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className={`text-sm truncate ${isActive ? 'text-indigo-700' : 'text-gray-500'}`}>
                      {formatWhatsAppText(c.lastMessage || "")}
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
        <div className={`h-16 px-6 border-b border-gray-200 flex items-center justify-between shrink-0 shadow-sm z-10 ${isCurrentChatDeleted ? 'bg-gray-100 opacity-90' : 'bg-white'}`}>
          <div className="flex items-center min-w-0">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-4 shrink-0 ${isCurrentChatDeleted ? 'bg-gray-300' : 'bg-gray-100'}`}>
              <Icons.User className={`w-5 h-5 ${isCurrentChatDeleted ? 'text-gray-600' : 'text-gray-500'}`} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h2 className={`text-base font-semibold truncate ${isCurrentChatDeleted ? 'text-gray-600 grayscale' : 'text-gray-900'}`}>{chat.name}</h2>
                {isCurrentChatDeleted && <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-200 text-gray-500 font-medium shrink-0">Apagado</span>}
              </div>
              <p className="text-xs text-gray-500 truncate">{chat.phone}</p>
            </div>
          </div>
          
          {isCurrentChatDeleted && (
            <form action={async () => {
              "use server";
              const { requirePermission: _reqPerm } = await import("@/lib/auth/guards");
              await _reqPerm("CLIENTES_GERENCIAR");
              if (chat.phone) {
                await db.update(customers)
                  .set({ deletedAt: null, updatedAt: new Date().toISOString() })
                  .where(eq(customers.phone, chat.phone));
                
                revalidatePath("/dashboard/chats");
                revalidatePath("/dashboard/customers");
              }
            }}>
              <button type="submit" className="text-sm font-medium bg-white border border-gray-300 text-gray-700 px-3 py-1.5 rounded-md hover:bg-gray-50 hover:text-indigo-600 hover:border-indigo-200 transition-colors shadow-sm shrink-0 flex items-center gap-2">
                <Icons.UserPlus className="w-4 h-4" />
                Recuperar Contato
              </button>
            </form>
          )}
        </div>

        {/* Mensagens */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-2">
          {allMessages.map((msg) => {
            const time = new Date(msg.timestamp).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
            return (
              <div key={msg.id} className={`flex ${msg.fromMe ? 'justify-end' : 'justify-start'} ${msg.isPending ? 'opacity-60' : ''}`}>
                <div className={`max-w-[70%] rounded-lg px-4 py-2 shadow-sm ${msg.fromMe ? 'bg-[#D9FDD3] text-gray-900 rounded-tr-none' : 'bg-white text-gray-900 rounded-tl-none'}`}>
                  <p className="text-sm wrap-break-word whitespace-pre-wrap">{formatWhatsAppText(msg.body)}</p>
                  <div className="flex items-center justify-end gap-1 mt-1 ml-2">
                    <span className="text-[10px] text-gray-500">{time}</span>
                    {msg.isPending && <Icons.Clock className="w-3 h-3 text-gray-400" />}
                  </div>
                </div>
              </div>
            );
          })}
          
          <ChatRealtime chatId={decodedId} messageCount={allMessages.length} outboundCount={dbOutbound.length} />
        </div>

        {/* Input Manual */}
        <div className="p-4 bg-[#F0F2F5] shrink-0">
          <ChatInput chatId={decodedId} />
        </div>
      </div>
    </div>
  );
}

