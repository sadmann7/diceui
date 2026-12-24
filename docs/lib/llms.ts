import type { InferPageType } from "fumadocs-core/source";

import { getInstallCommand } from "@/lib/install-command";
import { GITHUB_URL, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import { source } from "@/lib/source";

type Page = InferPageType<typeof source>;

const replacements: Record<string, string> = {
  kbd: "shadcn/ui's Kbd",
  "direction-provider": "shadcn/ui's Direction",
};

const useWhen: Record<string, string> = {
  "action-bar":
    "a list or table lets people select items and they need bulk actions on the selection.",
  "angle-slider":
    "a value is an angle or a position on a circle, such as rotation or hue.",
  "avatar-group": "several people or entities share one compact spot.",
  "badge-overflow":
    "a set number of lines of badges or tags must show a +N count for the rest.",
  banner:
    "an app-wide notice, such as an announcement or a maintenance warning, sits above or below the page.",
  "checkbox-group":
    "a form field accepts several options from a short visible list.",
  "circular-progress":
    "progress should show as a ring, such as an upload or a quota.",
  "color-picker":
    "people choose any color, with an area, hue slider and typed values.",
  "color-swatch": "a color value needs to be displayed, not edited.",
  combobox:
    "people type to filter a list of options and pick one or more, with an input as the trigger.",
  "command-stack":
    "a command palette or menu needs nested pages, such as Settings > Theme > Dark.",
  "compare-slider":
    "two images or elements are compared by dragging a divider between them.",
  cropper: "people crop, zoom or rotate an image or video before using it.",
  "data-grid":
    "people edit tabular data cell by cell like a spreadsheet, with keyboard navigation and many rows.",
  "data-table":
    "tabular data needs sorting, filtering and pagination, on the server or the client and optionally kept in the URL, without editing cells.",
  editable: "a piece of text is edited in place instead of in a form.",
  editor:
    "people write formatted text, such as comments, notes or posts, with a toolbar, a slash menu and HTML, Markdown or JSON output.",
  faceted:
    "people pick one or more values from a searchable popover, shown as badges, such as a table toolbar filter.",
  "file-upload":
    "people drop or pick files and see previews, progress and errors.",
  fps: "frame rate needs to be monitored while developing animations.",
  gauge:
    "a single value is shown against a range, such as a score or a usage metric on a dashboard.",
  kanban: "items move between columns by drag and drop, as on a task board.",
  "key-value":
    "people enter a variable list of key and value pairs, such as environment variables or headers.",
  listbox:
    "an always-visible list or grid of options needs keyboard selection, without a popup.",
  marquee: "content such as logos or testimonials scrolls continuously.",
  "mask-input":
    "an input must follow a fixed format, such as a date, card number or phone number.",
  masonry:
    "items of different heights are laid out in columns, like a gallery.",
  "media-player":
    "video or audio needs custom controls, including HLS, YouTube and Vimeo sources.",
  mention:
    "typing a trigger character such as @ in a text field should suggest people or items.",
  "phone-input":
    "a form collects an international phone number with a country selector.",
  presentation: "PowerPoint (.pptx) files are viewed or edited in the browser.",
  "qr-code": "a URL or text is shared as a scannable QR code.",
  "query-builder":
    "people build nested filter rules with AND and OR groups, or the app needs parameterized SQL from them.",
  rating: "people give or see a star rating, including half stars.",
  "relative-time-card":
    "a timestamp is shown as relative time, with exact times across time zones on hover.",
  "responsive-dialog":
    "a dialog should become a bottom drawer on small screens.",
  "scroll-spy":
    "a table of contents or nav highlights the section currently in view.",
  scroller:
    "a scroll area needs fade shadows at its edges or buttons to scroll.",
  "segmented-input":
    "several related values read as one field, such as first and last name or RGB channels.",
  "selection-toolbar":
    "selecting text should show a floating toolbar with formatting or actions.",
  "shortcuts-dialog":
    "an app has keyboard shortcuts that people look up, search or change.",
  sortable: "items in a list or grid are reordered by drag and drop.",
  "speed-dial": "a floating action button expands into a few related actions.",
  stack: "cards or notifications stack and expand on hover.",
  stat: "a dashboard shows key numbers with labels, trends and descriptions.",
  status: "a small indicator shows a state such as online, offline or away.",
  stepper:
    "a task is split into ordered steps, such as checkout or onboarding.",
  swap: "one element toggles between two states, such as a light and dark mode icon.",
  "tags-input":
    "people type free-form values that become removable tags in one field.",
  "tail-view":
    "build output or a server log streams in and people read or filter it.",
  "time-picker":
    "a form needs a time of day, in 12-hour or 24-hour format based on locale.",
  timeline: "events are shown in chronological order.",
  tour: "new users are walked through an interface step by step.",
  "client-only":
    "a component relies on browser APIs and must render only after hydration.",
  composition:
    "you need to replace a part's element or merge your own props and refs into it.",
  hitbox:
    "a small control needs a larger clickable area without changing its look.",
  pending:
    "a button, form or link is waiting on an action and must stay focusable but inert.",
  portal: "content renders outside its parent in the DOM, such as an overlay.",
  presence: "an element animates out before it unmounts.",
  "skip-nav":
    "keyboard and screen reader users need to skip repeated navigation.",
  "visually-hidden-input":
    "a custom control still submits a value with a native form.",
  "visually-hidden":
    "text is for screen readers only, such as a label for an icon button.",
};

function getSlug(page: Page) {
  return page.slugs[page.slugs.length - 1];
}

function getMarkdownUrl(page: Page) {
  return `${SITE_URL}${page.url}.md`;
}

async function getItem(page: Page) {
  const slug = getSlug(page);
  const markdown = await page.data.getText("processed");
  let line = `- [${page.data.title}](${getMarkdownUrl(page)}): ${page.data.description ?? ""}`;

  if (page.data.deprecated) {
    const replacement = slug ? replacements[slug] : undefined;
    return replacement
      ? `${line} Deprecated: use ${replacement} instead.`
      : `${line} Deprecated.`;
  }

  const guidance = slug ? useWhen[slug] : undefined;
  const install = getInstallCommand(markdown);
  if (guidance) line += ` Use when ${guidance}`;
  if (install) line += ` Install: \`${install}\``;

  return line;
}

function getPagesIn(section: string, base: string) {
  return source
    .getPages()
    .filter(
      (page) =>
        page.slugs[0] === section &&
        page.slugs[1] === base &&
        page.slugs.length === 3,
    )
    .sort((a, b) => a.data.title.localeCompare(b.data.title));
}

export async function getLLMsIndex() {
  const components = await Promise.all(
    getPagesIn("components", "base").map(getItem),
  );
  const utilities = await Promise.all(
    getPagesIn("utilities", "base").map(getItem),
  );
  const guides = ["introduction", "components", "utilities", "changelog"]
    .map((slug) => source.getPage([slug]))
    .filter((page) => page !== undefined)
    .map(
      (page) =>
        `- [${page.data.title}](${getMarkdownUrl(page)}): ${page.data.description ?? ""}`,
    );

  return `# ${SITE_NAME}

> ${SITE_DESCRIPTION}

${SITE_NAME} is a shadcn/ui registry of React components that shadcn/ui doesn't ship, such as comboboxes, data grids, kanban boards and file uploads. Components are copied into your project as source, not imported from a package.

## When to use ${SITE_NAME}

- Use ${SITE_NAME} in a React project that already uses shadcn/ui and Tailwind CSS and needs one of the components below.
- Prefer shadcn/ui's own component when shadcn/ui has one, such as Kbd.
- Every component exists for Base UI (the default, under \`/docs/components/base\`) and Radix UI (under \`/docs/components/radix\`) with the same names and props. Pick the one matching the project's primitives.

## Install with the shadcn CLI

Add a component by name with the shadcn CLI, from a project that has a \`components.json\`:

\`\`\`bash
npx shadcn@latest add @diceui/<name>
\`\`\`

The CLI installs the version matching the \`style\` in \`components.json\` and follows its \`iconLibrary\` and \`rtl\` settings. Each entry below lists its exact command.

The registry is static JSON over HTTP with no authentication. [openapi.json](${SITE_URL}/openapi.json) describes its endpoints as OpenAPI 3.1.

## Markdown

Every docs page is available as Markdown by adding \`.md\` to its URL or by requesting it with \`Accept: text/markdown\`. [llms-full.txt](${SITE_URL}/llms-full.txt) has every page in one file.

## Docs

${guides.join("\n")}

## Components

${components.join("\n")}

## Utilities

${utilities.join("\n")}

## Optional

- [Source code](${GITHUB_URL}): The components, registry and docs on GitHub.
- [Registry index](${SITE_URL}/r/index.json): Every registry item as JSON.
`;
}

export const MARKDOWN_HEADERS = {
  "Content-Type": "text/markdown; charset=utf-8",
  Vary: "Accept",
};

export function getNotFoundMarkdown() {
  return `# Page not found

This page doesn't exist on ${SITE_NAME}.

- [Docs](${SITE_URL}/docs/introduction.md)
- [Components](${SITE_URL}/docs/components.md)
- [llms.txt](${SITE_URL}/llms.txt): every page with a short description.
`;
}

export function notFoundMarkdownResponse() {
  return new Response(getNotFoundMarkdown(), {
    status: 404,
    headers: MARKDOWN_HEADERS,
  });
}
