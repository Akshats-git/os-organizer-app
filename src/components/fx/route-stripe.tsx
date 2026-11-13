import { lineVar } from "@/lib/lines";

/** The signature detail: eight line colors drawn as one route ribbon that wipes in on load. */
export function RouteStripe({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`route-stripe flex h-1 overflow-hidden rounded-full ${className}`}>
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i} className="flex-1" style={{ background: lineVar(i) }} />
      ))}
    </div>
  );
}
