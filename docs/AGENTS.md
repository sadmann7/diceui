# Setting up a component

Follow these steps when setting up a new Dice UI component.

## Base Selection

Dice UI supports multiple UI base libraries. When creating a component, specify which base to use:

- **Base UI** (default): `docs/registry/bases/base/`
- **Radix UI**: `docs/registry/bases/radix/`
- **UI SDK**: `docs/registry/bases/ui-sdk/`, for the components ported so far. Follow the `ui-sdk` skill there.

## Steps

### 1. Create Component Types (docs/types/[base]/[component-name].ts)

- Create TypeScript interfaces for all component parts based on the base library
- For Radix UI: Use `docs/types/radix/[component-name].ts` with `CompositionProps` and `EmptyProps`
- For Base UI: Use `docs/types/base/[component-name].ts` with `useRender.ComponentProps` and `EmptyProps`
- Follow the pattern from existing files like `action-bar.ts`
- Include proper JSDoc comments with examples
- Import necessary types from UI libraries and internal types
- Define interfaces for Root, Content, Trigger, and any specific component parts
- Include composition props and controlled/uncontrolled patterns

Finalize the API design first. Once it's been iterated on and completed, proceed to the other steps. This will minimize refactoring.

### 2. Create Examples (docs/registry/bases/[base]/examples/)

Create these example files in the appropriate base folder:

- `[component-name]-demo.tsx` - Basic usage example
- `[component-name]-controlled-demo.tsx` - Controlled state example (if applicable)
- `[component-name]-form-demo.tsx` - Form integration example (if applicable)
- Additional variant demos as needed

### 3. Update Registry Files

Update the registry files in `docs/registry/bases/[base]/`:

#### UI Registry (docs/registry/bases/[base]/ui/_registry.ts)

Add UI component entry with:

- Component name
- Dependencies (only the main UI library: `radix-ui` or `@base-ui/react`)
  - Do NOT include `class-variance-authority`, `lucide-react`, or `react-dom` - these are already part of the project setup
- Registry dependencies (internal UI components, hooks, libs)
- File paths for UI component

#### Examples Registry (docs/registry/bases/[base]/examples/_registry.ts)

Add example entries for each demo file created:

- Component name + "-demo" suffix
- Dependencies and registry dependencies
- File paths

#### Hooks/Libs Registry (if needed)

- Update `docs/registry/bases/[base]/hooks/_registry.ts` for custom hooks
- Update `docs/registry/bases/[base]/lib/_registry.ts` for utility functions

### 4. Create Documentation (docs/content/docs/components/[base]/[component-name].mdx)

Create comprehensive documentation including:

- Title, description, and metadata with `base` field set to "radix" or "base"
- ComponentTabs for demo preview
- Installation instructions (CLI and manual)
- Layout/composition examples
- Multiple example sections
- Complete API reference with AutoTypeTable for each interface using `./types/[base]/[component-name].ts`
- Accessibility section with keyboard interactions
- Any specific notes about browser support or limitations

### 5. Update Navigation Meta (docs/content/docs/components/[base]/meta.json)

Add the component name to the `pages` array in alphabetical order:

```json
{
  "pages": [
    "action-bar",
    "angle-slider",
    "[component-name]",  // Insert alphabetically
    ...
  ]
}
```

## Implementation Guidelines

### Type Definitions

- Use consistent naming: `RootProps`, `TriggerProps`, `ContentProps`, etc.
- Extend from appropriate base components (Button, Input, etc.)
- Use `EmptyProps` first to filter out standard HTML attributes
- For Radix UI: Include `CompositionProps` for `asChild` support
- For Base UI: Include `useRender.ComponentProps` for `render` prop support
- Add proper JSDoc with `@default` values and `@example` usage
- Support both controlled and uncontrolled patterns where applicable

### Example Components

- Import from `@/registry/bases/[base]/ui/[component-name]`
- For Radix UI: Use `asChild` prop pattern with Slot primitive
- For Base UI: Use `render` prop pattern with `useRender` hook
- Use default export with descriptive function name
- Show realistic usage scenarios
- Include proper TypeScript typing
- Follow Dice UI component composition patterns

### Registry Entries

- Maintain alphabetical order in all registry files
- Include all necessary dependencies
- Use proper file paths relative to registry
- Match naming conventions exactly

### Documentation Structure

