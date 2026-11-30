import { Suspense } from "react";
import { requireAdminPage } from "@/features/admin/services/adminAuthService";
import { updateBusinessSettingsAction } from "@/features/settings/actions/businessSettingsActions";
import { BusinessSettingsForm } from "@/features/settings/components/BusinessSettingsForm";
import { getBusinessSettings } from "@/features/settings/services/businessSettingsService";

async function SettingsContent() {
  await requireAdminPage();
  const settings = await getBusinessSettings();

  return (
    <>
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-secondary">Negocio</p>
        <h1 className="mt-1 text-3xl font-bold text-brand-primary">Configuración general</h1>
        <p className="mt-2 text-brand-secondary">Administra los valores comerciales aplicables a nuevas reservas.</p>
      </div>
      <BusinessSettingsForm action={updateBusinessSettingsAction} settings={settings} />
    </>
  );
}

export default function SettingsPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="h-[48rem] animate-pulse rounded-3xl bg-white" />}><SettingsContent /></Suspense>
    </main>
  );
}
