"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export default function ChatRealtime({ chatId, messageCount, outboundCount }: { chatId: string, messageCount: number, outboundCount: number }) {
  const router = useRouter();
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll para a última mensagem
  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messageCount, outboundCount]);

  // Polling para checar novas mensagens
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/chats/${encodeURIComponent(chatId)}/poll`);
        if (res.ok) {
          const data = await res.json();
          // Se a contagem total mudou ou se uma mensagem saiu da fila de outbound, recarrega
          if (data.totalCount !== messageCount || data.outboundCount !== outboundCount) {
            router.refresh();
          }
        }
      } catch (err) {
        // Ignora erros de rede no polling
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [chatId, messageCount, outboundCount, router]);

  return <div ref={bottomRef} className="h-1 shrink-0" />;
}
