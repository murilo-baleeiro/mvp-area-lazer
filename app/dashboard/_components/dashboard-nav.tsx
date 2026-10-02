"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = {
  href: string;
  label: string;
  requiredPermission?: string;
};

type Props = {
  isAdmin: boolean;
  permissions?: string[];
  isWaConnected: boolean;
};

const mainNav: NavItem[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/calendar", label: "Calendário", requiredPermission: "RESERVAS_VER" },
  { href: "/dashboard/places", label: "Locais", requiredPermission: "LOCAIS_VER" },
  { href: "/dashboard/customers", label: "Clientes", requiredPermission: "CLIENTES_VER" },
  { href: "/dashboard/reservations", label: "Reservas", requiredPermission: "RESERVAS_VER" },
  { href: "/dashboard/chats", label: "Atendimento (WhatsApp)" },
];

const adminNav: NavItem[] = [
  { href: "/dashboard/admin/users", label: "Usuários" },
  { href: "/dashboard/admin/groups", label: "Grupos de Acesso" },
  { href: "/dashboard/settings/whatsapp", label: "Configurar WhatsApp" },
];

export default function DashboardNav({ isAdmin, permissions = [], isWaConnected }: Props) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname.startsWith(href);

  const canView = (item: NavItem) => {
    if (isAdmin) return true;
    if (!item.requiredPermission) return true;
    return permissions.includes(item.requiredPermission);
  };

  const visibleMainNav = mainNav.filter(canView);
  const visibleAdminNav = adminNav.filter(canView);

  return (
    <nav className="flex-1 px-3 py-4 overflow-y-auto">
      <ul className="space-y-0.5">
        {visibleMainNav.map((item) => {
          const locked = !isWaConnected && item.href === "/dashboard/chats";
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`flex items-center px-3 py-2 rounded-md text-sm transition-colors ${isActive(item.href)
                  ? "bg-gray-100 text-gray-900 font-medium"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium"
                  } ${locked ? "opacity-40 pointer-events-none" : ""}`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>

      {visibleAdminNav.length > 0 && (
        <>
          <div className="mt-6 mb-2 px-3">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Administração
            </h3>
          </div>
          <ul className="space-y-0.5">
            {visibleAdminNav.map((item) => {
              const isSetupLink = item.href === "/dashboard/settings/whatsapp";
              const locked = !isWaConnected && item.href === "/dashboard/chats"; // None of adminNav is /dashboard/chats, so locked is always false here.
              const needsSetup = !isWaConnected && isSetupLink;

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center px-3 py-2 rounded-md text-sm transition-colors ${needsSetup
                      ? "bg-transparent"
                      : isActive(item.href)
                        ? "bg-gray-100 text-gray-900 font-medium"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium"
                      } ${locked ? "opacity-40 pointer-events-none" : ""}`}
                  >
                    {needsSetup ? (
                      <span className="relative inline-flex">
                        <span className="relative inline-flex text-green-600 font-semibold">
                          {item.label}
                        </span>
                      </span>
                    ) : (
                      <span>{item.label}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </nav>
  );
}
