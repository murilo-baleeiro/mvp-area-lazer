"use client";

import * as Icons from "lucide-react";
import { useActionState } from "react";
import {
  PERMISSION_CATEGORIES,
  PERMISSION_LABELS,
  type Permission,
} from "@/lib/auth/permissions";

const AVAILABLE_ICONS = [
  "Shield", "Users", "User", "Key", "Lock", "Briefcase", "Settings",
  "Activity", "Calendar", "Star", "Heart", "MessageSquare", "Phone",
  "Mail", "Bell", "FileText", "Folder", "MapPin", "Home", "Camera",
  "Database", "Globe", "Cloud", "Cpu", "CreditCard", "ShoppingCart",
  "Tag", "Bookmark", "Award", "Gift", "Coffee", "Music", "Video",
  "Image", "Monitor", "Smartphone", "Wifi", "Zap", "Umbrella", "Truck",
  "Tool", "Sun", "Moon", "Smile", "ThumbsUp", "TrendingUp", "Search",
  "Menu", "List", "Grid", "CheckSquare", "CheckCircle"
];

type Props = {
  action: (prev: any, formData: FormData) => Promise<any>;
  submitLabel: string;
  defaultValues?: {
    name?: string;
    description?: string;
    icon?: string;
    permissions?: string[];
  };
};

export default function GroupForm({ action, submitLabel, defaultValues = {} }: Props) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form action={formAction} className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-y-auto pr-2 pb-4">
        <div className="grid md:grid-cols-3 gap-8">
      
      {/* Esquerda: Informações */}
      <div className="col-span-1 flex flex-col gap-6">
        {state?.error && (
          <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-600">
            {state.error}
          </p>
        )}

        {/* Nome */}
        <div className="flex flex-col gap-1 shrink-0">
          <label htmlFor="name" className="text-sm font-medium text-gray-700">
            Nome do grupo
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            defaultValue={defaultValues.name}
            placeholder="Ex: Atendimento, Reservas..."
            className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
          />
          {state?.fieldErrors?.name && (
            <p className="text-xs text-red-600">{state.fieldErrors.name}</p>
          )}
        </div>

        {/* Ícone */}
        <div className="flex flex-col gap-1 shrink-0">
          <label className="text-sm font-medium text-gray-700">
            Ícone do grupo
          </label>
          <div className="grid grid-cols-6 sm:grid-cols-8 gap-2 pt-1">
            {AVAILABLE_ICONS.map((iconName) => {
              const Icon = (Icons as any)[iconName] || Icons.Shield;
              return (
                <label
                  key={iconName}
                  title={iconName}
                  className="group cursor-pointer flex items-center justify-center p-2 rounded-md border border-gray-100 bg-white shadow-sm hover:border-gray-300 hover:bg-gray-50 has-checked:border-gray-900 has-checked:bg-gray-900 transition-colors"
                >
                  <input
                    type="radio"
                    name="icon"
                    value={iconName}
                    defaultChecked={
                      defaultValues.icon === iconName ||
                      (!defaultValues.icon && iconName === "Shield")
                    }
                    className="sr-only"
                  />
                  <Icon className="w-5 h-5 text-gray-500 group-has-checked:text-white transition-colors" />
                </label>
              );
            })}
          </div>
        </div>

        {/* Descrição */}
        <div className="flex flex-col gap-1 shrink-0">
          <label
            htmlFor="description"
            className="text-sm font-medium text-gray-700"
          >
            Descrição{" "}
            <span className="text-gray-400 font-normal">(opcional)</span>
          </label>
          <textarea
            id="description"
            name="description"
            rows={2}
            defaultValue={defaultValues.description ?? ""}
            className="rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500 resize-none"
          />
        </div>
      </div>

      {/* Direita: Permissões */}
      <div className="md:col-span-2 flex flex-col gap-3">
        <p className="text-sm font-medium text-gray-700 shrink-0">Permissões</p>
        <div className="flex-1 space-y-6 rounded-lg border border-gray-200 bg-gray-50/50 p-5">
          {Object.entries(PERMISSION_CATEGORIES).map(([category, perms]) => (
            <div key={category}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                {category}
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {perms.map((perm) => (
                  <label
                    key={perm}
                    className="flex items-center gap-3 cursor-pointer rounded-md border border-gray-100 bg-white px-3 py-3 shadow-sm hover:border-gray-300 transition-colors"
                  >
                    <input
                      type="checkbox"
                      name="permissions"
                      value={perm}
                      defaultChecked={defaultValues.permissions?.includes(perm)}
                      className="rounded border-gray-300 text-gray-900"
                    />
                    <span className="text-sm font-medium text-gray-700">
                      {PERMISSION_LABELS[perm as Permission]}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      
        </div>
      </div>

      <div className="flex gap-3 pt-4 shrink-0 border-t border-gray-100">
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-60 transition-colors"
        >
          {pending ? "Salvando..." : submitLabel}
        </button>
        <a
          href="/dashboard/admin/groups"
          className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          Cancelar
        </a>
      </div>
    </form>
  );
}

