type P = { className?: string };
const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "square" as const };
export const Arrow = ({ className }: P) => (<svg viewBox="0 0 24 24" className={className} {...s} aria-hidden><path d="M4 12h15M13 6l6 6-6 6" /></svg>);
export const Plus = ({ className }: P) => (<svg viewBox="0 0 24 24" className={className} {...s} aria-hidden><path d="M12 5v14M5 12h14" /></svg>);
export const BagIcon = ({ className }: P) => (<svg viewBox="0 0 24 24" className={className} {...s} aria-hidden><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>);
