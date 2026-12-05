import { codeToTokens, type ThemedToken } from "shiki";

import { CopyButton } from "@/components/copy-button";

const code = `import {
  ActionBar,
  ActionBarGroup,
  ActionBarItem,
} from "@/components/ui/action-bar";

return (
  <ActionBar open={open} onOpenChange={setOpen}>
    <ActionBarGroup>
      <ActionBarItem onSelect={onAssign}>
        <UserPlus />
        Assign
      </ActionBarItem>
    </ActionBarGroup>
  </ActionBar>
);`;

const principles = [
  {
    title: "Every state covered",
    description:
      "Hover, focus, disabled, empty and error states are all styled. Keyboard navigation, RTL and screen reader support work out of the box.",
  },
  {
    title: "Built from parts",
    description:
      "Every part works controlled or uncontrolled and takes a render prop or asChild, so you can extend or replace any piece.",
  },
  {
    title: "Base UI or Radix UI",
    description:
      "Pick the primitive library that matches your app. Component names, props and styles stay the same either way.",
  },
];

function toCssText(style: ThemedToken["htmlStyle"]) {
  return Object.entries(style ?? {})
    .map(([key, value]) => `${key}:${value}`)
    .join(";")
    .toLowerCase();
}

function mergeSameColorTokens(line: ThemedToken[], fg: string) {
  const merged: { content: string; style?: ThemedToken["htmlStyle"] }[] = [];
  for (const token of line) {
    const style =
      toCssText(token.htmlStyle) === fg.toLowerCase()
        ? undefined
        : token.htmlStyle;
    const previous = merged.at(-1);
    if (previous && toCssText(previous.style) === toCssText(style)) {
      previous.content += token.content;
    } else {
      merged.push({ content: token.content, style });
    }
  }
  return merged;
}

export async function Source() {
  const { tokens: rawTokens, fg = "" } = await codeToTokens(code, {
    lang: "tsx",
    themes: {
      light: "github-light",
      dark: "github-dark",
    },
    defaultColor: false,
  });
  const tokens = rawTokens.map((line) => mergeSameColorTokens(line, fg));

  return (
    <section className="border-t">
      <div className="mx-auto flex max-w-[1248px] flex-col gap-12 px-6 pt-[88px] pb-24">
        <div className="flex flex-col gap-3.5">
          <span className="font-mono text-xs tracking-[0.1em] text-muted-foreground">
            THE SOURCE
          </span>
          <h2 className="text-3xl leading-[1.12] font-semibold tracking-[-0.035em] md:text-[40px]">
            Copied into your project.
            <br />
            Yours to customize.
          </h2>
        </div>
        <div className="grid items-start gap-12 lg:grid-cols-[492px_1fr] lg:gap-14">
          <ul className="flex flex-col">
            {principles.map((principle) => (
              <li
                key={principle.title}
                className="flex flex-col gap-2.5 border-t py-[22px]"
              >
                <h3 className="text-lg font-medium tracking-tight">
                  {principle.title}
                </h3>
                <p className="text-sm leading-[1.65] text-muted-foreground">
                  {principle.description}
                </p>
              </li>
            ))}
          </ul>
          <figure className="flex flex-col overflow-hidden rounded-[14px] border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_16px_40px_rgb(0_0_0/0.06)] dark:shadow-[0_1px_2px_rgb(0_0_0/0.4),0_16px_40px_rgb(0_0_0/0.4)]">
            <figcaption className="flex h-[42px] items-center justify-between border-b px-3.5">
              <span className="flex items-center gap-[7px]">
                {Array.from({ length: 3 }, (_, index) => (
                  <span
                    key={index}
                    aria-hidden="true"
                    className="size-2 rounded-full bg-border"
                  />
                ))}
                <span className="pl-2 font-mono text-[11px] text-muted-foreground">
                  components/task-actions.tsx
                </span>
              </span>
              <CopyButton value={code} className="-me-1.5 size-6" />
            </figcaption>
            <pre className="overflow-x-auto py-4 pr-4 pl-3 font-mono text-[11px] leading-5">
              <code
                style={Object.fromEntries(
                  fg.split(";").map((declaration) => declaration.split(":")),
                )}
                className="flex flex-col text-(--shiki-light) *:flex *:gap-3.5 dark:text-(--shiki-dark) [&_[aria-hidden]]:w-[18px] [&_[aria-hidden]]:shrink-0 [&_[aria-hidden]]:text-right [&_[aria-hidden]]:text-[10px] [&_[aria-hidden]]:text-muted-foreground/50 [&_[aria-hidden]]:select-none [&_[style]]:text-(--shiki-light) dark:[&_[style]]:text-(--shiki-dark)"
              >
                {tokens.map((line, index) => (
                  <span key={index}>
                    <span aria-hidden="true">{index + 1}</span>
                    <span className="whitespace-pre">
                      {line.length === 0
                        ? " "
                        : line.map((token, tokenIndex) =>
                            token.style ? (
                              <span key={tokenIndex} style={token.style}>
                                {token.content}
                              </span>
                            ) : (
                              token.content
                            ),
                          )}
                    </span>
                  </span>
                ))}
              </code>
            </pre>
          </figure>
        </div>
      </div>
    </section>
  );
}
