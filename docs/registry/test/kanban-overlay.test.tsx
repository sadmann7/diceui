import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";

import * as BaseKanban from "@/registry/bases/base/ui/kanban";
import * as RadixKanban from "@/registry/bases/radix/ui/kanban";
import * as UiSdkKanban from "@/registry/bases/ui-sdk/ui/kanban";

type KanbanModule = typeof BaseKanban | typeof RadixKanban | typeof UiSdkKanban;

function renderKanban({
  Kanban,
  KanbanBoard,
  KanbanColumn,
  KanbanItem,
  KanbanOverlay,
}: KanbanModule) {
  return render(
    <Kanban value={{ todo: ["Task 1", "Task 2"], done: ["Task 3"] }}>
      <KanbanBoard>
        <KanbanColumn value="todo">
          <KanbanItem value="Task 1" asHandle>
            Task 1
          </KanbanItem>
          <KanbanItem value="Task 2" asHandle>
            Task 2
          </KanbanItem>
        </KanbanColumn>
        <KanbanColumn value="done">
          <KanbanItem value="Task 3" asHandle>
            Task 3
          </KanbanItem>
        </KanbanColumn>
      </KanbanBoard>
      <KanbanOverlay>
        {({ value }) => <div data-testid="overlay-item">{value}</div>}
      </KanbanOverlay>
    </Kanban>,
  );
}

function startKeyboardDrag(name: string) {
  const item = screen.getByText(name);
  act(() => {
    item.focus();
    fireEvent.keyDown(item, { code: "Space", key: " " });
  });
}

describe.each([
  ["radix", RadixKanban],
  ["base", BaseKanban],
  ["ui-sdk", UiSdkKanban],
])("KanbanOverlay (%s)", (_, kanban) => {
  test("renders the dragged item in the overlay", () => {
    renderKanban(kanban);

    expect(screen.queryByTestId("overlay-item")).not.toBeInTheDocument();

    startKeyboardDrag("Task 1");

    expect(screen.getByTestId("overlay-item")).toHaveTextContent("Task 1");
  });
});

describe("KanbanOverlay (ui-sdk) layer", () => {
  test("renders the overlay inside a manual popover layer", () => {
    renderKanban(UiSdkKanban);

    startKeyboardDrag("Task 1");

    const layer = screen
      .getByTestId("overlay-item")
      .closest('[data-slot="kanban-overlay"]');
    expect(layer).toHaveAttribute("popover", "manual");
    expect(layer?.parentElement).toBe(document.body);
  });
});
