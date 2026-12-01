type P = { className?: string };
const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "square" as const };
export const Arrow = ({ className }: P) => (<svg viewBox="0 0 24 24" className={className} {...s} aria-hidden><path d="M4 12h15M13 6l6 6-6 6" /></svg>);
export const Plus = ({ className }: P) => (<svg viewBox="0 0 24 24" className={className} {...s} aria-hidden><path d="M12 5v14M5 12h14" /></svg>);
export const BagIcon = ({ className }: P) => (<svg viewBox="0 0 24 24" className={className} {...s} aria-hidden><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>);
export const Expand = ({ className }: P) => (<svg viewBox="0 0 24 24" className={className} {...s} aria-hidden><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" /></svg>);
export const Close = ({ className }: P) => (<svg viewBox="0 0 24 24" className={className} {...s} aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>);
export const Rotate = ({ className }: P) => (<svg viewBox="0 0 24 24" className={className} {...s} aria-hidden><path d="M20 12a8 8 0 1 1-2.34-5.66" /><path d="M20 4v5h-5" /></svg>);
export const Check = ({ className }: P) => (<svg viewBox="0 0 24 24" className={className} {...s} aria-hidden><path d="M4 12l6 6L20 6" /></svg>);
