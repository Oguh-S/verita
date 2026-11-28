export default function BrandMark() {
  return (
    <svg className="brandMark" viewBox="0 0 48 32" aria-hidden="true">
      <defs>
        <linearGradient id="verita-blue" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#1655d9" />
          <stop offset="1" stopColor="#258ee7" />
        </linearGradient>
        <linearGradient id="verita-green" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#15ad7e" />
          <stop offset="1" stopColor="#31c59a" />
        </linearGradient>
      </defs>
      <path d="M22 8 17 4C14 2 10 2 7 5 2 10 2 22 8 27c4 3 11 3 15-1l5-5" fill="none" stroke="url(#verita-blue)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m26 24 5 4c4 3 10 2 13-2 4-5 4-14 0-19-4-5-11-5-15-1L18 18" fill="none" stroke="url(#verita-green)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="13" cy="16" r="2.4" fill="#258ee7" />
      <circle cx="35" cy="16" r="2.4" fill="#31c59a" />
    </svg>
  );
}
