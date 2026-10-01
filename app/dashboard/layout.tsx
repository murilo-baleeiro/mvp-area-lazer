import { getSession } from "@/lib/auth/session";
import { logoutAction } from "@/lib/auth/actions";
import DashboardNav from "./_components/dashboard-nav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  const isAdmin = session?.role === "ADMIN";

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 w-56 flex flex-col bg-white border-r border-gray-200 z-10">
        {/* Logo */}
        <div className="flex items-center px-4 h-14 border-b border-gray-200">
          <span className="text-base font-semibold text-gray-900">
            Área Lazer
          </span>
        </div>

        {/* Nav links */}
        <DashboardNav isAdmin={isAdmin} />

        {/* Footer do sidebar */}
        <div className="px-4 py-4 border-t border-gray-200">
          <p className="text-xs font-medium text-gray-700 truncate">
            {session?.name}
          </p>
          <p className="text-xs text-gray-400 mb-2">{session?.username}</p>
          <form action={logoutAction}>
            <button
              type="submit"
              className="text-xs text-gray-500 hover:text-gray-900 transition-colors"
            >
              Sair
            </button>
          </form>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <div className="ml-56 flex-1 flex flex-col min-h-screen">
        {children}
      </div>
    </div>
  );
}

