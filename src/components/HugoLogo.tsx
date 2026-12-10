interface HugoLogoProps {
  size?: number;
  className?: string;
}

export function HugoLogo({ size = 36, className = '' }: HugoLogoProps) {
  return (
    <img
      src="./hugo-logo.jpg"
      alt="Hugo Music logo"
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      style={{ width: size, height: size }}
      className={`rounded-[24%] object-cover bg-white shrink-0 shadow-sm select-none ${className}`}
    />
  );
}
