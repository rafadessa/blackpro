export function JoseMark({ small = false }: { small?: boolean }) {
  return (
    <img
      src="/jose-logo.png"
      alt="José AI"
      className={
        small
          ? 'w-7 h-7 rounded-lg object-cover shrink-0'
          : 'w-9 h-9 rounded-xl object-cover shrink-0'
      }
    />
  );
}
