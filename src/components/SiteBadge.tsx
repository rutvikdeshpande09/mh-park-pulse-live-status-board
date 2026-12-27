import { MapPinCheck, Smartphone } from "lucide-react";

export function SiteBadge({ onSite }: { onSite: boolean }) {
  const Icon = onSite ? MapPinCheck : Smartphone;
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap ${
        onSite ? "font-bold text-slate-950" : "text-slate-600"
      }`}
    >
      <Icon aria-hidden className="size-4" />
      {onSite ? "Verified on-site" : "Remote report"}
    </span>
  );
}
