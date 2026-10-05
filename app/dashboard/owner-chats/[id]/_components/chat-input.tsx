"use client";

import { useState, useRef, useEffect } from "react";
import * as Icons from "lucide-react";
import { sendChatMessageAction } from "@/lib/admin/whatsapp-actions";

type Place = {
  id: string;
  name: string;
  address: string;
  maxCapacity: number;
  price: number;
  priceType: "HOURLY" | "DAILY";
  active: boolean;
};

export default function ChatInput({ chatId }: { chatId: string }) {
  const [body, setBody] = useState("");
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Debounce e fetch
  useEffect(() => {
    const match = body.match(/^\/locais:(.*)$/);
    if (match) {
      const query = match[1];
      if (query.length >= 3) {
        setShowSuggestions(true);
        setLoadingSuggestions(true);
        const timer = setTimeout(async () => {
          try {
            const res = await fetch(`/api/places/search?q=${encodeURIComponent(query)}`);
            const data = await res.json();
            if (data.places) setSuggestions(data.places);
          } catch (e) {
            console.error(e);
          } finally {
            setLoadingSuggestions(false);
          }
        }, 300);
        return () => clearTimeout(timer);
      } else {
        setSuggestions([]);
      }
    } else if (body === "/locais") {
      // Opcional: mostrar todos ao digitar apenas /locais
      setShowSuggestions(true);
      setLoadingSuggestions(true);
      const timer = setTimeout(async () => {
        try {
          const res = await fetch(`/api/places/search`);
          const data = await res.json();
          if (data.places) setSuggestions(data.places);
        } catch (e) {
          console.error(e);
        } finally {
          setLoadingSuggestions(false);
        }
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setShowSuggestions(false);
      setSuggestions([]);
    }
  }, [body]);

  const insertSuggestion = (place: Place) => {
    const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val / 100);
    const typeLabel = place.priceType === 'HOURLY' ? 'por hora' : 'a diária';
    
    const formattedText = `*${place.name}*
📍 *Local:* ${place.address}
👥 *Capacidade:* Até ${place.maxCapacity} pessoas
💰 *Valor:* ${formatCurrency(place.price)} ${typeLabel}
📌 *Status:* ${place.active ? 'Disponível para reservas' : 'Temporariamente indisponível'}`;

    setBody(formattedText);
    setShowSuggestions(false);
    
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const form = e.currentTarget.closest("form");
      if (form) form.requestSubmit();
    }
  };

  return (
    <form
      action={async (formData) => {
        let text = formData.get("body") as string;
        if (!text.trim()) return;

        if (text.trim() === "/locais") {
          try {
            const res = await fetch(`/api/places/search?all=true`);
            const data = await res.json();
            if (data.places && data.places.length > 0) {
              const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val / 100);
              const activePlaces = data.places.filter((p: any) => p.active);
              
              if (activePlaces.length > 0) {
                let newText = "*Confira nossos lugares disponíveis para locação:*\n\n";
                activePlaces.forEach((p: any) => {
                  const typeLabel = p.priceType === 'HOURLY' ? 'por hora' : 'a diária';
                  newText += `*-${p.name}*\n📍 *Local:* ${p.address}\n👥 *Capacidade:* Até ${p.maxCapacity} pessoas\n💰 *Valor:* ${formatCurrency(p.price)} ${typeLabel}\n\n`;
                });
                newText += "Qual desses mais chamou a sua atenção?";
                formData.set("body", newText);
              }
            }
          } catch (e) {
            console.error(e);
          }
        } else if (text.trim() === "/reserva") {
          try {
            const res = await fetch(`/api/reservations/chat?chatId=${encodeURIComponent(chatId)}`);
            const data = await res.json();
            if (data.reservations && data.reservations.length > 0) {
              // Pegar a reserva mais recente ou a confirmada mais recente
              const r = data.reservations.find((res: any) => res.status === 'CONFIRMADA') || data.reservations[0];
              const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val / 100);
              const formatDate = (dateStr: string) => dateStr.split('-').reverse().join('/');
              
              let newText = `✅ *Reserva Confirmada!*\n\nOlá! Passando para confirmar os detalhes da sua reserva conosco:\n\n`;
              newText += `🏡 *Local:* ${r.placeName}\n`;
              newText += `📍 *Endereço:* ${r.placeAddress}\n`;
              newText += `📅 *Data:* ${formatDate(r.startDate)} a ${formatDate(r.endDate)}\n`;
              newText += `⏰ *Horário:* ${r.startTime} às ${r.endTime}\n`;
              newText += `💰 *Valor Acordado:* ${formatCurrency(r.amount)}\n\n`;
              newText += `Qualquer dúvida, estamos à disposição!`;
              
              formData.set("body", newText);
            } else {
               formData.set("body", "❌ Nenhuma reserva encontrada para este contato.");
            }
          } catch (e) {
            console.error(e);
          }
        }

        setBody(""); // limpa logo após envio
        await sendChatMessageAction(chatId, formData);
      }}
      className="flex gap-2 items-end relative w-full"
    >
      {showSuggestions && (
        <div className="absolute bottom-full mb-2 left-0 w-full max-w-lg bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden z-50">
          <div className="bg-gray-50 px-3 py-2 border-b border-gray-200 text-xs font-medium text-gray-500 uppercase flex justify-between items-center">
            Resultados de Locais
            {loadingSuggestions && <Icons.Loader2 className="w-3 h-3 animate-spin" />}
          </div>
          <div className="max-h-60 overflow-y-auto">
            {suggestions.length === 0 && !loadingSuggestions ? (
              <div className="p-3 text-sm text-gray-500 text-center">Nenhum local encontrado.</div>
            ) : (
              suggestions.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => insertSuggestion(place)}
                  className="w-full text-left p-3 hover:bg-gray-50 border-b border-gray-100 last:border-0 transition-colors flex flex-col gap-1"
                >
                  <div className="flex justify-between items-start">
                    <span className="font-semibold text-gray-900 text-sm">{place.name}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${place.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {place.active ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                  <span className="text-xs text-gray-500 truncate">{place.address}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      <textarea
        ref={inputRef}
        name="body"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Digite uma mensagem (ou use /locais, /reserva)..."
        required
        rows={Math.min(body.split('\n').length, 5)}
        className="flex-1 bg-white rounded-lg px-4 py-3 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-500 resize-none max-h-32 min-h-11"
      />
      <button
        type="submit"
        disabled={!body.trim()}
        className="w-12 h-12 rounded-full bg-[#00A884] hover:bg-[#008f6f] transition-colors flex items-center justify-center text-white shrink-0 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Icons.Send className="w-5 h-5" />
      </button>
    </form>
  );
}

