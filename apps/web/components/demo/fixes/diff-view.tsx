import { cn } from "@ledgerline/ui/lib/cn";
import type { DiffFile } from "@/content/demo/fixes";

/** A unified diff. Removed lines carry red ink; added lines stay neutral, as on the landing page. */
export function DiffView({ files }: { files: readonly DiffFile[] }) {
  return (
    <div className="flex flex-col gap-4">
      {files.map((file) => (
        <section key={file.path} className="overflow-hidden rounded-card border border-hairline">
          <header className="flex h-10 items-center justify-between gap-4 border-b border-hairline bg-sunken/50 px-4 font-mono text-[12px]">
            <span className="truncate text-fg">{file.path}</span>
            <span className="shrink-0 text-fg-muted">
              +{file.additions} −{file.deletions}
            </span>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse font-mono text-[12px] leading-5">
              <tbody>
                {file.lines.map((line, i) => (
                  <tr key={i} className={cn(line.kind === "remove" && "bg-mark/6", line.kind === "add" && "bg-fg/4")}>
                    <td className="w-10 px-2 text-right align-top text-fg-muted tabular-nums select-none">{line.old ?? ""}</td>
                    <td className="w-10 px-2 text-right align-top text-fg-muted tabular-nums select-none">{line.new ?? ""}</td>
                    <td
                      aria-hidden
                      className={cn("w-5 text-center align-top select-none", line.kind === "remove" ? "text-accent" : line.kind === "add" ? "text-fg" : "text-transparent")}
                    >
                      {line.kind === "remove" ? "−" : line.kind === "add" ? "+" : " "}
                    </td>
                    <td className={cn("py-px pr-4 whitespace-pre-wrap wrap-anywhere", line.kind === "context" ? "text-fg-secondary" : "text-fg")}>
                      <span className="sr-only">{line.kind === "remove" ? "Removed: " : line.kind === "add" ? "Added: " : ""}</span>
                      {line.text || " "}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
