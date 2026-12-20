// Critically damped spring: settles without overshoot. Nothing here is thrown or
// flicked by the user, so nothing should bounce.
export const settle = { type: 'spring', bounce: 0, duration: 0.7 } as const;
export const snappy = { type: 'spring', bounce: 0, duration: 0.35 } as const;
