import type { ComponentProps } from "react";
import { isPlaceholder } from "@/content/placeholders";

type SmartLinkProps = ComponentProps<"a"> & { href: string };

/**
 * A link whose destination may still be a placeholder. Unresolved destinations render
 * as plain text with the placeholder visible, so nothing links to a dead URL.
 */
export function SmartLink({ href, children, className, ...props }: SmartLinkProps) {
  if (isPlaceholder(href)) {
    const marker = href.match(/\[[A-Z_]+\]/)?.[0];
    return (
      <span className={className}>
        {children} <span className="font-mono text-[0.85em] opacity-80">{marker}</span>
      </span>
    );
  }
  return (
    <a href={href} className={className} {...props}>
      {children}
    </a>
  );
}
