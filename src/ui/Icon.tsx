export default function Icon({ reset = false }: { reset?: boolean }) {
  return (
    <svg
      className="icon"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      {reset ? (
        <>
          <path d="M4 10a8 8 0 1 1 1.5 8M4 4v6h6" />
        </>
      ) : (
        <>
          <path d="M5 19L19 5M5 5h14v14" />
        </>
      )}
    </svg>
  );
}
