// Feature flags. Flip a flag only when the thing behind it is real.
export const flags = {
  /** Shows "Sign in" in the nav. Off until sign-in exists. */
  signIn: false,
} as const;
