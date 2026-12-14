import type { Mention } from "./mention-root";

interface EditRange {
  start: number;
  end: number;
  delta: number;
}

function getEditRange(
  prevValue: string,
  nextValue: string,
  cursorPosition: number,
): EditRange {
  const delta = nextValue.length - prevValue.length;

  if (prevValue === nextValue) {
    return { start: cursorPosition, end: cursorPosition, delta: 0 };
  }

  if (delta > 0) {
    const insertStart = cursorPosition - delta;
    if (
      insertStart >= 0 &&
      prevValue.slice(0, insertStart) === nextValue.slice(0, insertStart) &&
      prevValue.slice(insertStart) === nextValue.slice(cursorPosition)
    ) {
      return { start: insertStart, end: insertStart, delta };
    }
  }

  if (delta < 0) {
    const deleteEnd = cursorPosition - delta;
    if (
      cursorPosition >= 0 &&
      deleteEnd <= prevValue.length &&
      prevValue.slice(0, cursorPosition) ===
        nextValue.slice(0, cursorPosition) &&
      prevValue.slice(deleteEnd) === nextValue.slice(cursorPosition)
    ) {
      return { start: cursorPosition, end: deleteEnd, delta };
    }
  }

  const minLength = Math.min(prevValue.length, nextValue.length);
  let prefix = 0;
  while (prefix < minLength && prevValue[prefix] === nextValue[prefix]) {
    prefix++;
  }

  const maxSuffix = minLength - prefix;
  let suffix = 0;
  while (
    suffix < maxSuffix &&
    prevValue[prevValue.length - 1 - suffix] ===
      nextValue[nextValue.length - 1 - suffix]
  ) {
    suffix++;
  }

  return {
    start: prefix,
    end: prevValue.length - suffix,
    delta,
  };
}

function findActiveTrigger(
  text: string,
  triggers: readonly string[],
  mentions: Mention[],
) {
  let active: { trigger: string; start: number; end: number } | null = null;

  for (const trigger of triggers) {
    const start = text.lastIndexOf(trigger);
    if (start === -1) continue;

    const end = start + trigger.length;
    const isBehindMention = mentions.some(
      (mention) => mention.start < text.length && mention.end > start,
    );
    // A trigger inside a word, like `user@domain`, doesn't start a mention.
    const isInWord =
      /\S/.test(text.slice(0, start)) && !/[ \n]/.test(text.charAt(start - 1));
    if (isBehindMention || isInWord) continue;

    if (
      !active ||
      end > active.end ||
      (end === active.end && start < active.start)
    ) {
      active = { trigger, start, end };
    }
  }

  return active;
}

function splitByTrigger(text: string, triggers: readonly string[]) {
  const parts = [{ trigger: "", text: "" }];
  const longestFirst = triggers
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  let index = 0;
  while (index < text.length) {
    const trigger = longestFirst.find((item) => text.startsWith(item, index));
    const part = parts.at(-1);
    if (trigger) {
      parts.push({ trigger, text: "" });
    } else if (part) {
      part.text += text.charAt(index);
    }
    index += trigger?.length ?? 1;
  }

  return parts;
}

function syncMentionsForEdit(
  mentions: Mention[],
  replaceStart: number,
  replaceEnd: number,
  delta: number,
  insertedMentions: Mention[] = [],
): { mentions: Mention[]; removed: Mention[] } {
  if (
    insertedMentions.length === 0 &&
    mentions.every((mention) => mention.end <= replaceStart)
  ) {
    return { mentions, removed: [] };
  }

  const nextMentions: Mention[] = [];
  const removed: Mention[] = [];

  for (const mention of mentions) {
    if (mention.end <= replaceStart) {
      nextMentions.push(mention);
    } else if (mention.start >= replaceEnd) {
      nextMentions.push({
        ...mention,
        start: mention.start + delta,
        end: mention.end + delta,
      });
    } else {
      removed.push(mention);
    }
  }

  if (insertedMentions.length > 0) {
    nextMentions.push(...insertedMentions);
  }

  nextMentions.sort((a, b) => a.start - b.start);

  return { mentions: nextMentions, removed };
}

function removeMentionValues(
  values: string[],
  removedMentions: Mention[],
): string[] {
  const counts = new Map<string, number>();

  for (const mention of removedMentions) {
    counts.set(mention.value, (counts.get(mention.value) ?? 0) + 1);
  }

  return values.filter((value) => {
    const remaining = counts.get(value) ?? 0;
    if (remaining > 0) {
      counts.set(value, remaining - 1);
      return false;
    }
    return true;
  });
}

export {
  findActiveTrigger,
  getEditRange,
  removeMentionValues,
  splitByTrigger,
  syncMentionsForEdit,
};
