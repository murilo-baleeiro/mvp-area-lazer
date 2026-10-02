"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import * as Icons from "lucide-react";
import type { ReservationWithDetails } from "@/lib/db/repositories/reservation.repository";
import Link from "next/link";

type CalendarClientProps = {
  initialMonth: number;
  initialYear: number;
  reservations: ReservationWithDetails[];
  compact?: boolean;
};

export default function CalendarClient({ initialMonth, initialYear, reservations, compact = false }: CalendarClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedDate, setSelectedDate] = useState<string | null>(searchParams.get("date") || null);

  // Month navigation
  const prevMonth = () => {
    let newM = initialMonth - 1;
    let newY = initialYear;
    if (newM < 1) {
      newM = 12;
      newY -= 1;
    }
    router.push(`/dashboard${compact ? "" : "/calendar"}?month=${newM}&year=${newY}`);
  };

  const nextMonth = () => {
    let newM = initialMonth + 1;
    let newY = initialYear;
    if (newM > 12) {
      newM = 1;
      newY += 1;
    }
    router.push(`/dashboard${compact ? "" : "/calendar"}?month=${newM}&year=${newY}`);
  };

  // Calendar logic
  const daysInMonth = new Date(initialYear, initialMonth, 0).getDate();
  const firstDayOfMonth = new Date(initialYear, initialMonth - 1, 1).getDay(); // 0 (Sun) to 6 (Sat)

  const days: { dateStr: string; dayNum: number; isCurrentMonth: boolean }[] = [];

  // Pad beginning with previous month days
  const prevMonthDays = new Date(initialYear, initialMonth - 1, 0).getDate();
  for (let i = 0; i < firstDayOfMonth; i++) {
    const dayNum = prevMonthDays - firstDayOfMonth + i + 1;
    const m = initialMonth === 1 ? 12 : initialMonth - 1;
    const y = initialMonth === 1 ? initialYear - 1 : initialYear;
    days.push({
      dateStr: `${y}-${String(m).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`,
      dayNum,
      isCurrentMonth: false,
    });
  }

  // Actual days
  for (let i = 1; i <= daysInMonth; i++) {
    const dateStr = `${initialYear}-${String(initialMonth).padStart(2, "0")}-${String(i).padStart(2, "0")}`;
    days.push({
      dateStr,
      dayNum: i,
      isCurrentMonth: true,
    });
  }

  // Pad end to make full rows of 7 with next month days
  const remainder = days.length % 7;
  if (remainder !== 0) {
    const trailingDays = 7 - remainder;
    for (let i = 1; i <= trailingDays; i++) {
      const m = initialMonth === 12 ? 1 : initialMonth + 1;
      const y = initialMonth === 12 ? initialYear + 1 : initialYear;
      days.push({
        dateStr: `${y}-${String(m).padStart(2, "0")}-${String(i).padStart(2, "0")}`,
        dayNum: i,
        isCurrentMonth: false,
      });
    }
  }

  const getReservationsForDate = (dateStr: string) => {
    return reservations.filter(r => dateStr >= r.startDate && dateStr <= r.endDate);
  };

  const statusColors: Record<string, string> = {
    CONFIRMADA: "bg-green-100 text-green-800 border-green-200",
    PENDENTE: "bg-yellow-100 text-yellow-800 border-yellow-200",
    CANCELADA: "bg-red-100 text-red-800 border-red-200",
    FINALIZADA: "bg-blue-100 text-blue-800 border-blue-200",
  };

  const statusBgColors: Record<string, string> = {
    CONFIRMADA: "bg-green-500",
    PENDENTE: "bg-yellow-500",
    CANCELADA: "bg-red-500",
    FINALIZADA: "bg-blue-500",
  };

  const cardStyles: Record<string, string> = {
    CONFIRMADA: "border-green-300 bg-green-100 hover:border-green-400 hover:bg-green-200",
    PENDENTE: "border-yellow-300 bg-yellow-100 hover:border-yellow-400 hover:bg-yellow-200",
    CANCELADA: "border-red-300 bg-red-100 hover:border-red-400 hover:bg-red-200",
    FINALIZADA: "border-blue-300 bg-blue-100 hover:border-blue-400 hover:bg-blue-200",
  };

  const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

  // Selected Day Details
  const selectedReservations = selectedDate ? getReservationsForDate(selectedDate) : [];

  return (
    <div className={`flex flex-col lg:flex-row gap-6 h-full ${compact ? "" : "h-full"}`}>
      {/* Calendar Grid */}
      <div className={`flex-1 w-full flex flex-col ${compact ? "p-4 h-full" : "bg-white rounded-xl shadow-sm border border-gray-200 p-6 h-full"}`}>
        <div className={`flex items-center justify-between ${compact ? "mb-3" : "mb-6"}`}>
          <h2 className={`${compact ? "text-base" : "text-xl"} font-bold text-gray-800`}>
            {monthNames[initialMonth - 1]} {initialYear}
          </h2>
          <div className="flex space-x-1">
            <button onClick={prevMonth} className={`border border-gray-200 rounded-lg text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-gray-50 transition-colors ${compact ? "p-1" : "p-2"}`}><Icons.ChevronLeft className="w-5 h-5" /></button>
            <button onClick={nextMonth} className={`border border-gray-200 rounded-lg text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-gray-50 transition-colors ${compact ? "p-1" : "p-2"}`}><Icons.ChevronRight className="w-5 h-5" /></button>
          </div>
        </div>

        <div className={`flex flex-col bg-gray-200 border border-gray-200 rounded-lg overflow-hidden flex-1 min-h-0 gap-px ${compact ? "" : ""}`}>
          <div className="grid grid-cols-7 gap-px shrink-0">
            {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((day) => (
              <div key={day} className={`bg-gray-50 flex items-center justify-center font-semibold text-gray-500 uppercase ${compact ? "py-1 text-[11px]" : "py-2 text-sm"}`}>
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 auto-rows-fr gap-px flex-1 min-h-0">
            {days.map((dayObj, index) => {
              const { dateStr, dayNum, isCurrentMonth } = dayObj;
              const dayReservations = getReservationsForDate(dateStr);
              const isSelected = selectedDate === dateStr;
              const todayDate = new Date();
              const todayStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, "0")}-${String(todayDate.getDate()).padStart(2, "0")}`;
              const isToday = dateStr === todayStr;

              return (
                <div
                  key={dateStr}
                  onClick={() => {
                    if (compact) {
                      router.push(`/dashboard/calendar?month=${initialMonth}&year=${initialYear}&date=${dateStr}`);
                    } else {
                      setSelectedDate(dateStr);
                    }
                  }}
                  className={`p-1 flex flex-col transition-colors overflow-hidden relative cursor-pointer hover:bg-blue-50/50 ${isCurrentMonth ? "bg-white" : "bg-gray-50/50"
                    } ${isSelected && !compact ? "ring-2 ring-blue-500 inset-0 z-10" : ""}`}
                >
                  <div className={`flex justify-between items-start shrink-0 ${compact ? "mb-1" : "mb-2"}`}>
                    <span
                      className={`flex items-center justify-center rounded-full ${compact ? "w-5 h-5 text-xs" : "w-7 h-7 text-sm"
                        } ${isToday
                          ? "bg-blue-600 text-white font-bold"
                          : isSelected && !compact
                            ? "text-blue-700 font-bold"
                            : isCurrentMonth
                              ? "text-gray-700 font-medium"
                              : "text-gray-400"
                        }`}
                    >
                      {dayNum}
                    </span>
                    {!compact && dayReservations.length > 0 && (
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${isCurrentMonth ? "bg-blue-100 text-blue-700" : "bg-gray-200 text-gray-500"}`}>
                        {dayReservations.length}
                      </span>
                    )}
                  </div>

                  {compact && dayReservations.length > 0 && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full shadow-sm ${isCurrentMonth ? "bg-blue-100 text-blue-800 border border-blue-200" : "bg-gray-200 text-gray-500"}`}>
                        {dayReservations.length} {dayReservations.length === 1 ? "res." : "res."}
                      </span>
                    </div>
                  )}

                  <div className={`mt-auto w-full ${compact ? "flex flex-col gap-0.5 px-0.5 pb-0.5" : "flex flex-col gap-1 pb-1"}`}>
                    {compact ? (
                      // Compact mode: tiny lines/dots
                      dayReservations.slice(0, 4).map(res => {
                        const isStart = res.startDate === dateStr;
                        const isEnd = res.endDate === dateStr;
                        const isSingle = isStart && isEnd;
                        const bgColor = isCurrentMonth ? statusBgColors[res.status] || "bg-gray-300" : "bg-gray-200";

                        if (isSingle) {
                          return <div key={res.id} className={`w-1.5 h-1.5 rounded-full ${bgColor} shrink-0`} title={`${res.startTime} - ${res.customerName}`} />;
                        }

                        let shapeClass = "";
                        let marginClass = "";
                        if (isStart) {
                          shapeClass = "rounded-l-full rounded-r-none";
                          marginClass = "mr-[-5px] w-[calc(100%+5px)]";
                        } else if (isEnd) {
                          shapeClass = "rounded-r-full rounded-l-none";
                          marginClass = "ml-[-5px] w-[calc(100%+5px)]";
                        } else {
                          shapeClass = "rounded-none";
                          marginClass = "mx-[-5px] w-[calc(100%+10px)]";
                        }

                        return (
                          <div key={res.id} className={`h-1.5 ${shapeClass} ${marginClass} ${bgColor} z-10 relative`} title={`${res.startTime} - ${res.customerName}`} />
                        );
                      })
                    ) : (
                      // Full mode: show text blocks
                      <>
                        {dayReservations.slice(0, 3).map(res => {
                          const isStart = res.startDate === dateStr;
                          const isEnd = res.endDate === dateStr;
                          const isSingle = isStart && isEnd;

                          let shapeClass = "rounded";
                          let marginClass = "mx-1";
                          let borderClass = "border";

                          if (!isSingle) {
                            if (isStart) {
                              shapeClass = "rounded-l-md rounded-r-none";
                              marginClass = "ml-1 mr-[-5px] pr-2";
                              borderClass = "border border-r-0";
                            } else if (isEnd) {
                              shapeClass = "rounded-r-md rounded-l-none";
                              marginClass = "mr-1 ml-[-5px] pl-2";
                              borderClass = "border border-l-0";
                            } else {
                              shapeClass = "rounded-none";
                              marginClass = "mx-[-5px] px-2";
                              borderClass = "border-y border-x-0";
                            }
                          }

                          const colorClass = isCurrentMonth
                            ? statusColors[res.status] || "bg-gray-100"
                            : "bg-gray-100 text-gray-400 border-gray-200";

                          return (
                            <div
                              key={res.id}
                              className={`text-[10px] px-1.5 py-1 min-h-6.5 flex items-center truncate z-10 relative ${shapeClass} ${marginClass} ${borderClass} ${colorClass}`}
                              title={`${res.startTime} - ${res.customerName}`}
                            >
                              {isStart || isSingle ? `${res.startTime} - ${res.customerName.split(" ")[0]}` : "\u00A0"}
                            </div>
                          );
                        })}
                        {dayReservations.length > 3 && (
                          <div className="text-[10px] text-gray-500 text-center font-medium mt-0.5">
                            +{dayReservations.length - 3} mais
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Side Panel for Selected Day - Only visible in full mode */}
      {!compact && (
        <div className="w-full lg:w-80 shrink-0 h-full overflow-y-auto pr-0 lg:pr-4 pb-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-1">
              {selectedDate ? new Date(selectedDate + "T12:00:00").toLocaleDateString('pt-BR') : "Selecione um dia"}
            </h3>
            <p className="text-sm text-gray-500 mb-6">
              {selectedDate
                ? `${selectedReservations.length} reserva(s) encontrada(s)`
                : "Clique em um dia no calendário para ver os detalhes das reservas."}
            </p>

            <div className="space-y-3">
              {selectedReservations.map(res => (
                <Link key={res.id} href={`/dashboard/reservations/${res.id}`} className="block">
                  <div className={`p-4 border rounded-xl shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all group cursor-pointer ${cardStyles[res.status] || "bg-white border-gray-100 hover:border-blue-200"}`}>
                    <div className="flex justify-between items-start mb-3">
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${statusColors[res.status]}`}>
                        {res.status}
                      </span>
                      <span className="text-xs font-medium text-gray-500 flex items-center gap-1.5 bg-white/60 px-2 py-1 rounded-md">
                        <Icons.Clock className="w-3.5 h-3.5 text-gray-400" /> {res.startTime} - {res.endTime}
                      </span>
                    </div>
                    <p className="font-semibold text-gray-900 text-sm group-hover:text-blue-600 transition-colors truncate">
                      {res.customerName}
                    </p>
                    <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-2 truncate">
                      <Icons.MapPin className="w-3.5 h-3.5 text-gray-400" /> {res.placeName}
                    </p>
                  </div>
                </Link>
              ))}

              {selectedDate && selectedReservations.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                  <Icons.CalendarX className="w-8 h-8 mx-auto mb-2 opacity-20" />
                  <p className="text-sm">Nenhuma reserva para este dia.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
