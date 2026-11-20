import Link from "next/link";
import { DemoPage } from "@/components/demo/ui/page";
import { Empty } from "@/components/demo/ui/primitives";
import { demoCopy } from "@/content/demo/copy";

export default function DemoNotFound() {
  const { notFound } = demoCopy;
  return (
    <DemoPage crumbs={[{ label: notFound.crumb }]}>
      <Empty title={notFound.title}>
        <p>{notFound.body}</p>
        <Link href="/demo" className="mt-3 inline-flex font-medium text-fg underline decoration-fg/30 underline-offset-4">
          {notFound.back}
        </Link>
      </Empty>
    </DemoPage>
  );
}
