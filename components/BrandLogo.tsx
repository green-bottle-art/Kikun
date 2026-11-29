interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <span
      aria-label="Kikun AMIKOM Smart Scheduling"
      className={`inline-flex items-center whitespace-nowrap ${
        compact ? 'gap-2' : 'gap-3'
      }`}
    >
      <span className={`font-headline font-extrabold tracking-tight text-slate-900 ${
        compact ? 'text-[22px]' : 'text-[30px]'
      }`}>
        Kikun
      </span>
      <span className={`rounded bg-amikom-purple font-label font-bold tracking-wide text-white ${
        compact ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-[13px]'
      }`}>
        AMIKOM
      </span>
      <span
        aria-hidden="true"
        className={`w-px bg-slate-200 ${compact ? 'h-5' : 'h-7'}`}
      />
      <span className={`font-label font-medium text-slate-600 ${
        compact ? 'text-[12px]' : 'text-[15px]'
      }`}>
        Smart Scheduling
      </span>
    </span>
  );
}
