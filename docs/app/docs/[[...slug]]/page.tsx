import type { Metadata } from "next";

import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from "fumadocs-ui/page";
import { notFound } from "next/navigation";

import { BaseSwitcher } from "@/components/base-switcher";
import { DocActions } from "@/components/doc-actions";
import { DynamicLink } from "@/components/dynamic-link";
import { JsonLd } from "@/components/json-ld";
import { getMdxComponents } from "@/components/mdx-components";
import { getAvailableBases } from "@/lib/base";
import { getChangelogToc } from "@/lib/changelog";
import { getDocJsonLd } from "@/lib/json-ld";
import { getPageImage, source } from "@/lib/source";

export default async function DocPage(props: PageProps<"/docs/[[...slug]]">) {
  const params = await props.params;
  const page = source.getPage(params.slug);

  if (!page) notFound();

  const { body: MDX, toc: pageToc } = await page.data.load();
  const docLink = page.data.links?.doc;
  const apiLink = page.data.links?.api;
  const base = page.data.base;

  const availableBases = getAvailableBases({ url: page.url, base });

  const toc = page.url === "/docs/changelog" ? getChangelogToc() : pageToc;

  return (
    <DocsPage
      toc={toc}
      tableOfContent={{ style: "clerk" }}
      full={page.data.full}
      breadcrumb={{ enabled: false }}
    >
      <JsonLd data={await getDocJsonLd(page)} />
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <DocsTitle className="flex-1">{page.data.title}</DocsTitle>
          <div className="flex items-center gap-2">
            {docLink ? <DynamicLink href={docLink}>Docs</DynamicLink> : null}
            {apiLink ? <DynamicLink href={apiLink}>API</DynamicLink> : null}
            <DocActions url={`${page.url}.md`} />
          </div>
        </div>
        <DocsDescription className="mb-2.5 sm:text-balance md:max-w-[80%]">
          {page.data.description}
        </DocsDescription>
      </div>
      {availableBases.length > 1 && base ? (
        <BaseSwitcher
          base={base}
          availableBases={availableBases}
          pathname={page.url}
        />
      ) : null}
      <DocsBody className="pt-1.5">
        <MDX components={getMdxComponents(base)} />
      </DocsBody>
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(
  props: PageProps<"/docs/[[...slug]]">,
): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const image = getPageImage(page).url;

  return {
    title: page.data.title,
    description: page.data.description,
    openGraph: {
      images: image,
    },
  };
}
