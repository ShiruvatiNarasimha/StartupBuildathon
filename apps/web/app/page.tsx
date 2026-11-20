import { JsonLd } from "@/components/json-ld";
import { LandingPage } from "@/components/landing-page";

export default function Home() {
  return (
    <>
      <JsonLd />
      <LandingPage initialView="human" />
    </>
  );
}
