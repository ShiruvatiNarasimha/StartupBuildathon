// Number formatting for the demo. Negative deltas use the true minus sign, like the landing page.

const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** 1860 → "1,860" */
export const int = (n: number) => integer.format(Math.round(n));

/** 0.4296 → "43%" */
export const pct = (ratio: number, digits = 0) => `${(ratio * 100).toFixed(digits)}%`;

/** 38400 → "$38.4k", 3080 → "$3.1k", 90 → "$90" */
export const money = (dollars: number) => (Math.abs(dollars) >= 1000 ? `$${(dollars / 1000).toFixed(1)}k` : `$${integer.format(dollars)}`);

/** 3080 → "$3,080" */
export const moneyExact = (dollars: number) => `$${integer.format(dollars)}`;

/** +9 → "+9", −6 → "−6", 0 → "±0" */
export const signed = (n: number, suffix = "") => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n)}${suffix}`;

/** 0.94 → "0.94" */
export const conf = (n: number) => n.toFixed(2);

/** 38.6 → "38.6k" tokens */
export const tokensK = (k: number) => `${k.toFixed(1)}k`;
