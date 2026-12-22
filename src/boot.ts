/** The loader drawn by index.html: move it along the line, or let the page through. */
declare global {
  interface Window {
    boot?: { step(i: number, msg: string): void; done(): void };
  }
}

export const boot = {
  step: (i: number, msg: string) => window.boot?.step(i, msg),
  done: () => window.boot?.done(),
};
