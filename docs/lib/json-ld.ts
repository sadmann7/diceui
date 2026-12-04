import type { InferPageType } from "fumadocs-core/source";

import type { source } from "@/lib/source";

import { getInstallCommand } from "@/lib/install-command";
import { GITHUB_URL, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

export function getHomeJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: SITE_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/icon-512.png`,
        description: SITE_DESCRIPTION,
        sameAs: [GITHUB_URL],
        founder: {
          "@type": "Person",
          name: "sadmann7",
          url: "https://www.sadmn.com",
        },
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        inLanguage: "en",
        publisher: { "@id": ORGANIZATION_ID },
      },
    ],
  };
}

const publisher = {
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: SITE_NAME,
  url: SITE_URL,
};

export async function getDocJsonLd(page: InferPageType<typeof source>) {
  const url = `${SITE_URL}${page.url}`;
  const isSourceCode =
    page.slugs.length === 3 &&
    (page.slugs[0] === "components" || page.slugs[0] === "utilities") &&
    getInstallCommand(await page.data.getText("processed")) !== null;

  if (isSourceCode) {
    return {
      "@context": "https://schema.org",
      "@type": "SoftwareSourceCode",
      name: page.data.title,
      description: page.data.description,
      url,
      codeRepository: GITHUB_URL,
      programmingLanguage: "TypeScript",
      runtimePlatform: "React",
      license: "https://opensource.org/licenses/MIT",
      publisher,
    };
  }

  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: page.data.title,
    description: page.data.description,
    url,
    publisher,
  };
}
