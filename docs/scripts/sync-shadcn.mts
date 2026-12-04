import { execFileSync } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";

import { STYLES } from "../registry/styles";
import { getNewYorkClasses } from "./shadcn-roles.mts";

const SHADCN_REF = "c2477f311c19982ef6e246085438e6cfec3e35ea";
const SHADCN_RAW = `https://raw.githubusercontent.com/shadcn-ui/ui/${SHADCN_REF}/apps/v4/registry`;
const BASES = ["base", "radix"] as const;

const BASES_PATH = path.join(process.cwd(), "registry", "bases");
const SHADCN_STYLES_PATH = path.join(
  process.cwd(),
  "registry",
  "styles",
  "shadcn",
);

type Patch = [search: string, replace: string];

const PATCHES: Record<string, Patch[]> = {
  "base/ui/dropdown-menu.tsx": [
    [
      `  sideOffset = 4,
  className,
  ...props
}: MenuPrimitive.Popup.Props &
  Pick<
    MenuPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <MenuPrimitive.Portal>`,
      `  sideOffset = 4,
  collisionPadding,
  className,
  container,
  ...props
}: MenuPrimitive.Popup.Props &
  Pick<
    MenuPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset" | "collisionPadding"
  > & {
    container?: MenuPrimitive.Portal.Props["container"]
  }) {
  return (
    <MenuPrimitive.Portal container={container}>`,
    ],
    [
      `        side={side}
        sideOffset={sideOffset}
      >
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"`,
      `        side={side}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
      >
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"`,
    ],
    [
      `    <MenuPrimitive.GroupLabel
      data-slot="dropdown-menu-label"
      data-inset={inset}
      className={cn("cn-dropdown-menu-label", className)}
      {...props}
    />`,
      `    <MenuPrimitive.Group data-slot="dropdown-menu-label-group">
      <MenuPrimitive.GroupLabel
        data-slot="dropdown-menu-label"
        data-inset={inset}
        className={cn("cn-dropdown-menu-label", className)}
        {...props}
      />
    </MenuPrimitive.Group>`,
    ],
  ],
  "radix/ui/dropdown-menu.tsx": [
    [
      `  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  return (
    <DropdownMenuPrimitive.Portal>`,
      `  sideOffset = 4,
  container,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content> & {
  container?: DropdownMenuPrimitive.DropdownMenuPortalProps["container"]
}) {
  return (
    <DropdownMenuPrimitive.Portal container={container}>`,
    ],
  ],
  "base/ui/tooltip.tsx": [
    [
      `  alignOffset = 0,
  children,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<
    TooltipPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <TooltipPrimitive.Portal>`,
      `  alignOffset = 0,
  container,
  children,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<
    TooltipPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  > & {
    container?: TooltipPrimitive.Portal.Props["container"]
  }) {
  return (
    <TooltipPrimitive.Portal container={container}>`,
    ],
  ],
  "radix/ui/tooltip.tsx": [
    [
      `  sideOffset = 0,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>`,
      `  sideOffset = 0,
  container,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content> & {
  container?: TooltipPrimitive.TooltipPortalProps["container"]
}) {
  return (
    <TooltipPrimitive.Portal container={container}>`,
    ],
  ],
  "base/ui/calendar.tsx": [
    [
      `    <Button
      variant="ghost"
      size="icon"
      data-day=`,
      `    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      data-day=`,
    ],
  ],
};

async function fetchText(url: string) {
  const response = await fetch(url);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}

async function getShadcnFiles(base: string, dir: string) {
  const registry = await fs.readFile(
    path.join(BASES_PATH, base, dir, "_registry.ts"),
    "utf8",
  );
  const ours = new Set(
    [...registry.matchAll(new RegExp(`${dir}/([a-z0-9-]+\\.tsx?)"`, "g"))].map(
      (m) => m[1],
    ),
  );
  const files = await fs.readdir(path.join(BASES_PATH, base, dir));
  return files.filter(
    (file) => /\.tsx?$/.test(file) && !file.startsWith("_") && !ours.has(file),
  );
}

