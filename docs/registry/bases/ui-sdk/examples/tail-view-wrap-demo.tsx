"use client";

import * as React from "react";

import {
  TailView,
  TailViewContent,
  TailViewJump,
  TailViewLines,
} from "@/registry/bases/ui-sdk/ui/tail-view";

const transcript = [
  "> Find out why the checkout test fails on Fridays.",
  "Reading tests/checkout.spec.ts and the last ten failed runs.",
  "All ten failed after 17:00 UTC, when the delivery estimate moves to the next working day and the page shows two dates instead of one.",
  "The test looks for a single date, so it fails once the estimate crosses a weekend.",
  "$ pnpm test checkout --clock 2026-01-02T18:00:00Z",
  "1 failed: expected one delivery date, found two",
  "Reproduced. Changing the test to read the latest date, and adding a case for a Friday evening order.",
  "$ pnpm test checkout",
  "14 passed",
  "",
];

export default function TailViewWrapDemo() {
  const [lines, setLines] = React.useState(transcript);

  React.useEffect(() => {
    const timer = setInterval(() => {
      setLines((lines) => [
        ...lines,
        transcript[lines.length % transcript.length] ?? "",
      ]);
    }, 1200);
    return () => clearInterval(timer);
  }, []);

  return (
    <TailView lines={lines} className="h-72 max-w-md">
      <TailViewContent>
        <TailViewLines wrap aria-label="Agent transcript" />
        <TailViewJump />
      </TailViewContent>
    </TailView>
  );
}
