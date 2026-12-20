/* What kind of visitor this is. Automated browsers (the tests) and people who ask for less
   motion get still pictures instead of flights and warps. */

export const IS_BOT =
  typeof navigator !== "undefined" &&
  (navigator.webdriver || /HeadlessChrome/.test(navigator.userAgent));

export const PREFERS_STILL =
  IS_BOT ||
  (typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);

/** The next animation frame, as a promise. */
export const nextFrame = (): Promise<number> =>
  new Promise((resolve) => requestAnimationFrame(resolve));
