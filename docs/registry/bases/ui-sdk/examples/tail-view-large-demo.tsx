"use client";

import * as React from "react";

import { Button } from "@/registry/bases/ui-sdk/ui/button";
import {
  TailView,
  TailViewContent,
  TailViewEmpty,
  TailViewFilter,
  TailViewJump,
  TailViewLine,
  TailViewLineNumber,
  TailViewLines,
  TailViewLineText,
  TailViewStatus,
  TailViewToolbar,
} from "@/registry/bases/ui-sdk/ui/tail-view";

const MAX_LINES = 100_000;

const packages = ["core", "docs", "editor", "icons", "registry", "table"];
const steps = ["compiled", "checked types in", "bundled", "copied assets for"];

function getLine(number: number) {
  const name = packages[number % packages.length];
  const step = steps[Math.floor(number / packages.length) % steps.length];
  return `[${name}] ${step} src/module-${number}.ts in ${(number * 7) % 90}ms`;
}

function getLines(firstLineNumber: number, count: number) {
  return Array.from({ length: count }, (_, index) =>
    getLine(firstLineNumber + index),
  );
}

export default function TailViewLargeDemo() {
  const [isRunning, setIsRunning] = React.useState(false);
  const [log, setLog] = React.useState(() => ({
    firstLineNumber: 1,
    lines: getLines(1, MAX_LINES),
  }));

  React.useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setLog(({ firstLineNumber, lines }) => {
        const newLines = getLines(firstLineNumber + lines.length, 5);
        return {
          firstLineNumber: firstLineNumber + newLines.length,
          lines: [...lines.slice(newLines.length), ...newLines],
        };
      });
    }, 50);
    return () => clearInterval(timer);
  }, [isRunning]);

  return (
    <TailView lines={log.lines} firstLineNumber={log.firstLineNumber}>
      <TailViewToolbar>
        <TailViewFilter />
        <TailViewStatus />
        <Button
          variant="outline"
          size="sm"
          className="ms-auto"
          onClick={() => setIsRunning(!isRunning)}
        >
          {isRunning ? "Stop the build" : "Start the build"}
        </Button>
      </TailViewToolbar>
      <TailViewContent>
        <TailViewLines aria-label="Build log">
          {(line) => (
            <TailViewLine>
              <TailViewLineNumber className="min-w-[7ch]" />
              <TailViewLineText>{line}</TailViewLineText>
            </TailViewLine>
          )}
        </TailViewLines>
        <TailViewEmpty />
        <TailViewJump />
      </TailViewContent>
    </TailView>
  );
}
