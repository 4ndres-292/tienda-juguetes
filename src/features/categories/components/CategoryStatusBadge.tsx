export function CategoryStatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${isActive ? "bg-emerald-100 text-emerald-800" : "bg-stone-200 text-stone-700"}`}>
      {isActive ? "Activa" : "Inactiva"}
    </span>
  );
}
