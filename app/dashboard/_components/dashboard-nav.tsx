"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = {
  href: string;
  label: string;
};

type Props = {
  isAdmin: boolean;
};

const mainNav: NavItem[] = [
  { href: "/dashboard", label: "Dashboard" },
];

const adminNav: NavItem[] = [
  { href: "/dashboard/admin/users", label: "Usuários" },
  { href: "/dashboard/admin/groups", label: "Grupos de Acesso" },
];

export default function DashboardNav({ isAdmin }: Props) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname.startsWith(href);

  return (
    <nav className="flex-1 px-3 py-4 overflow-y-auto">
      <ul className="space-y-0.5">
        {mainNav.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className={`flex items-center rounded-md px-3 py-2 text-sm transition-colors ${
                isActive(item.href)
                  ? "bg-gray-100 text-gray-900 font-medium"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>

      {isAdmin && (
        <>
          <p className="mt-6 mb-1.5 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Administração
          </p>
          <ul className="space-y-0.5">
            {adminNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center rounded-md px-3 py-2 text-sm transition-colors ${
                    isActive(item.href)
                      ? "bg-gray-100 text-gray-900 font-medium"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </nav>
  );
}

