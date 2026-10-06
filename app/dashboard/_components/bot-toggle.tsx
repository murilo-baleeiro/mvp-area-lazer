"use client";

import { useTransition } from "react";
import * as Icons from "lucide-react";
import { toggleBotModeAction } from "@/lib/admin/whatsapp-actions";

export default function BotToggle({ initialMode, isWaConnected }: { initialMode: string; isWaConnected: boolean }) {
  const [isPending, startTransition] = useTransition();

  const setMode = (mode: string) => {
    if (!isWaConnected || isPending) return;
    startTransition(() => {
      toggleBotModeAction(mode);
    });
  };

  return (
    <div className="mt-auto p-4 border-t border-gray-100 bg-gray-50/50">
      <div className="flex flex-col gap-3">
        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider pl-1">
          Modo de Atendimento
        </span>
        
        <div className="grid grid-cols-1 gap-2">
          <button 
            onClick={() => setMode("false")}
            disabled={isPending || !isWaConnected}
            className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
              initialMode === "false" 
                ? "bg-gray-100 border-gray-300 text-gray-800 font-semibold" 
                : "bg-white border-gray-200 text-gray-500 hover:border-gray-300"
            } ${(!isWaConnected || isPending) ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <div className="flex items-center gap-2.5 cursor-pointer">
              <Icons.User className="w-4 h-4" />
              <span className="text-sm">Manual</span>
            </div>
            {initialMode === "false" && <Icons.Check className="w-4 h-4 text-gray-600" />}
          </button>

          <button 
            onClick={() => setMode("true")}
            disabled={isPending || !isWaConnected}
            className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
              initialMode === "true" 
                ? "bg-emerald-50 border-emerald-200 text-emerald-700 font-semibold" 
                : "bg-white border-gray-200 text-gray-500 hover:border-gray-300"
            } ${(!isWaConnected || isPending) ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <div className="flex items-center gap-2.5 ">
              <Icons.Bot className="w-4 h-4" />
              <span className="text-sm">Regras (Palavras)</span>
            </div>
            {initialMode === "true" && <Icons.Check className="w-4 h-4 text-emerald-600" />}
          </button>

          <button 
            onClick={() => setMode("ai")}
            disabled={isPending || !isWaConnected}
            className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
              initialMode === "ai" 
                ? "bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold shadow-inner" 
                : "bg-white border-gray-200 text-gray-500 hover:border-gray-300"
            } ${(!isWaConnected || isPending) ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <div className="flex items-center gap-2.5 cursor-pointer">
              <Icons.BrainCircuit className="w-4 h-4" />
              <span className="text-sm">Agente de IA ✨</span>
            </div>
            {initialMode === "ai" && <Icons.Check className="w-4 h-4 text-indigo-600" />}
          </button>
        </div>
      </div>
    </div>
  );
}
