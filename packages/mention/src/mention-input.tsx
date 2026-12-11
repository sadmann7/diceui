import {
  composeEventHandlers,
  Primitive,
  setFilterSearch,
  useCallbackRef,
  useComposedRefs,
  useIsomorphicLayoutEffect,
} from "@diceui/shared";
import * as React from "react";

import { MentionHighlighter } from "./mention-highlighter";
import {
  getEditRange,
  removeMentionValues,
  syncMentionsForEdit,
} from "./mention-range";
import { type Mention, useMentionContext } from "./mention-root";

const INPUT_NAME = "MentionInput";

const SEPARATORS_PATTERN = /[-_\s./\\|:;,]+/g;
const UNWANTED_CHARS = /[^\p{L}\p{N}\s]/gu;

type InputElement = React.ElementRef<typeof Primitive.input>;

interface MentionInputProps extends React.ComponentPropsWithoutRef<
  typeof Primitive.input
> {}

const MIRROR_PROPERTIES = [
  "direction",
  "font-family",
  "font-feature-settings",
  "font-kerning",
  "font-size",
  "font-stretch",
  "font-style",
  "font-variant",
  "font-variation-settings",
  "font-weight",
  "hyphens",
  "letter-spacing",
  "line-break",
  "line-height",
  "overflow-wrap",
  "padding-bottom",
  "padding-left",
  "padding-right",
  "padding-top",
  "tab-size",
  "text-align",
  "text-indent",
  "text-transform",
  "white-space",
  "word-break",
  "word-spacing",
] as const;

function measureTrigger(input: InputElement, triggerIndex: number) {
  const style = window.getComputedStyle(input);
  const mirror = document.createElement("div");

  for (const property of MIRROR_PROPERTIES) {
    mirror.style.setProperty(property, style.getPropertyValue(property));
  }

  const paddingX =
    Number.parseFloat(style.paddingLeft) +
    Number.parseFloat(style.paddingRight);
  const isTextarea = input instanceof HTMLTextAreaElement;
  const width = Number.parseFloat(style.width);
  let contentWidth = width;

  if (style.boxSizing === "border-box") {
    const borderX =
      Number.parseFloat(style.borderLeftWidth) +
      Number.parseFloat(style.borderRightWidth);
    const scrollbarWidth = isTextarea
      ? input.offsetWidth - input.clientWidth - borderX
      : 0;
    contentWidth = width - paddingX - borderX - scrollbarWidth;
  }

  Object.assign(mirror.style, {
    position: "absolute",
    top: "0",
    left: "-9999px",
    visibility: "hidden",
    overflow: "hidden",
    boxSizing: "content-box",
    border: "0",
    width: `${Math.max(contentWidth, 0)}px`,
  });

  if (!isTextarea) {
    mirror.style.whiteSpace = "pre";
  }

  const marker = document.createElement("span");
  marker.textContent = input.value.charAt(triggerIndex) || ".";

  const lineEnd = isTextarea ? input.value.indexOf("\n", triggerIndex) : -1;

  mirror.append(
    input.value.slice(0, triggerIndex),
    marker,
    input.value.slice(triggerIndex + 1, lineEnd === -1 ? undefined : lineEnd),
  );
  document.body.appendChild(mirror);

  const isRtl = style.direction === "rtl";
  const position = {
    top: Number.parseFloat(style.borderTopWidth) + marker.offsetTop,
    left:
      Number.parseFloat(style.borderLeftWidth) +
      marker.offsetLeft +
      (isRtl ? marker.offsetWidth : 0),
    height: marker.offsetHeight,
  };

  mirror.remove();

  return position;
}

function getTriggerRect(input: InputElement, triggerIndex: number) {
  const rect = input.getBoundingClientRect();
  const { top, left, height } = measureTrigger(input, triggerIndex);

  const x = Math.min(
    Math.max(rect.left + left - input.scrollLeft, rect.left),
    rect.right,
  );
  const y = rect.top + top - input.scrollTop;

  return {
    width: 0,
    height,
    x,
    y,
    top: y,
    right: x,
    bottom: y + height,
    left: x,
    toJSON() {
      return this;
    },
  } satisfies DOMRect;
}

