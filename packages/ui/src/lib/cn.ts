import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge our custom scales so conflicting classes resolve correctly.
const twMerge = extendTailwindMerge<"type">({
  extend: {
    theme: {
      radius: ["control", "card", "panel"],
      shadow: ["soft"],
    },
    classGroups: {
      type: [{ type: ["display", "h2", "h3", "number", "body-l", "body", "eyebrow", "data"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
