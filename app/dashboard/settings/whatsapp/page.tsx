import WaConnection from "./_components/wa-connection";

export default async function WhatsAppSettingsPage() {
  const { requireAdmin } = await import("@/lib/auth/guards");
  await requireAdmin();

  return (
    <div className="h-full flex items-center justify-center overflow-y-auto p-8">
      <div className="w-full max-w-xl">
        <div className="rounded-lg border border-gray-200 bg-white p-8 shadow-sm">
          <WaConnection />
        </div>
      </div>
    </div>
  );
}
