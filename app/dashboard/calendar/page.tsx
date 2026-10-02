import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { groupRepository } from "@/lib/db/repositories/group.repository";
import { reservationRepository } from "@/lib/db/repositories/reservation.repository";
import CalendarClient from "./_components/calendar-client";

export default async function CalendarPage(props: {
  searchParams: Promise<{ month?: string; year?: string }>;
}) {
  const searchParams = await props.searchParams;
  const session = await getSession();
  if (!session) redirect("/login");

  if (session.role !== "ADMIN") {
    const permissions = await groupRepository.getUserPermissions(session.userId);
    if (!permissions.includes("RESERVAS_VER")) {
      redirect("/dashboard");
    }
  }

  // Parse month and year from URL, defaulting to current date
  const now = new Date();
  const currentMonth = searchParams.month ? parseInt(searchParams.month, 10) : now.getMonth() + 1;
  const currentYear = searchParams.year ? parseInt(searchParams.year, 10) : now.getFullYear();

  // Create start and end date for the month query (YYYY-MM-DD)
  // We fetch a bit more (from the 1st to 31st of the month, or pad for the grid)
  const startDateStr = `${currentYear}-${String(currentMonth).padStart(2, "0")}-01`;
  const lastDay = new Date(currentYear, currentMonth, 0).getDate();
  const endDateStr = `${currentYear}-${String(currentMonth).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const reservations = await reservationRepository.findAllByDateRange(startDateStr, endDateStr);

  return (
    <main className="flex-1 p-8 h-screen max-h-screen flex flex-col min-h-0 overflow-hidden bg-gray-50/50">
      <h1 className="text-2xl font-bold text-gray-900 mb-6 shrink-0">Calendário de Reservas</h1>
      
      <div className="flex-1 min-h-0 w-full overflow-hidden">
        <CalendarClient 
          initialMonth={currentMonth} 
          initialYear={currentYear} 
          reservations={reservations} 
        />
      </div>
    </main>
  );
}