async function syncComponents() {
  const written: string[] = [];

  for (const base of BASES) {
    const files = [
      ...(await getShadcnFiles(base, "ui")).map((file) => `ui/${file}`),
      ...(await getShadcnFiles(base, "hooks")).map((file) => `hooks/${file}`),
    ];

    for (const name of files) {
      const file = `${base}/${name}`;
      let source = await fetchText(`${SHADCN_RAW}/bases/${file}`);
      if (source === null) continue;

      source = source.replaceAll(
        "@/app/(create)/components/icon-placeholder",
        "@/registry/icons/icon-placeholder",
      );
      for (const [search, replace] of PATCHES[file] ?? []) {
        if (!source.includes(search)) {
          throw new Error(`Patch for ${file} no longer applies upstream`);
        }
        source = source.replace(search, replace);
      }

      const target = path.join(BASES_PATH, file);
      await fs.writeFile(target, source);
      written.push(target);
    }
  }

  return written;
}

async function fetchStyleRules() {
  return Object.fromEntries(
    await Promise.all(
      STYLES.map(async (style) => {
        const css = await fetchText(
          `${SHADCN_RAW}/styles/style-${style.name}.css`,
        );
        if (css === null) {
          throw new Error(`Missing shadcn style-${style.name}.css`);
        }
        const rules = new Map(
          [
            ...css.matchAll(
              /^ {2}\.(cn-[\w-]+) \{\n {4}@apply ([^;]+);\n {2}\}$/gm,
            ),
          ].map((m) => [m[1]!, m[2]!]),
        );
        return [style.name, rules] as const;
      }),
    ),
  );
}

async function syncStyles(
  components: string[],
  styleRules: Record<string, Map<string, string>>,
) {
  const sources = await Promise.all(
    components.map((file) => fs.readFile(file, "utf8")),
  );
  const markers = new Set(
    sources.flatMap((source) => source.match(/\bcn-[\w-]+/g) ?? []),
  );

  await fs.mkdir(SHADCN_STYLES_PATH, { recursive: true });
  for (const style of STYLES) {
    const rules = [...styleRules[style.name]!]
      .filter(([marker]) => markers.has(marker))
      .map(
        ([marker, classes]) => `  .${marker} {\n    @apply ${classes};\n  }`,
      );

    await fs.writeFile(
      path.join(SHADCN_STYLES_PATH, `style-${style.name}.css`),
      `.style-${style.name} {\n${rules.join("\n\n")}\n}\n`,
    );
  }
}

async function getRegistryNames(dir: string) {
  const registry = await fetchText(`${SHADCN_RAW}/${dir}/_registry.ts`);
  if (registry === null) throw new Error(`Missing ${dir}/_registry.ts`);
  return new Set(
    [...registry.matchAll(/"ui\/([a-z0-9-]+)\.tsx"/g)].map((m) => m[1]!),
  );
}

async function syncRoles(styleRules: Record<string, Map<string, string>>) {
  const newYorkNames = await getRegistryNames("new-york-v4/ui");
  const names = [...(await getRegistryNames("bases/radix/ui"))].filter((name) =>
    newYorkNames.has(name),
  );

  const newYorkClasses: Record<string, string> = {};
  await Promise.all(
    names.map(async (name) => {
      const [markerSource, newYorkSource] = await Promise.all([
        fetchText(`${SHADCN_RAW}/bases/radix/ui/${name}.tsx`),
        fetchText(`${SHADCN_RAW}/new-york-v4/ui/${name}.tsx`),
      ]);
      if (markerSource === null || newYorkSource === null) return;
      Object.assign(
        newYorkClasses,
        getNewYorkClasses(markerSource, newYorkSource),
      );
    }),
  );

  const roles = Object.fromEntries(
    Object.entries(newYorkClasses)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([marker, newYork]) => [
        marker,
        {
          "new-york": newYork,
          ...Object.fromEntries(
            STYLES.map((style) => [
              style.name,
              styleRules[style.name]!.get(marker) ?? "",
            ]),
          ),
        },
      ]),
  );

  await fs.writeFile(
    path.join(SHADCN_STYLES_PATH, "roles.json"),
    `${JSON.stringify(roles, null, 2)}\n`,
  );
  return Object.keys(roles).length;
}

const components = await syncComponents();
const styleRules = await fetchStyleRules();
await syncStyles(components, styleRules);
const roleCount = await syncRoles(styleRules);
execFileSync("oxfmt", ["--write", ...components], {
  stdio: "inherit",
});
console.log(
  `Synced ${components.length} components and ${roleCount} style roles from shadcn-ui/ui@${SHADCN_REF.slice(0, 7)}`,
);
