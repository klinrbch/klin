// The KLIN mark: an arched kiln chamber with a firing line inside.
export function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M4 29V15a12 12 0 0 1 24 0v14z" fill="#18222b" />
      <path d="M9 24c3-4 5 1 7-3s4-6 7-3" fill="none" stroke="#e8a33d" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
