export function JoseMark({ small = false }: { small?: boolean }) {
  return (
    <span
      aria-label="Sérgio AI"
      className={small ? 'jose-mark small shrink-0' : 'jose-mark shrink-0'}
    >
      <svg
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M6.5 7.5C6.5 5.84315 7.84315 4.5 9.5 4.5H18.5C20.1569 4.5 21.5 5.84315 21.5 7.5V16.5C21.5 18.1569 20.1569 19.5 18.5 19.5H12.2L8.2 22.8C7.54 23.35 6.5 22.88 6.5 22.02V7.5Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M14 8.2L15.15 10.85L17.8 12L15.15 13.15L14 15.8L12.85 13.15L10.2 12L12.85 10.85L14 8.2Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}