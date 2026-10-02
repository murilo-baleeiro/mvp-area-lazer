"use client";

import { useState } from "react";
import * as Icons from "lucide-react";

type Props = {
  initialStartDate?: string;
  initialEndDate?: string;
  onRangeChange?: (start: string, end: string) => void;
};

export default function DateRangePicker({ initialStartDate, initialEndDate, onRangeChange }: Props) {
  const [currentMonth, setCurrentMonth] = useState(() => {
    if (initialStartDate) return new Date(initialStartDate + "T12:00:00").getMonth();
    return new Date().getMonth();
  });
  const [currentYear, setCurrentYear] = useState(() => {
    if (initialStartDate) return new Date(initialStartDate + "T12:00:00").getFullYear();
    return new Date().getFullYear();
  });

  const [startDate, setStartDate] = useState<string | null>(initialStartDate || null);
  const [endDate, setEndDate] = useState<string | null>(initialEndDate || null);
  const [hoverDate, setHoverDate] = useState<string | null>(null);

  const prevMonth = () => {
    let m = currentMonth - 1;
    let y = currentYear;
    if (m < 0) {
      m = 11;
      y -= 1;
    }
    setCurrentMonth(m);
    setCurrentYear(y);
  };

  const nextMonth = () => {
    let m = currentMonth + 1;
    let y = currentYear;
    if (m > 11) {
      m = 0;
      y += 1;
    }
    setCurrentMonth(m);
    setCurrentYear(y);
  };

  const handleDayClick = (dateStr: string) => {
    if (!startDate || (startDate && endDate)) {
      setStartDate(dateStr);
      setEndDate(null);
      if (onRangeChange) onRangeChange(dateStr, dateStr);
    } else if (startDate && !endDate) {
      if (dateStr < startDate) {
        setStartDate(dateStr);
        setEndDate(startDate);
        if (onRangeChange) onRangeChange(dateStr, startDate);
      } else {
        setEndDate(dateStr);
        if (onRangeChange) onRangeChange(startDate, dateStr);
      }
    }
  };

  const handleMouseEnter = (dateStr: string) => {
    if (startDate && !endDate) {
      setHoverDate(dateStr);
    }
  };

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();

  const days: { dateStr: string; dayNum: number; isCurrentMonth: boolean }[] = [];
  const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();
  
  for (let i = 0; i < firstDayOfMonth; i++) {
    const dayNum = prevMonthDays - firstDayOfMonth + i + 1;
    const m = currentMonth === 0 ? 12 : currentMonth;
    const y = currentMonth === 0 ? currentYear - 1 : currentYear;
    days.push({
      dateStr: `${y}-${String(m).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`,
      dayNum,
      isCurrentMonth: false,
    });
  }

  for (let i = 1; i <= daysInMonth; i++) {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(i).padStart(2, "0")}`;
    days.push({ dateStr, dayNum: i, isCurrentMonth: true });
  }

  const remainder = days.length % 7;
  if (remainder !== 0) {
    const trailingDays = 7 - remainder;
    for (let i = 1; i <= trailingDays; i++) {
      const m = currentMonth === 11 ? 1 : currentMonth + 2;
      const y = currentMonth === 11 ? currentYear + 1 : currentYear;
      days.push({
        dateStr: `${y}-${String(m).padStart(2, "0")}-${String(i).padStart(2, "0")}`,
        dayNum: i,
        isCurrentMonth: false,
      });
    }
  }

  const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

  const safeHover = hoverDate || startDate;

  return (
    <div className="flex flex-col border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm">
      <input type="hidden" name="startDate" value={startDate || ""} />
      <input type="hidden" name="endDate" value={endDate || startDate || ""} />
      
      <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-200">
        <button type="button" onClick={prevMonth} className="p-1 rounded hover:bg-gray-200 text-gray-600">
          <Icons.ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-sm font-semibold text-gray-800">
          {monthNames[currentMonth]} {currentYear}
        </span>
        <button type="button" onClick={nextMonth} className="p-1 rounded hover:bg-gray-200 text-gray-600">
          <Icons.ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-px bg-gray-200 text-center text-xs font-semibold text-gray-500 uppercase">
        {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(day => (
          <div key={day} className="bg-white py-1">{day}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-px bg-gray-200">
        {days.map((dayObj) => {
          const { dateStr, dayNum, isCurrentMonth } = dayObj;
          
          let isSelected = false;
          let inRange = false;

          if (startDate && endDate) {
            isSelected = dateStr === startDate || dateStr === endDate;
            inRange = dateStr >= startDate && dateStr <= endDate;
          } else if (startDate) {
            isSelected = dateStr === startDate;
            if (safeHover && startDate) {
              const start = startDate < safeHover ? startDate : safeHover;
              const end = startDate < safeHover ? safeHover : startDate;
              inRange = dateStr >= start && dateStr <= end;
            }
          }

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => handleDayClick(dateStr)}
              onMouseEnter={() => handleMouseEnter(dateStr)}
              className={`aspect-square flex items-center justify-center text-sm transition-colors ${
                !isCurrentMonth ? "text-gray-300 bg-white" :
                isSelected ? "bg-blue-600 text-white font-bold" :
                inRange ? "bg-blue-100 text-blue-900" :
                "bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              {dayNum}
            </button>
          );
        })}
      </div>
      
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 text-xs text-gray-600 text-center flex items-center justify-center gap-1">
        <Icons.CalendarRange className="w-3.5 h-3.5" />
        {startDate && endDate 
          ? `${startDate.split("-").reverse().join("/")} até ${endDate.split("-").reverse().join("/")}`
          : startDate 
            ? "Selecione a data de término..."
            : "Selecione a data de início"
        }
      </div>
    </div>
  );
}
