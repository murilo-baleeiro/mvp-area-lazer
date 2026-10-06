export const dynamic = "force-dynamic";
import { db } from "@/lib/db";
import { chats, customers, owners } from "@/lib/db/schema";
import { desc, eq, isNull, and, isNotNull } from "drizzle-orm";
import * as Icons from "lucide-react";
import Link from "next/link";
import { requirePermission } from "@/lib/auth/guards";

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

function normalizePhone(phone: string | null | undefined) {
  if (!phone) return "";
  let num = phone.replace(/\D/g, "");
  if (num.startsWith("55") && num.length > 11) {
    num = num.substring(2);
  }
  return num;
}

export default async function ChatsIndexPage() {
  await requirePermission("ATENDIMENTOS_VER");

  const allOwners = await db.select({ phone: owners.phone }).from(owners);
  const ownerPhones = new Set(allOwners.map(o => normalizePhone(o.phone)).filter(Boolean));

  const rawChats = await db
    .select({ chat: chats, customerDeletedAt: customers.deletedAt })
    .from(chats)
    .leftJoin(customers, eq(chats.phone, customers.phone))
    .where(isNull(chats.deletedAt))
    .orderBy(desc(chats.lastMessageAt));

  const chatListRaw = rawChats.filter(c => ownerPhones.has(normalizePhone(c.chat.phone)));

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
          {chatListRaw.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">
              Nenhuma conversa registrada ainda.
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {chatListRaw.map(({ chat, customerDeletedAt }) => {
                const isDeleted = customerDeletedAt !== null;
                return (
                  <li key={chat.id}>
                    <Link href={`/dashboard/owner-chats/${chat.id}`} className={`block p-4 hover:bg-gray-50 transition-colors ${isDeleted ? 'opacity-60 grayscale' : ''}`}>
                      <div className="flex justify-between items-start mb-1">
                        <div className="flex items-center gap-2 pr-4 truncate">
                          <span className="font-medium text-gray-900 truncate">{chat.name || chat.phone}</span>
                          {isDeleted && <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-200 text-gray-500 font-medium shrink-0">Apagado</span>}
                        </div>
                        {chat.unreadCount > 0 && (
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-green-500 text-white text-[10px] font-bold shrink-0">
                            {chat.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 truncate">{formatWhatsAppText(chat.lastMessage || "")}</p>
                    </Link>
                  </li>
                );
              })}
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

