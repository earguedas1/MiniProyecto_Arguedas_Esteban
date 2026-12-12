export default function IconoClima({ codigo }) {
  if (codigo === 0 || codigo === 1) return <svg className="weather-icon" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
    <circle cx="16" cy="16" r="6" /><path d="M16 2v4m0 20v4M2 16h4m20 0h4M6 6l3 3m14 14 3 3M6 26l3-3M23 9l3-3" />
  </svg>;
  return <svg className="weather-icon" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M8 22h16a5 5 0 0 0 0-10 8 8 0 0 0-15-2 6 6 0 0 0-1 12Z" />
    {codigo >= 51 && <path d="m11 26-1 3m7-3-1 3m7-3-1 3" />}
  </svg>;
}
