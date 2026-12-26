/** 親の上を斜めに走る光。親に relative と overflow-hidden が必要 */
export const Sheen = () => (
  <span
    aria-hidden
    className="pointer-events-none absolute inset-y-0 left-0 w-1/4 animate-sheen bg-linear-to-r from-transparent via-white/50 to-transparent motion-reduce:hidden"
  />
);
