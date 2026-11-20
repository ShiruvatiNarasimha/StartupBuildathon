const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

/** 1860 → "1,860" */
export function formatInt(value: number) {
  return integer.format(value);
}

/** 47.3 → "47.3%", 70 → "70%" */
export function formatPct(value: number) {
  return `${oneDecimal.format(value)}%`;
}

/** Status pills: 4xx and 5xx get the signal tone. */
export function isErrorStatus(status: string) {
  return /^[45]\d\d/.test(status);
}
