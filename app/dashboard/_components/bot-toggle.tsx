"use client";

import { useTransition } from "react";
import * as Icons from "lucide-react";
import { toggleBotModeAction } from "@/lib/admin/whatsapp-actions";

export default function BotToggle({ initialMode, isWaConnected }: { initialMode: boolean; isWaConnected: boolean }) {
  const [isPending, startTransition] = useTransition();

  const handleToggle = () => {
    if (!isWaConnected) return;
    startTransition(() => {
      toggleBotModeAction(!initialMode);
    });
  };

  return (
    <div className="mt-auto p-4 border-t border-gray-100 bg-gray-50/50">
      <div className="flex flex-col gap-3">
        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider pl-1">
          Atendimento Automático
        </span>
        <button 
          onClick={handleToggle}
          disabled={isPending || !isWaConnected}
          className={`group relative flex items-center justify-between w-full p-2.5 rounded-xl border transition-all duration-300 ${
            initialMode && isWaConnected
              ? "bg-emerald-50/80 border-emerald-200/60 text-emerald-700" 
              : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"
          } ${isPending || !isWaConnected ? "opacity-50 cursor-not-allowed" : "hover:shadow-sm"}`}
        >
          <div className="flex items-center gap-2.5">
            <div className={`p-1.5 rounded-md transition-colors ${initialMode ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-500'}`}>
              {initialMode ? <Icons.Bot className="w-4 h-4" /> : <Icons.User className="w-4 h-4" />}
            </div>
            <span className="text-sm font-semibold whitespace-nowrap">
              {initialMode ? "Ligado" : "Desligado"}
            </span>
          </div>
          
          <div className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-300 ${initialMode ? "bg-emerald-500" : "bg-gray-200 group-hover:bg-gray-300"}`}>
            <div className={`w-4 h-4 bg-white rounded-full shadow-sm transform transition-transform duration-300 ${initialMode ? "translate-x-5" : "translate-x-0"}`} />
          </div>
        </button>
        <p className="text-[11px] text-gray-500 text-center leading-relaxed px-1">
          {initialMode 
            ? "O robô está respondendo novos clientes ativamente." 
            : "Apenas operadores estão atendendo. O robô está pausado."}
        </p>
      </div>
    </div>
  );
}