- Follow the established MDX pattern from existing component docs
- Set the `base` frontmatter to either "radix" or "base"
- Use ComponentTabs for interactive previews
- Update AutoTypeTable paths to use `./types/[base]/[component-name].ts`
- Include comprehensive API documentation
- Add accessibility considerations
- Provide installation and setup instructions with correct dependencies

## Checklist

A full setup touches these files:

1. `docs/registry/bases/[base]/ui/[component-name].tsx`: the component
2. `docs/types/[base]/[component-name].ts`: its interfaces
3. Examples like `[component-name]-demo.tsx` in `docs/registry/bases/[base]/examples/`
4. `docs/registry/bases/[base]/ui/_registry.ts`: the component entry
5. `docs/registry/bases/[base]/examples/_registry.ts`: the example entries
6. `docs/content/docs/components/[base]/[component-name].mdx`: the docs page
7. `docs/content/docs/components/[base]/meta.json`: the navigation entry

When asked to set up only the component, do steps 1 and 3 with a single demo.

## Code Style

- Use functional components with TypeScript
- Follow existing patterns for imports and exports
- Use descriptive variable names
- Maintain consistent formatting and structure
- Add proper error handling and accessibility features
- Use flex and gap instead of space-x-n and space-y-n
- Style a component with `cn-*` markers like shadcn/ui: `className={cn("cn-faceted-trigger group/faceted-trigger", className)}`, with its classes in `docs/registry/styles/style-new-york.css` as `.cn-faceted-trigger { @apply ...; }`, written in shadcn's New York classes (`h-9 rounded-md shadow-xs` inputs, `rounded-sm` items). Keep `group/*`, `peer/*` and `dark` next to the marker, since `@apply` can't take them.
- Where a part is a shadcn primitive (an input, a popup, a menu item), use shadcn's own marker instead of a copy, like `cn-command-input-group`, so it gets shadcn's exact classes in every style.
- Put markers where `transformStyle` compiles them: `cva()` base and `variants`, `className` attributes, `className: cn(...)` properties and `mergeProps`. `pnpm build:registry` compiles them per style, and `pnpm dev` regenerates the style maps when a style file changes. After changing `style-new-york.css`, run `pnpm --filter docs styles:sync` to generate all eight `style-*.css` files. Don't edit those by hand: the generator restyles each marker like the shadcn part it copies (`docs/registry/styles/shadcn/roles.json`, refreshed by `shadcn:sync`), and a test fails when they're out of date. If the generator picks the wrong shadcn part for a rule, pin it with a comment right above the rule in `style-new-york.css`, like `/* @role cn-dropdown-menu-content */`, so it takes that part's classes in every style. When a style needs a hand-tuned rule, put it in `docs/registry/styles/overrides/style-[style].css` (same `.style-[style] { .cn-x { @apply ...; } }` format) and rerun `styles:sync`; an override wins over the generated rule for that style.
- shadcn/ui components in `docs/registry/bases/[base]/ui` come from shadcn's marker source, not the CLI. Update them with `pnpm --filter docs shadcn:sync`, which pins a commit, re-applies our patches and vendors their style rules into `docs/registry/styles/shadcn`.
- Docs UI (not examples) imports primitives from `@/styles/[base]-nova/ui/*`, compiled copies that ignore the style switcher. Examples keep importing `@/registry/bases/[base]/ui/*` so previews follow the selected style.
- Write physical classes (`ml-*`, `pl-*`, `left-*`, `border-l`, `text-left`) like shadcn/ui, and add `cn-rtl-flip` to directional icons. The shadcn CLI converts them to logical classes for projects with `rtl: true`.
- The CLI skips `compoundVariants`, so use logical classes (`ms-*`, `start-*`, `rounded-s-*`) there.
- When something must stay physical in RTL (an inline `left` style, a `side="left"` prop), use arbitrary properties like `[left:--spacing(2)]` or `[translate:-50%_0]`, which the CLI won't flip.
- RTL demos (`*-rtl-demo.tsx`) import from `@/registry/bases/[base]/ui-rtl/`, which `pnpm build:registry` generates from `ui/`. Rerun it after changing a component an RTL demo uses.
- In the layout portion of the docs don't pass any props, can reference `file-upload.mdx`.
- Make sure not to update any `[component-name].json` files, these will be autogenerated with the shadcn cli.

## File Organization

- Keep consistent file naming (kebab-case)
- Follow existing directory structure
- Maintain import path consistency
- Use proper TypeScript module organization

When implementing, create all files in the correct locations and ensure they follow the established patterns from existing components like action-bar, editable, color-picker, etc.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
