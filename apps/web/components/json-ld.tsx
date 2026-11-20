import { landing } from "@/content/landing";
import { absolute } from "@/lib/site";

const { meta, common, footer } = landing;

/** Organization and SoftwareApplication. No ratings or reviews: we have none to show. */
export function JsonLd() {
  const organization = {
    "@type": "Organization",
    "@id": absolute("/#organization"),
    name: common.brand,
    url: absolute("/"),
    description: footer.tagline,
  };
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      organization,
      {
        "@type": "SoftwareApplication",
        name: common.brand,
        url: absolute("/"),
        description: meta.description,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        publisher: { "@id": organization["@id"] },
        offers: {
          "@type": "Offer",
          name: landing.pricing.tiers[0]?.includes[0],
          price: "0",
          priceCurrency: "USD",
        },
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      // Escape "<" so content can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
