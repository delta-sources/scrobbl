interface ScrobblLogoProps {
  size?: number;
  className?: string;
}

export function ScrobblLogo({ size = 42, className = "" }: ScrobblLogoProps) {
  return (
    <div
      className={`inline-flex items-center justify-center rounded-xl text-white shadow-sm ${className || "bg-[#2A7A5D]"}`}
      style={{ width: size, height: size }}
      aria-label="Scrobbl logo"
    >
      <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        <path d="M13.5 2.5L10 12h3l-2.5 9.5L17 11h-3l-.5-8.5Z" fill="currentColor" stroke="currentColor" strokeWidth="0.5" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
