import { notFound } from "next/navigation";

// Any other path under /demo gets the demo's own not-found page, inside the app frame.
export default function MissingDemoPage() {
  notFound();
}
