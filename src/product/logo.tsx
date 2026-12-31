import { name } from "./logo-name";
/** A chair standing in an open cargo door. */
export const Symbol = () => <><path fillRule="evenodd" d="M10 4h28a8 8 0 0 1 8 8v31h-5V12a3 3 0 0 0-3-3H10a3 3 0 0 0-3 3v31H2V12a8 8 0 0 1 8-8z" /><path d="M13 14h5v11h13a3 3 0 0 1 2.8 2l3.5 11h4v5h-7.7l-4-13H16a3 3 0 0 1-3-3z" /><path fillRule="evenodd" d="M20 27a8 8 0 1 1 0 16a8 8 0 1 1 0-16zm0 4.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z" /></>;
/** The name is drawn, not typed, so it looks the same before the font loads. */
export const Logo = () => <svg viewBox={`0 0 ${name.width} 48`} role="img" aria-label="Chairhold" fill="currentColor"><Symbol /><path d={name.path} /></svg>;
