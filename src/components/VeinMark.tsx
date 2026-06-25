interface VeinMarkProps {
  className?: string;
  animated?: boolean;
}

export function VeinMark({ className = "", animated = false }: VeinMarkProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="42" height="42" rx="3" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
      <path
        d="M6 34C11 30 13 24 11 19C9.5 15 12 11 17 11.5C21 12 21.5 17 19 20C16.5 23 18 27 22 27.5C26.5 28 28.5 23 27 19C25.7 15.5 28.5 12 33 13C37 14 37.5 19 41 22"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
        pathLength={1000}
        style={
          animated
            ? { strokeDasharray: 1000, strokeDashoffset: 1000, animation: "veinDraw 1.4s ease-out forwards" }
            : undefined
        }
      />
    </svg>
  );
}
