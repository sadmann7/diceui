import { expect, type Page, test } from "@playwright/test";

const BASES = ["radix", "ui-sdk"] as const;

async function openDemo(page: Page, base: string) {
  await page.goto(`/docs/components/${base}/editor`);
  const editor = page.locator("[data-slot=editor]").first();
  const textbox = editor.getByRole("textbox", { name: "Editor" });
  await expect(editor).not.toHaveAttribute("data-pending", {
    timeout: 20_000,
  });
  return { editor, textbox };
}

async function selectText(page: Page, text: string) {
  await page.evaluate((text) => {
    const root = document.querySelector<HTMLElement>(
      "[data-slot=editor] .ProseMirror",
    );
    if (!root) throw new Error("No editor");
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const index = node.data.indexOf(text);
      if (index === -1) continue;
      root.focus();
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + text.length);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      return;
    }
    throw new Error(`No text ${text}`);
  }, text);
  await page.waitForFunction((text) => {
    const root = document.querySelector<
      HTMLElement & { editor?: import("@tiptap/core").Editor }
    >("[data-slot=editor] .ProseMirror");
    const state = root?.editor?.state;
    if (!state) return false;
    const { from, to } = state.selection;
    return state.doc.textBetween(from, to) === text;
  }, text);
}

async function clickIntoQuote(page: Page) {
  await page
    .locator("[data-slot=editor]")
    .first()
    .locator("blockquote p")
    .click();
  await page.mouse.move(0, 0);
  await page.waitForFunction(() => {
    const root = document.querySelector<
      HTMLElement & { editor?: import("@tiptap/core").Editor }
    >("[data-slot=editor] .ProseMirror");
    const selection = root?.editor?.state.selection;
    return selection?.$from.node(-1)?.type.name === "blockquote";
  });
}

async function getCaret(page: Page) {
  return page.evaluate(() => {
    const root = document.querySelector<
      HTMLElement & { editor?: import("@tiptap/core").Editor }
    >("[data-slot=editor] .ProseMirror");
    const selection = root?.editor?.state.selection;
    return selection ? [selection.from, selection.to] : [];
  });
}

