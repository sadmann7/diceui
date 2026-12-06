# Setting up a component

Dice UI ships components for two bases: **Base UI** (default, `docs/registry/bases/base/`) and **Radix UI** (`docs/registry/bases/radix/`).

## Files to touch

A full component setup touches these files (follow existing components such as `action-bar`, `editable`, or `color-picker`):

1. `docs/types/[base]/[component-name].ts`: component part interfaces (`RootProps`, `TriggerProps`, `ContentProps`, etc.) with JSDoc, `@default`, and `@example`. Finalize the API here before writing the component.
   - Radix UI: extend `EmptyProps` and `CompositionProps` from `@/types`.
   - Base UI: extend `RenderProps` (and `EmptyProps` where needed) from `@/types`.
2. `docs/registry/bases/[base]/ui/[component-name].tsx`: the component (`asChild` with `Slot` in Radix; `render` with `useRender` in Base UI).
3. `docs/registry/bases/[base]/examples/[component-name]-*.tsx`: demos (`-demo.tsx`, plus `-controlled-demo.tsx`, `-form-demo.tsx`, etc. as needed), default-exported and importing from `@/registry/bases/[base]/ui/[component-name]`.
4. `docs/registry/bases/[base]/ui/_registry.ts` (plus `docs/registry/bases/[base]/examples/_registry.ts`, and `docs/registry/bases/[base]/hooks/_registry.ts` or `docs/registry/bases/[base]/lib/_registry.ts` if needed): keep entries alphabetical. Omit setup-only packages (`class-variance-authority`, `lucide-react`, `react-dom`) from `dependencies`.
5. `docs/content/docs/components/[base]/[component-name].mdx`: frontmatter with `base: "radix"` or `"base"`, `ComponentTabs` previews, installation instructions, layout section with no props (reference `file-upload.mdx`), `AutoTypeTable` pointing to `./types/[base]/[component-name].ts`, and accessibility/keyboard notes.
6. `docs/content/docs/components/[base]/meta.json`: add `[component-name]` to `pages` in alphabetical order.

When asked to set up only the component, do steps 1, 2, and 4 with a single demo. Never edit generated `[component-name].json` files by hand; `pnpm build:registry` produces them.

## Styling, shadcn sync, and RTL

- Use `flex` and `gap` instead of `space-x-*` and `space-y-*`.
- Style parts with `cn-*` markers like shadcn/ui (`className={cn("cn-faceted-trigger group/faceted-trigger", className)}`), defined in `docs/registry/styles/style-new-york.css` as `.cn-faceted-trigger { @apply ...; }` in New York classes (`h-9 rounded-md shadow-xs` inputs, `rounded-sm` items). Keep `group/*`, `peer/*`, and `dark` next to the marker since `@apply` cannot take them.
- Where a part is a shadcn primitive (an input, a popup, a menu item), reuse shadcn's own marker (such as `cn-command-input-group`) so it inherits shadcn's classes in every style.
- Put markers where `transformStyle` compiles them: `cva()` base and `variants`, `className` attributes, `className: cn(...)` properties, and `mergeProps`. `pnpm build:registry` compiles them per style, and `pnpm dev` regenerates style maps on change.
- After editing `style-new-york.css`, run `pnpm --filter docs styles:sync` to regenerate all eight `style-*.css` files; never edit those generated files by hand (the test suite fails if they drift). If the generator picks the wrong shadcn role for a rule (`docs/registry/styles/shadcn/roles.json`), pin it directly above the rule in `style-new-york.css` with `/* @role cn-dropdown-menu-content */`. For hand-tuned per-style rules, add them to `docs/registry/styles/overrides/style-[style].css` (`.style-[style] { .cn-x { @apply ...; } }`) and rerun `styles:sync`.
- Update vendored shadcn/ui components in `docs/registry/bases/[base]/ui` with `pnpm --filter docs shadcn:sync`, which pins a commit, reapplies patches, and vendors style rules into `docs/registry/styles/shadcn`.
- Docs UI (not examples) imports primitives from `@/styles/[base]-nova/ui/*`, compiled copies that ignore the style switcher. Examples keep importing `@/registry/bases/[base]/ui/*` so previews follow the selected style.
- Write physical classes (`ml-*`, `pl-*`, `left-*`, `border-l`, `text-left`) like shadcn/ui, and add `cn-rtl-flip` to directional icons; the shadcn CLI converts them to logical classes when `rtl: true`.
- The CLI skips `compoundVariants`, so use logical classes (`ms-*`, `start-*`, `rounded-s-*`) there.
- When something must stay physical in RTL (an inline `left` style, a `side="left"` prop), use arbitrary properties like `[left:--spacing(2)]` or `[translate:-50%_0]` so the CLI leaves them alone.
- RTL demos (`*-rtl-demo.tsx`) import from `@/registry/bases/[base]/ui-rtl/`, which `pnpm build:registry` generates from `ui/`. Rerun it after changing a component an RTL demo uses.
