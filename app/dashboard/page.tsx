import type { Metadata } from "next";
import { getSession } from "@/lib/auth/session";
import { dashboardRepository } from "@/lib/db/repositories/dashboard.repository";
import { reservationRepository } from "@/lib/db/repositories/reservation.repository";
import * as Icons from "lucide-react";
import Link from "next/link";
import CalendarClient from "./calendar/_components/calendar-client";

export const metadata: Metadata = {
  title: "Dashboard | Área Lazer",
};

const formatCurrency = (cents: number) => {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
};

const statusColors = {
  PENDENTE: "bg-yellow-100 text-yellow-800",
  CONFIRMADA: "bg-blue-100 text-blue-800",
  CONCLUIDA: "bg-green-100 text-green-800",
};

export default async function DashboardPage(props: { searchParams: Promise<{ month?: string; year?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await getSession();

  const now = new Date();
  const currentMonth = searchParams.month ? parseInt(searchParams.month, 10) : now.getMonth() + 1;
  const currentYear = searchParams.year ? parseInt(searchParams.year, 10) : now.getFullYear();

  const startDateStr = `${currentYear}-${String(currentMonth).padStart(2, "0")}-01`;
  const lastDay = new Date(currentYear, currentMonth, 0).getDate();
  const endDateStr = `${currentYear}-${String(currentMonth).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const [metrics, upcoming, monthReservations] = await Promise.all([
    dashboardRepository.getMetrics(),
    dashboardRepository.getUpcomingReservations(),
    reservationRepository.findAllByDateRange(startDateStr, endDateStr),
  ]);

  return (
    <div className="p-8 h-screen max-h-screen flex flex-col gap-6 overflow-hidden">
      {/* Header */}
      <div className="shrink-0">
        <h1 className="text-2xl font-bold text-gray-900">
          Olá, {session?.name?.split(" ")[0]}! 👋
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Bem-vindo ao seu painel de controle de locações.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 shrink-0">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-500">
            <h3 className="text-sm font-medium">Receita do Mês</h3>
            <Icons.DollarSign className="w-5 h-5 text-green-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-gray-900">
              {formatCurrency(metrics.revenueThisMonth)}
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500">Confirmada e pendente</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-500">
            <h3 className="text-sm font-medium">Reservas no Mês</h3>
            <Icons.Calendar className="w-5 h-5 text-indigo-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-gray-900">
              {metrics.reservationsThisMonth}
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500">Agendamentos no mês</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-500">
            <h3 className="text-sm font-medium">Clientes Cadastrados</h3>
            <Icons.Users className="w-5 h-5 text-blue-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-gray-900">
              {metrics.totalCustomers}
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500">Total na base de contatos</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-500">
            <h3 className="text-sm font-medium">Locais Ativos</h3>
            <Icons.MapPin className="w-5 h-5 text-orange-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-gray-900">
              {metrics.activePlaces}
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500">Estabelecimentos disponíveis</p>
        </div>
      </div>

      {/* Main Content Area: Calendar + Upcoming */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-0 pb-4">
        
        {/* Calendar Resume (Compact) */}
        <div className="flex flex-col gap-3 min-h-0 overflow-hidden">
          <div className="flex items-center justify-between shrink-0">
            <h2 className="text-lg font-semibold text-gray-900">Visão Geral do Mês</h2>
            <Link href="/dashboard/calendar" className="text-sm font-medium text-blue-600 hover:text-blue-800">
              Tela Cheia &rarr;
            </Link>
          </div>
          <div className="flex-1 min-h-0 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <CalendarClient 
              initialMonth={currentMonth} 
              initialYear={currentYear} 
              reservations={monthReservations} 
              compact={true}
            />
          </div>
        </div>

        {/* Upcoming Reservations List */}
        <div className="flex flex-col gap-3 min-h-0 overflow-hidden">
          <div className="flex items-center justify-between shrink-0">
            <h2 className="text-lg font-semibold text-gray-900">Próximas Reservas</h2>
            <Link href="/dashboard/reservations" className="text-sm font-medium text-blue-600 hover:text-blue-800">
              Ver todas &rarr;
            </Link>
          </div>

          <div className="flex-1 overflow-y-auto min-h-0 pr-1">
            {upcoming.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center h-full flex flex-col items-center justify-center">
                <Icons.CalendarX2 className="mx-auto h-8 w-8 text-gray-400 mb-3" />
                <p className="text-sm font-medium text-gray-900">Agenda livre</p>
                <p className="mt-1 text-sm text-gray-500">Nenhuma reserva agendada para os próximos dias.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3 pb-2">
                {upcoming.map((res) => {
                  const startObj = new Date(`${res.startDate}T12:00:00Z`);
                  const todayDate = new Date();
                  const todayStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, "0")}-${String(todayDate.getDate()).padStart(2, "0")}`;
                  const isToday = res.startDate === todayStr || (todayStr >= res.startDate && todayStr <= res.endDate);
                  
                  return (
                    <Link
                      key={res.id}
                      href={`/dashboard/reservations/${res.id}`}
                      className="group flex flex-col rounded-xl border border-gray-200 bg-white shadow-sm hover:border-blue-300 hover:shadow-md transition-all overflow-hidden relative shrink-0"
                    >
                      {isToday && (
                        <div className="absolute top-0 right-0 rounded-bl-xl bg-indigo-500 px-3 py-1 text-[10px] font-bold text-white uppercase tracking-wider">
                          Hoje
                        </div>
                      )}
                      <div className="p-4 flex flex-col">
                        <div className="flex items-center gap-3">
                          <div className="flex flex-col items-center justify-center min-w-[3rem] px-2 h-12 bg-indigo-50 text-indigo-700 rounded-lg shrink-0">
                            <span className="text-xs font-semibold uppercase">{startObj.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}</span>
                            <span className="text-lg font-bold leading-none">{startObj.getDate()}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-semibold text-gray-900 truncate">
                              {res.placeName}
                            </h4>
                            <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                              <Icons.Clock className="w-3 h-3" />
                              {res.startTime} às {res.endTime}
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center gap-2 text-xs text-gray-600">
                          <Icons.User className="w-3.5 h-3.5" />
                          <span className="truncate font-medium">{res.customerName}</span>
                          <span className={`ml-auto px-2 py-0.5 rounded-full font-bold ${statusColors[res.status as keyof typeof statusColors] || "bg-gray-100 text-gray-800"}`}>
                            {res.status}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