const MentionInput = React.forwardRef<InputElement, MentionInputProps>(
  (props, forwardedRef) => {
    const context = useMentionContext(INPUT_NAME);
    const {
      disabled,
      filterStore,
      getEnabledItems,
      highlightedItem,
      inputValue,
      mentions,
      modal,
      onHighlightMove,
      onHighlightedItemChange,
      onInputValueChange,
      onIsPastingChange,
      onItemsFilter,
      onMentionAdd,
      onMentionsChange,
      onOpenChange,
      onValueChange,
      open,
      readonly,
      trigger,
      value: contextValue,
    } = context;
    const inputRef = React.useRef<InputElement>(null);
    const composedRef = useComposedRefs(
      forwardedRef,
      context.inputRef,
      inputRef,
    );

    const getTextWidth = React.useCallback(
      (text: string, input: InputElement) => {
        const style = window.getComputedStyle(input);
        const measureSpan = document.createElement("span");
        measureSpan.style.cssText = `
        position: absolute;
        visibility: hidden;
        white-space: pre;
        font: ${style.font};
        letter-spacing: ${style.letterSpacing};
        text-transform: ${style.textTransform};
      `;
        measureSpan.textContent = text;
        document.body.appendChild(measureSpan);
        const width = measureSpan.offsetWidth;
        document.body.removeChild(measureSpan);
        return width;
      },
      [],
    );

    const createVirtualElement = React.useCallback(
      (element: InputElement, cursorPosition: number) => {
        const virtualElement = {
          getBoundingClientRect() {
            return getTriggerRect(element, cursorPosition);
          },
          getClientRects() {
            const rect = this.getBoundingClientRect();
            const rects = [rect];
            Object.defineProperty(rects, "item", {
              value: function (index: number) {
                return this[index];
              },
            });
            return rects;
          },
        };

        context.onVirtualAnchorChange(virtualElement);
      },
      [context],
    );

    const onMentionUpdate = React.useCallback(
      (
        element: InputElement,
        selectionStart: number | null = null,
        currentMentions: Mention[] = mentions,
      ) => {
        if (disabled || readonly) return false;

        const currentPosition = selectionStart ?? element.selectionStart;
        if (currentPosition === null) return false;

        const value = element.value;
        const lastTriggerIndex = value.lastIndexOf(trigger, currentPosition);

        if (lastTriggerIndex === -1) {
          if (open) {
            onOpenChange(false);
            onHighlightedItemChange(null);
            setFilterSearch(filterStore, "");
          }
          return false;
        }

        const isPartOfExistingMention = currentMentions.some(
          (mention) =>
            mention.start <= lastTriggerIndex && mention.end > lastTriggerIndex,
        );

        if (isPartOfExistingMention) {
          if (open) {
            onOpenChange(false);
            onHighlightedItemChange(null);
            setFilterSearch(filterStore, "");
          }
          return false;
        }

        // A trigger inside a word, like `user@domain`, doesn't start a mention.
        function getIsTriggerPartOfText() {
          const textBeforeTrigger = value.slice(0, lastTriggerIndex);
          const hasTextBeforeTrigger = /\S/.test(textBeforeTrigger);

          if (!hasTextBeforeTrigger) return false;

          const lastCharBeforeTrigger = textBeforeTrigger.slice(-1);
          return (
            lastCharBeforeTrigger !== " " && lastCharBeforeTrigger !== "\n"
          );
        }

        if (getIsTriggerPartOfText()) {
          if (open) {
            onOpenChange(false);
            onHighlightedItemChange(null);
            setFilterSearch(filterStore, "");
          }
          return false;
        }

        const textAfterTrigger = value.slice(
          lastTriggerIndex + 1,
          currentPosition,
        );
        const isValidMention = !textAfterTrigger.includes(" ");
        const isCursorAfterTrigger = currentPosition > lastTriggerIndex;
        const isImmediatelyAfterTrigger =
          currentPosition === lastTriggerIndex + 1;

        const textAfterCursor = value.slice(currentPosition);
        const firstCharAfterCursor = textAfterCursor[0];
        const isTextAfterCursorSeparated =
          !firstCharAfterCursor ||
          firstCharAfterCursor === " " ||
          firstCharAfterCursor === "\n" ||
          firstCharAfterCursor === trigger;
        const isTextAfterCursorPartOfMention = currentMentions.some(
          (mention) =>
            currentPosition >= mention.start && currentPosition < mention.end,
        );
        const hasInterferingText =
          textAfterCursor.length > 0 &&
          !isTextAfterCursorSeparated &&
          !isTextAfterCursorPartOfMention;

        if (hasInterferingText) {
          if (open) {
            onOpenChange(false);
            onHighlightedItemChange(null);
            setFilterSearch(filterStore, "");
          }
          return false;
        }

        if (
          isValidMention &&
          (isCursorAfterTrigger || isImmediatelyAfterTrigger)
        ) {
          createVirtualElement(element, lastTriggerIndex);
          onOpenChange(true);
          setFilterSearch(
            filterStore,
            isImmediatelyAfterTrigger ? "" : textAfterTrigger,
          );
          onItemsFilter();
          return true;
        }

        if (open) {
          onOpenChange(false);
          onHighlightedItemChange(null);
          setFilterSearch(filterStore, "");
        }
        return false;
      },
      [
        open,
        onOpenChange,
        trigger,
        createVirtualElement,
        filterStore,
        onItemsFilter,
        onHighlightedItemChange,
        disabled,
        readonly,
        mentions,
      ],
    );

    const onInputEdit = React.useCallback(
      (input: InputElement) => {
        const newValue = input.value;
        const cursorPosition =
          input.selectionEnd ?? input.selectionStart ?? newValue.length;
        const prevValue = inputValue;
        let nextMentions = mentions;

        if (newValue !== prevValue) {
          const { start, end, delta } = getEditRange(
            prevValue,
            newValue,
            cursorPosition,
          );
          const synced = syncMentionsForEdit(mentions, start, end, delta);
          nextMentions = synced.mentions;
          onMentionsChange(nextMentions);

          if (synced.removed.length > 0) {
            onValueChange?.(removeMentionValues(contextValue, synced.removed));
          }
        }

        onInputValueChange?.(newValue);
        onMentionUpdate(input, null, nextMentions);
      },
      [
        contextValue,
        onInputValueChange,
        inputValue,
        mentions,
        onMentionsChange,
        onMentionUpdate,
        onValueChange,
      ],
    );

    const onClick = React.useCallback(
      (event: React.MouseEvent<InputElement>) => {
        onMentionUpdate(event.currentTarget);
      },
      [onMentionUpdate],
    );

    const onFocus = React.useCallback(
      (event: React.FocusEvent<InputElement>) => {
        onMentionUpdate(event.currentTarget);
      },
      [onMentionUpdate],
    );

    const onKeyDown = React.useCallback(
      (event: React.KeyboardEvent<InputElement>) => {
        const input = event.currentTarget;
        const cursorPosition = input.selectionStart ?? 0;
        const selectionEnd = input.selectionEnd ?? cursorPosition;
        const hasSelection = cursorPosition !== selectionEnd;

        if (
          (event.key === "ArrowLeft" || event.key === "ArrowRight") &&
          !hasSelection &&
          !event.shiftKey // Don't override shift + arrow selection.
        ) {
          const isCtrlOrCmd = event.metaKey || event.ctrlKey;
          const isLeftArrow = event.key === "ArrowLeft";

          const adjacentMention = mentions.find((m) => {
            if (isLeftArrow) {
              const textBetween = input.value.slice(m.end, cursorPosition);
              const isOnlySpaces = /^\s*$/.test(textBetween);

              if (isCtrlOrCmd) {
                return (
                  cursorPosition > m.start &&
                  (cursorPosition === m.end ||
                    (cursorPosition > m.end && isOnlySpaces))
                );
              }

              return (
                cursorPosition === m.end ||
                (cursorPosition > m.end &&
                  cursorPosition <= m.end + 1 &&
                  isOnlySpaces)
              );
            }

            const textBetween = input.value.slice(cursorPosition, m.start);
            const isOnlySpaces = /^\s*$/.test(textBetween);

            if (isCtrlOrCmd) {
              return (
                (cursorPosition >= m.start && cursorPosition < m.end) ||
                (cursorPosition < m.start && isOnlySpaces)
              );
            }

            return (
              cursorPosition === m.start ||
              (cursorPosition < m.start &&
                cursorPosition >= m.start - 1 &&
                isOnlySpaces)
            );
          });

          if (adjacentMention) {
            event.preventDefault();
            const newPosition = isCtrlOrCmd
              ? isLeftArrow
                ? adjacentMention.start
                : adjacentMention.end
              : isLeftArrow
                ? cursorPosition > adjacentMention.end
                  ? adjacentMention.end
                  : adjacentMention.start
                : cursorPosition < adjacentMention.start
                  ? adjacentMention.start
                  : adjacentMention.end;
            input.setSelectionRange(newPosition, newPosition);
            return;
          }

          // If Ctrl/Cmd is pressed but no mention found, let the browser handle word navigation.
          if (isCtrlOrCmd) return;
        }

        if (
          (event.key === "Backspace" || event.key === "Delete") &&
          hasSelection &&
          !disabled &&
          !readonly &&
          !event.nativeEvent.isComposing
        ) {
          const touchedMentions = mentions.filter(
            (m) => m.end > cursorPosition && m.start < selectionEnd,
          );

          if (touchedMentions.length > 0) {
            event.preventDefault();

            const deleteStart = Math.min(
              cursorPosition,
              ...touchedMentions.map((m) => m.start),
            );
            const deleteEnd = Math.max(
              selectionEnd,
              ...touchedMentions.map((m) => m.end),
            );
            const newValue =
              input.value.slice(0, deleteStart) + input.value.slice(deleteEnd);

            const { mentions: nextMentions, removed } = syncMentionsForEdit(
              mentions,
              deleteStart,
              deleteEnd,
              -(deleteEnd - deleteStart),
            );

            input.value = newValue;
            onInputValueChange?.(newValue);
            onMentionsChange(nextMentions);
            onValueChange?.(removeMentionValues(contextValue, removed));

            input.setSelectionRange(deleteStart, deleteStart);
            onMentionUpdate(input, deleteStart, nextMentions);
            return;
          }
        }

        if (
          event.key === "Delete" &&
          !open &&
          !hasSelection &&
          !disabled &&
          !readonly &&
          !event.nativeEvent.isComposing
        ) {
          const mentionAtCursor = mentions.find(
            (m) => cursorPosition >= m.start && cursorPosition < m.end,
          );

          if (mentionAtCursor) {
            event.preventDefault();
            const hasTrailingSpace = input.value[mentionAtCursor.end] === " ";
            const deleteStart = mentionAtCursor.start;
            const deleteEnd = mentionAtCursor.end + (hasTrailingSpace ? 1 : 0);
            const newValue =
              input.value.slice(0, deleteStart) + input.value.slice(deleteEnd);

            input.value = newValue;
            onInputValueChange?.(newValue);

            const { mentions: nextMentions, removed } = syncMentionsForEdit(
              mentions,
              deleteStart,
              deleteEnd,
              -(deleteEnd - deleteStart),
            );
            onMentionsChange(nextMentions);
            onValueChange?.(removeMentionValues(contextValue, removed));

            input.setSelectionRange(deleteStart, deleteStart);
            return;
          }
        }

        if (
          event.key === "Backspace" &&
          !open &&
          !hasSelection &&
          !disabled &&
          !readonly &&
          !event.nativeEvent.isComposing
        ) {
          const isCtrlOrCmd = event.metaKey || event.ctrlKey;

          const mentionBeforeCursor = mentions.find((m) => {
            if (!isCtrlOrCmd) {
              return (
                cursorPosition === m.end ||
                (cursorPosition === m.end + 1 && input.value[m.end] === " ") ||
                (cursorPosition > m.start && cursorPosition <= m.end) // Mobile keyboards can leave the cursor inside a mention.
              );
            }

            const textBetween = input.value.slice(m.end, cursorPosition);
            return m.end <= cursorPosition && /^\s*$/.test(textBetween);
          });

          if (mentionBeforeCursor) {
            const hasTrailingSpace =
              input.value[mentionBeforeCursor.end] === " ";

            const isCursorInsideMention =
              cursorPosition > mentionBeforeCursor.start &&
              cursorPosition <= mentionBeforeCursor.end;

            if (isCursorInsideMention || isCtrlOrCmd) {
              event.preventDefault();
              const deleteStart = mentionBeforeCursor.start;
              const deleteEnd =
                mentionBeforeCursor.end + (hasTrailingSpace ? 1 : 0);
              const newValue =
                input.value.slice(0, deleteStart) +
                input.value.slice(deleteEnd);

              input.value = newValue;
              onInputValueChange?.(newValue);

              const { mentions: nextMentions, removed } = syncMentionsForEdit(
                mentions,
                deleteStart,
                deleteEnd,
                -(deleteEnd - deleteStart),
              );
              onMentionsChange(nextMentions);
              onValueChange?.(removeMentionValues(contextValue, removed));

              input.setSelectionRange(deleteStart, deleteStart);
              return;
            }

            if (
              hasTrailingSpace &&
              cursorPosition === mentionBeforeCursor.end + 1 &&
              !isCtrlOrCmd
            ) {
              event.preventDefault();
              const deleteStart = mentionBeforeCursor.end;
              const deleteEnd = mentionBeforeCursor.end + 1;
              const newValue =
                input.value.slice(0, deleteStart) +
                input.value.slice(deleteEnd);

              input.value = newValue;
              onInputValueChange?.(newValue);
              onMentionsChange(
                syncMentionsForEdit(mentions, deleteStart, deleteEnd, -1)
                  .mentions,
              );
              input.setSelectionRange(deleteStart, deleteStart);
              return;
            }
          }
        }

        if (!open) return;

        const isNavigationKey = [
          "ArrowDown",
          "ArrowUp",
          "Enter",
          "Escape",
          "Tab",
          "Home",
          "End",
        ].includes(event.key);

        if (isNavigationKey && event.key !== "Tab") {
          event.preventDefault();
        }

        function onMenuClose() {
          onOpenChange(false);
          onHighlightedItemChange(null);
          setFilterSearch(filterStore, "");
        }

        function onItemSelect() {
          if (disabled || readonly || !highlightedItem) return;
          const value = highlightedItem.value;
          if (!value) return;

          const lastTriggerIndex = input.value.lastIndexOf(
            trigger,
            cursorPosition,
          );

          if (lastTriggerIndex !== -1) {
            onMentionAdd(value, lastTriggerIndex);
          }
        }

        switch (event.key) {
          case "Enter": {
            if (!highlightedItem) {
              onMenuClose();
              return;
            }
            event.preventDefault();
            onItemSelect();
            break;
          }
          case "Tab": {
            if (modal) {
              event.preventDefault();
              onItemSelect();
              return;
            }
            onMenuClose();
            break;
          }
          case "ArrowDown": {
            if (readonly) return;
            onHighlightMove(highlightedItem ? "next" : "first");
            break;
          }
          case "ArrowUp": {
            if (readonly) return;
            onHighlightMove(highlightedItem ? "prev" : "last");
            break;
          }
          case "Home": {
            if (event.metaKey || event.ctrlKey) return;
            if (readonly) return;
            event.preventDefault();
            onHighlightMove("first");
            break;
          }
          case "End": {
            if (event.metaKey || event.ctrlKey) return;
            if (readonly) return;
            event.preventDefault();
            onHighlightMove("last");
            break;
          }
          case "Escape": {
            onMenuClose();
            break;
          }
        }
      },
      [
        open,
        onOpenChange,
        contextValue,
        onValueChange,
        onInputValueChange,
        trigger,
        highlightedItem,
        onHighlightedItemChange,
        onHighlightMove,
        filterStore,
        mentions,
        onMentionAdd,
        onMentionsChange,
        onMentionUpdate,
        disabled,
        readonly,
        modal,
      ],
    );

    // Mobile keyboards report deletions through `beforeinput` rather than `keydown`.
    const onBeforeInput = React.useCallback(
      (event: React.FormEvent<InputElement> & { inputType?: string }) => {
        if (disabled || readonly) return;
        const input = event.currentTarget;
        const cursorPosition = input.selectionStart ?? 0;
        const selectionEnd = input.selectionEnd ?? cursorPosition;

        if (
          event.inputType === "deleteContentBackward" &&
          cursorPosition === selectionEnd
        ) {
          const mentionAtCursor = mentions.find(
            (m) => cursorPosition > m.start && cursorPosition <= m.end,
          );

          if (mentionAtCursor) {
            event.preventDefault();
            const hasTrailingSpace = input.value[mentionAtCursor.end] === " ";
            const deleteStart = mentionAtCursor.start;
            const deleteEnd = mentionAtCursor.end + (hasTrailingSpace ? 1 : 0);

            const newValue =
              input.value.slice(0, deleteStart) + input.value.slice(deleteEnd);

            input.value = newValue;
            onInputValueChange?.(newValue);

            const { mentions: nextMentions, removed } = syncMentionsForEdit(
              mentions,
              deleteStart,
              deleteEnd,
              -(deleteEnd - deleteStart),
            );
            onMentionsChange(nextMentions);
            onValueChange?.(removeMentionValues(contextValue, removed));

            input.setSelectionRange(deleteStart, deleteStart);
          }
        }
      },
      [
        disabled,
        readonly,
        mentions,
        contextValue,
        onValueChange,
        onInputValueChange,
        onMentionsChange,
      ],
    );

    const onSelect = React.useCallback(() => {
      if (context.disabled || context.readonly) return;
      const inputElement = context.inputRef.current;
      if (!inputElement) return;
      onMentionUpdate(inputElement);
    }, [context.disabled, context.readonly, context.inputRef, onMentionUpdate]);

    const onPointerDown = React.useCallback(
      (event: React.PointerEvent<InputElement>) => {
        if (context.disabled || context.readonly) return;
        const input = event.currentTarget;

        const rect = input.getBoundingClientRect();
        const style = window.getComputedStyle(input);
        const paddingLeft = Number.parseFloat(style.paddingLeft);
        const clickX = event.clientX - rect.left - paddingLeft;

        const textWidth = getTextWidth(
          input.value.slice(0, input.value.length),
          input,
        );
        const charWidth = textWidth / input.value.length;
        const approximateClickPosition = Math.round(clickX / charWidth);

        const clickedMention = context.mentions.find(
          (mention) =>
            approximateClickPosition >= mention.start &&
            approximateClickPosition < mention.end,
        );

        if (clickedMention) {
          event.preventDefault();
          requestAnimationFrame(() => {
            input.setSelectionRange(clickedMention.end, clickedMention.end);
          });
        }
      },
      [context.disabled, context.readonly, context.mentions, getTextWidth],
    );

    const onPaste = React.useCallback(
      (event: React.ClipboardEvent<InputElement>) => {
        if (disabled || readonly) return;

        const inputElement = event.currentTarget;
        const pastedText = event.clipboardData.getData("text");
        const cursorPosition = inputElement.selectionStart ?? 0;
        const selectionEnd = inputElement.selectionEnd ?? cursorPosition;

        const triggerIndex = pastedText.indexOf(trigger);
        if (triggerIndex === -1) return;

        event.preventDefault();

        const parts = pastedText.split(trigger);

        let newText = "";

        if (parts[0]) {
          newText += parts[0];
        }

        function normalizeWithGaps(str: string) {
          if (!str) return "";
          if (typeof str !== "string") return "";

          let normalized: string;
          try {
            normalized = str
              .toLowerCase()
              .normalize("NFC")
              .replace(UNWANTED_CHARS, " ")
              .replace(SEPARATORS_PATTERN, " ")
              .trim()
              .replace(/\s+/g, "");
          } catch {
            normalized = str
              .toLowerCase()
              .normalize("NFC")
              .replace(/[^a-z0-9\s]/g, " ")
              .trim()
              .replace(/\s+/g, "");
          }

          return normalized;
        }

        requestAnimationFrame(async () => {
          onIsPastingChange(true);
          onOpenChange(true);

          // Waits a frame for the items to mount, otherwise they're empty.
          await new Promise((resolve) => requestAnimationFrame(resolve));

          const items = getEnabledItems();
          const newMentions: Mention[] = [];

          const trailingSpaces = pastedText.match(/\s+$/)?.[0] ?? "";

          for (let i = 1; i < parts.length; i++) {
            const part = parts[i];
            if (!part) continue;

            const words = part.split(/(\s+)/);
            let mentionText = "";
            let spaces = "";
            let remainingText = "";
            let foundValidMention = false;

            for (let wordCount = words.length; wordCount > 0; wordCount--) {
              const candidateWords = words
                .slice(0, wordCount)
                .filter((_, index) => index % 2 === 0); // The capturing split puts spaces at odd indexes.

              const candidateText = candidateWords.join(" ").trim();
              if (!candidateText) continue;

              const mentionItem = items.find(
                (item) =>
                  normalizeWithGaps(item.value) ===
                  normalizeWithGaps(candidateText),
              );

              if (mentionItem) {
                mentionText = candidateText;
                const usedWordCount = candidateWords.length;
                const usedSegments = usedWordCount * 2 - 1;

                const nextSegmentIndex = usedSegments;
                const nextSegment = words[nextSegmentIndex];
                const afterNextSegment = words[nextSegmentIndex + 1];

                if (nextSegment?.match(/^\s+/) && afterNextSegment) {
                  spaces = nextSegment;
                  remainingText = words.slice(nextSegmentIndex + 1).join("");
                } else {
                  spaces = "";
                  remainingText = words.slice(nextSegmentIndex).join("");
                }

                foundValidMention = true;
                break;
              }
            }

            const mentionStartPosition = cursorPosition + newText.length;

            if (foundValidMention) {
              const mentionItem = items.find(
                (item) =>
                  normalizeWithGaps(item.value) ===
                  normalizeWithGaps(mentionText),
              );

              if (mentionItem) {
                const mentionLabel = `${trigger}${mentionItem.label}`;
                const shouldAddTrailingSpaces =
                  i === parts.length - 1 && !remainingText;
                newText +=
                  mentionLabel +
                  spaces +
                  remainingText +
                  (shouldAddTrailingSpaces ? trailingSpaces : "");

                newMentions.push({
                  value: mentionItem.value,
                  start: mentionStartPosition,
                  end: mentionStartPosition + mentionLabel.length,
                });
              }
            } else {
              const firstWord = words[0] ?? "";
              const spaceSegment = words[1] ?? "";
              spaces = spaceSegment?.match(/^\s+/) ? spaceSegment : "";
              remainingText = words.slice(2).join("");
              const shouldAddTrailingSpaces = i === parts.length - 1;
              newText += `${trigger}${firstWord}${spaces}${remainingText}${shouldAddTrailingSpaces ? trailingSpaces : ""}`;
            }
          }

          const finalValue =
            inputElement.value.slice(0, cursorPosition) +
            newText +
            inputElement.value.slice(selectionEnd);

          const delta = newText.length - (selectionEnd - cursorPosition);
          const { mentions: nextMentions, removed } = syncMentionsForEdit(
            mentions,
            cursorPosition,
            selectionEnd,
            delta,
            newMentions,
          );

          inputElement.value = finalValue;
          onInputValueChange(finalValue);
          onMentionsChange(nextMentions);

          if (removed.length > 0 || newMentions.length > 0) {
            onValueChange([
              ...removeMentionValues(contextValue, removed),
              ...newMentions.map((mention) => mention.value),
            ]);
          }

          const newCursorPosition = cursorPosition + newText.length;
          inputElement.setSelectionRange(newCursorPosition, newCursorPosition);

          onIsPastingChange(false);
          onOpenChange(false);
        });
      },
      [
        trigger,
        onOpenChange,
        onInputValueChange,
        contextValue,
        onValueChange,
        getEnabledItems,
        mentions,
        onMentionsChange,
        onIsPastingChange,
        disabled,
        readonly,
      ],
    );

    const [initialInputValue] = React.useState(inputValue);
    const prevInputValueRef = React.useRef("");

    const onRefClear = useCallbackRef(onInputEdit);

    useIsomorphicLayoutEffect(() => {
      const input = inputRef.current;
      if (!input) return;

      // Assigning value through a ref fires no input event. Preserve React's value tracker.
      const descriptor = Object.getOwnPropertyDescriptor(input, "value");
      const setValue = descriptor?.set;
      if (!descriptor?.configurable || !setValue) return;

      let frame: number | undefined;
      Object.defineProperty(input, "value", {
        ...descriptor,
        set(value: string) {
          setValue.call(input, value);
          if (input.value || frame !== undefined) return;

          frame = requestAnimationFrame(() => {
            frame = undefined;
            if (!input.value && prevInputValueRef.current) onRefClear(input);
          });
        },
      });

      return () => {
        if (frame !== undefined) cancelAnimationFrame(frame);
        Object.defineProperty(input, "value", descriptor);
      };
    }, [onRefClear]);

    useIsomorphicLayoutEffect(() => {
      const prevInputValue = prevInputValueRef.current;
      if (prevInputValue === inputValue) return;
      prevInputValueRef.current = inputValue;

      const input = inputRef.current;
      if (!input || input.value === inputValue) return;

      const { start, end, delta } = getEditRange(
        prevInputValue,
        inputValue,
        inputValue.length,
      );
      const synced = syncMentionsForEdit(mentions, start, end, delta);
      input.value = inputValue;

      if (synced.removed.length === 0) return;

      onMentionsChange(synced.mentions);
      const nextValue = removeMentionValues(contextValue, synced.removed);
      if (nextValue.length !== contextValue.length) {
        onValueChange?.(nextValue);
      }
    }, [inputValue, mentions, onMentionsChange, contextValue, onValueChange]);

    return (
      <div style={{ position: "relative" }}>
        <MentionHighlighter />
        <Primitive.input
          role="combobox"
          id={context.inputId}
          autoComplete="off"
          aria-expanded={context.open}
          aria-controls={context.listId}
          aria-labelledby={context.labelId}
          aria-autocomplete="list"
          aria-activedescendant={context.highlightedItem?.ref.current?.id}
          aria-disabled={context.disabled}
          aria-readonly={context.readonly}
          disabled={context.disabled}
          readOnly={context.readonly}
          dir={context.dir}
          defaultValue={initialInputValue}
          {...props}
          ref={composedRef}
          onBeforeInput={composeEventHandlers(
            props.onBeforeInput,
            onBeforeInput,
          )}
          onChange={composeEventHandlers(props.onChange, (event) => {
            if (!disabled && !readonly) onInputEdit(event.currentTarget);
          })}
          onClick={composeEventHandlers(props.onClick, onClick)}
          onFocus={composeEventHandlers(props.onFocus, onFocus)}
          onKeyDown={composeEventHandlers(props.onKeyDown, onKeyDown)}
          onPaste={composeEventHandlers(props.onPaste, onPaste)}
          onPointerDown={composeEventHandlers(
            props.onPointerDown,
            onPointerDown,
          )}
          onSelect={composeEventHandlers(props.onSelect, onSelect)}
        />
      </div>
    );
  },
);

MentionInput.displayName = INPUT_NAME;

const Input = MentionInput;

export { Input, MentionInput };
export type { InputElement, MentionInputProps };
