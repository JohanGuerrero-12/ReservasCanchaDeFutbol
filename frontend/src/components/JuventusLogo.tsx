export function JuventusLogo({
  variant = 'dark',
  className = 'w-9 h-9',
}: {
  variant?: 'dark' | 'light';
  className?: string;
}) {
  const stroke = variant === 'light' ? '#FFFFFF' : '#000000';
  const bg = variant === 'light' ? '#000000' : '#FFFFFF';
  const accent = variant === 'light' ? '#FFFFFF' : '#000000';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logo Canchas Sinteticas Olé Niza | Futbol"
      role="img"
    >
      <rect x="2" y="2" width="60" height="60" rx="14" fill={bg} stroke={stroke} strokeWidth="3" />
      <path
        d="M22 14H44V22H36V37C36 44.5 31.2 49 23.5 49C18.8 49 15.6 47.4 13.5 45.2L17.8 39.3C19.3 40.8 20.9 41.6 22.9 41.6C26 41.6 27.6 39.8 27.6 36.2V22H22V14Z"
        fill={accent}
      />
      <path
        d="M42 26H48V38.5C48 45.5 43.2 50 35.5 50H32.5V43.5H35.2C39.6 43.5 42 41.2 42 37V26Z"
        fill={accent}
        opacity="0.88"
      />
    </svg>
  );
}
