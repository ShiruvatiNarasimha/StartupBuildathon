const SECRET_PATTERNS: readonly [RegExp, string][] = [
  // Bearer tokens & JWTs
  [/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, "Bearer [REDACTED]"],
  [/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, "[REDACTED_JWT]"],
  // Common API keys (OpenAI, Google, Postbox, Stripe, etc.)
  [/\b(sk|pk|pb|rk|AIza)[A-Za-z0-9_-]{12,}\b/g, "[REDACTED_KEY]"],
  // Email addresses
  [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "[REDACTED_EMAIL]"],
];

const SENSITIVE_KEY_PATTERN = /^(authorization|cookie|set-cookie|x-api-key|api_?key|password|secret|token|email|phone|ssn)$/i;

/**
 * Redacts PII and credentials at ingest before events touch Postgres or BigQuery.
 */
export function redactText(value: string): string {
  let out = value;
  for (const [pattern, replacement] of SECRET_PATTERNS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

export function redactMetadata(input: Record<string, unknown> | undefined): Record<string, unknown> {
  if (!input) return {};
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      result[key] = "[REDACTED]";
    } else if (typeof value === "string") {
      result[key] = redactText(value);
    } else if (Array.isArray(value)) {
      result[key] = value.map((item) => (typeof item === "string" ? redactText(item) : item));
    } else if (value && typeof value === "object") {
      result[key] = redactMetadata(value as Record<string, unknown>);
    } else {
      result[key] = value;
    }
  }
  return result;
}
