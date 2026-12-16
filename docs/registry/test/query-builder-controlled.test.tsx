import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, test, vi } from "vitest";

import type {
  QueryField,
  QueryGroup,
} from "@/registry/bases/base/lib/query-builder";

import * as BaseQueryBuilder from "@/registry/bases/base/ui/query-builder";
import * as RadixQueryBuilder from "@/registry/bases/radix/ui/query-builder";
import * as UiSdkQueryBuilder from "@/registry/bases/ui-sdk/ui/query-builder";

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

const fields: QueryField[] = [
  { value: "title", label: "Title", type: "text" },
  {
    value: "status",
    label: "Status",
    type: "select",
    options: [
      { label: "Todo", value: "todo" },
      { label: "Done", value: "done" },
    ],
  },
];

const query: QueryGroup = {
  id: "root",
  combinator: "and",
  rules: [
    { id: "status", field: "status", operator: "eq", value: "todo" },
    {
      id: "nested",
      combinator: "or",
      not: true,
      rules: [{ id: "title", field: "title", operator: "iLike", value: "a" }],
    },
  ],
};

describe.each([
  ["radix", RadixQueryBuilder],
  ["base", BaseQueryBuilder],
  ["ui-sdk", UiSdkQueryBuilder],
])("QueryBuilder (%s) controlled", (_, qb) => {
  function renderQueryBuilder(onValueChange = vi.fn()) {
    const result = render(
      <qb.QueryBuilder
        fields={fields}
        value={query}
        onValueChange={onValueChange}
        disabled={false}
      >
        <qb.QueryBuilderGroup>
          <qb.QueryBuilderGroupContent>
            <qb.QueryBuilderGroupHeader>
              <qb.QueryBuilderGroupTitle />
              <qb.QueryBuilderNegate />
            </qb.QueryBuilderGroupHeader>
            <qb.QueryBuilderRuleList>
              <qb.QueryBuilderRule>
                <qb.QueryBuilderConnector />
                <qb.QueryBuilderField />
                <qb.QueryBuilderOperator />
                <qb.QueryBuilderValue />
                <qb.QueryBuilderRemove />
              </qb.QueryBuilderRule>
            </qb.QueryBuilderRuleList>
            <qb.QueryBuilderGroupFooter>
              <qb.QueryBuilderAddRule />
            </qb.QueryBuilderGroupFooter>
          </qb.QueryBuilderGroupContent>
        </qb.QueryBuilderGroup>
      </qb.QueryBuilder>,
    );
    return { onValueChange, container: result.container };
  }

  test("keeps the controlled value when the parent rejects a change", () => {
    const { onValueChange, container } = renderQueryBuilder();

    const [, addRule] = screen.getAllByRole("button", { name: "Add rule" });
    if (!addRule) throw new Error("Missing the root group's add rule button");
    fireEvent.click(addRule);

    expect(onValueChange).toHaveBeenCalledOnce();
    expect(onValueChange.mock.calls[0]?.[0].rules).toHaveLength(3);
    expect(
      container.querySelectorAll('[data-slot="query-builder-rule"]'),
    ).toHaveLength(2);
  });

  test("renders the same data attributes", () => {
    const { container } = renderQueryBuilder();

    const root = container.querySelector('[data-slot="query-builder"]');
    expect(root).toHaveAttribute("role", "group");
    expect(root).not.toHaveAttribute("data-disabled");

    const groups = container.querySelectorAll(
      '[data-slot="query-builder-group"]',
    );
    expect(groups).toHaveLength(2);
    expect(groups[0]).toHaveAttribute("data-depth", "0");
    expect(groups[0]).toHaveAttribute("data-combinator", "and");
    expect(groups[0]).not.toHaveAttribute("data-not");
    expect(groups[1]).toHaveAttribute("data-depth", "1");
    expect(groups[1]).toHaveAttribute("data-combinator", "or");
    expect(groups[1]).toHaveAttribute("data-not", "");
    expect(groups[1]).toHaveAttribute("role", "listitem");

    for (const slot of [
      "query-builder-group-header",
      "query-builder-group-content",
      "query-builder-group-footer",
    ]) {
      const parts = container.querySelectorAll(`[data-slot="${slot}"]`);
      expect([...parts].map((part) => part.getAttribute("data-depth"))).toEqual(
        slot === "query-builder-group-footer" ? ["1", "0"] : ["0", "1"],
      );
    }
    expect(
      container.querySelector('[data-slot="query-builder-group-title"]'),
    ).toHaveTextContent("All of the following are true…");
    expect(
      container.querySelector('[data-slot="query-builder-rule-list"]'),
    ).toHaveAttribute("role", "list");

    const rule = container.querySelector('[data-slot="query-builder-rule"]');
    expect(rule).toHaveAttribute("role", "listitem");
    expect(rule).toHaveAttribute("data-operator", "eq");
    expect(
      rule?.querySelector('[data-slot="query-builder-connector"]'),
    ).toHaveAttribute("data-type", "rule");
    expect(
      rule?.querySelector('[data-slot="query-builder-field"]'),
    ).toHaveAccessibleName("Field: Status");
    expect(
      rule?.querySelector('[data-slot="query-builder-value"]'),
    ).toHaveAttribute("data-operator", "eq");
    expect(
      container.querySelector('[data-slot="query-builder-negate"]'),
    ).toHaveAttribute("data-state", "off");
  });

  test("renders data-disabled on a disabled builder", () => {
    const { container } = render(
      <qb.QueryBuilder fields={fields} defaultValue={query} disabled>
        <qb.QueryBuilderGroup />
      </qb.QueryBuilder>,
    );

    expect(
      container.querySelector('[data-slot="query-builder"]'),
    ).toHaveAttribute("data-disabled", "");
  });
});
