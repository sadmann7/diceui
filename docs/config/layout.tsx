import type { DocsLayoutProps } from "fumadocs-ui/layouts/docs";
import type { BaseLayoutProps, LinkItemType } from "fumadocs-ui/layouts/shared";

import { Icons } from "@/components/icons";
import { GITHUB_URL, SITE_NAME } from "@/lib/site";
import { source } from "@/lib/source";

const githubLink: LinkItemType = {
  type: "icon",
  url: GITHUB_URL,
  label: "GitHub",
  text: "GitHub",
  icon: <Icons.gitHub className="size-4" />,
  external: true,
};

export const baseOptions: BaseLayoutProps = {
  nav: {
    title: (
      <>
        <Icons.logo className="size-4" />
        <span className="font-medium in-[.uwu]:hidden in-[header]:text-[15px]">
          {SITE_NAME}
        </span>
      </>
    ),
  },
  links: [
    {
      text: "Docs",
      url: "/docs",
    },
    githubLink,
  ],
};

export const docsOptions: DocsLayoutProps = {
  ...baseOptions,
  tree: source.pageTree,
  sidebar: { defaultOpenLevel: 1 },
  links: [githubLink],
};