for (const base of BASES) {
  test.describe(`editor (${base})`, () => {
    test("toggles bold from the toolbar and the shortcut", async ({ page }) => {
      const { editor, textbox } = await openDemo(page, base);
      const bold = editor
        .getByRole("toolbar", { name: "Formatting" })
        .getByRole("button", { name: "Bold" });

      await selectText(page, "Release");
      await expect(bold).toHaveAttribute("aria-pressed", "false");
      await bold.click();
      await expect(
        textbox.locator("strong", { hasText: "Release" }),
      ).toHaveCount(1);
      await expect(bold).toHaveAttribute("aria-pressed", "true");
      await expect(textbox).toBeFocused();

      await page.keyboard.press("ControlOrMeta+b");
      await expect(
        textbox.locator("strong", { hasText: "Release" }),
      ).toHaveCount(0);
      await expect(bold).toHaveAttribute("aria-pressed", "false");
    });

    test("moves through the toolbar with the arrow keys and leaves on Escape", async ({
      page,
    }) => {
      const { editor, textbox } = await openDemo(page, base);
      const toolbar = editor.getByRole("toolbar", { name: "Formatting" });
      const bold = toolbar.getByRole("button", { name: "Bold" });
      const italic = toolbar.getByRole("button", { name: "Italic" });

      await bold.focus();
      await page.keyboard.press("ArrowRight");
      await expect(italic).toBeFocused();
      await page.keyboard.press("ArrowLeft");
      await expect(bold).toBeFocused();
      await page.keyboard.press("End");
      await expect(
        toolbar.getByRole("button", { name: "Quote" }),
      ).toBeFocused();
      await expect(toolbar.locator("[tabindex='0']")).toHaveCount(1);

      await page.keyboard.press("Escape");
      await expect(textbox).toBeFocused();
    });

    test("runs a slash command with the keyboard", async ({ page }) => {
      const { textbox } = await openDemo(page, base);
      await clickIntoQuote(page);
      await page.keyboard.press("End");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Enter");
      const paragraphs = await textbox.locator(":scope > *").count();

      await page.keyboard.type("/head");
      const listbox = page.getByRole("listbox", { name: "Commands" });
      await expect(listbox).toBeVisible();
      await expect(listbox.getByRole("option")).toHaveText([
        "Heading 1",
        "Heading 2",
        "Heading 3",
      ]);
      await page.keyboard.press("ArrowDown");
      await expect(textbox).toHaveAttribute(
        "aria-activedescendant",
        (await listbox
          .getByRole("option", { name: "Heading 2" })
          .getAttribute("id")) ?? "",
      );
      await page.keyboard.press("Enter");

      await expect(listbox).toBeHidden();
      await expect(textbox.locator("h2")).toHaveCount(2);
      await expect(textbox).not.toContainText("/head");
      await expect(textbox.locator(":scope > *")).toHaveCount(paragraphs);
      await expect(textbox).toBeFocused();

      await page.keyboard.type("/quo");
      await expect(listbox).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(listbox).toBeHidden();
      await expect(textbox).toContainText("/quo");
    });

    test("adds a link with Ctrl+K and returns to the text", async ({
      page,
    }) => {
      const { textbox } = await openDemo(page, base);
      await selectText(page, "Ship small");
      await page.keyboard.press("ControlOrMeta+k");
      const input = page.getByRole("textbox", { name: "URL" });
      await expect(input).toBeFocused();
      await input.fill("example.com");
      await page.keyboard.press("Enter");

      await expect(input).toBeHidden();
      await expect(textbox.locator("a[href='https://example.com']")).toHaveText(
        "Ship small",
      );
      await expect(textbox).toBeFocused();
    });

    test("returns to the text after a link applied once the popover was dismissed", async ({
      page,
    }) => {
      const { editor, textbox } = await openDemo(page, base);
      await editor
        .getByRole("toolbar", { name: "Formatting" })
        .getByRole("button", { name: "Link" })
        .click();
      const input = page.getByRole("textbox", { name: "URL" });
      await expect(input).toBeVisible();
      await textbox.locator("h2").click();
      await expect(input).toBeHidden();

      await selectText(page, "Ship small");
      await page.keyboard.press("ControlOrMeta+k");
      await expect(input).toBeFocused();
      await input.fill("example.com");
      await page.keyboard.press("Enter");

      await expect(textbox.locator("a[href='https://example.com']")).toHaveText(
        "Ship small",
      );
      await expect(textbox).toBeFocused();
    });

    test("keeps a dismissed slash query closed after edits before it", async ({
      page,
    }) => {
      test.skip(
        base === "radix",
        "Radix's suggestion reopens when a dismissed query changes.",
      );
      await openDemo(page, base);
      await clickIntoQuote(page);
      await page.keyboard.press("End");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Enter");
      await page.keyboard.type("Note /he");
      const listbox = page.getByRole("listbox", { name: "Commands" });
      await expect(listbox).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(listbox).toBeHidden();

      await page.keyboard.press("Home");
      await page.keyboard.press("Enter");
      await page.keyboard.press("End");
      await page.keyboard.type("a");
      await page.waitForTimeout(300);
      await expect(listbox).toBeHidden();
    });

    test("opens a slash typed just before a dismissed query", async ({
      page,
    }) => {
      test.skip(
        base === "radix",
        "Radix's suggestion has no dismissed queries.",
      );
      await openDemo(page, base);
      await clickIntoQuote(page);
      await page.keyboard.press("End");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Enter");
      await page.keyboard.type("Note /he");
      const listbox = page.getByRole("listbox", { name: "Commands" });
      await expect(listbox).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(listbox).toBeHidden();

      const [end = 0] = await getCaret(page);
      for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowLeft");
      await expect.poll(() => getCaret(page)).toEqual([end - 3, end - 3]);
      await page.keyboard.type("/");
      await expect(listbox).toBeVisible();
    });

    test("keeps a dismissed slash query closed after formatting it", async ({
      page,
    }) => {
      test.skip(
        base === "radix",
        "Radix's suggestion has no dismissed queries.",
      );
      const { textbox } = await openDemo(page, base);
      await clickIntoQuote(page);
      await page.keyboard.press("End");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Enter");
      await page.keyboard.type("Note /he");
      const listbox = page.getByRole("listbox", { name: "Commands" });
      await expect(listbox).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(listbox).toBeHidden();

      const [end = 0] = await getCaret(page);
      await page.keyboard.press("Shift+Home");
      await expect.poll(() => getCaret(page)).toEqual([end - 8, end]);
      await page.keyboard.press("ControlOrMeta+b");
      await expect(
        textbox.locator("strong", { hasText: "Note /he" }),
      ).toHaveCount(1);
      await page.keyboard.press("End");
      await expect.poll(() => getCaret(page)).toEqual([end, end]);
      await page.keyboard.type("a");
      await page.waitForTimeout(300);
      await expect(listbox).toBeHidden();
    });

    test("keeps a dismissed slash query closed after wrapping it in a list", async ({
      page,
    }) => {
      test.skip(
        base === "radix",
        "Radix's suggestion has no dismissed queries.",
      );
      const { textbox } = await openDemo(page, base);
      await clickIntoQuote(page);
      await page.keyboard.press("End");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Enter");
      await page.keyboard.type("Note /he");
      const listbox = page.getByRole("listbox", { name: "Commands" });
      await expect(listbox).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(listbox).toBeHidden();

      await page.keyboard.press("ControlOrMeta+Shift+8");
      await expect(
        textbox.locator("ul li", { hasText: "Note /he" }),
      ).toHaveCount(1);
      await page.keyboard.type("a");
      await page.waitForTimeout(300);
      await expect(listbox).toBeHidden();
      await expect(
        textbox.locator("ul li", { hasText: "Note /hea" }),
      ).toHaveCount(1);
    });

    test("changes the block from the block select", async ({ page }) => {
      const { editor, textbox } = await openDemo(page, base);
      await selectText(page, "Ship small");
      const select = editor.getByRole("combobox", { name: "Block type" });
      await expect(select).toHaveText("Quote");
      await select.click();
      await page.getByRole("option", { name: "Heading 3" }).click();
      await expect(textbox.locator("h3")).toHaveText("Ship small, ship often.");
      await expect(textbox).toBeFocused();
    });

    test("formats from the bubble menu", async ({ page }) => {
      const { textbox } = await openDemo(page, base);
      await selectText(page, "Faster");
      const bubble = page.locator("[data-slot=editor-bubble-menu]");
      await expect(bubble).toBeVisible();
      await expect(bubble).toHaveAttribute("role", "toolbar");
      await bubble.getByRole("button", { name: "Italic" }).click();
      await expect(textbox.locator("em", { hasText: "Faster" })).toHaveCount(1);
      await expect(textbox).toBeFocused();
    });
  });
}
