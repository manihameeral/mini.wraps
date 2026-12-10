import type Lenis from "lenis";

// holds the smooth-scroll instance so other files can reset the scroll position
export const smooth: { lenis: Lenis | null } = { lenis: null };