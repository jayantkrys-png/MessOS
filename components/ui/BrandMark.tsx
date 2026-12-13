export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center gap-1 ${className}`}
    >
      <span className="h-2.5 w-2.5 rounded-full bg-forest" />
      <span className="h-2.5 w-2.5 rounded-full border border-forest/50 bg-forest/20" />
    </span>
  );
}
