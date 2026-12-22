"use client";

import * as React from "react";

import {
  TailView,
  TailViewAnnouncer,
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

interface LogLine {
  time: string;
  level: "info" | "warn" | "error";
  text: string;
}

const messages: Omit<LogLine, "time">[] = [
  { level: "info", text: "GET /api/orders 200 in 42ms" },
  { level: "info", text: "GET /api/orders/1042 200 in 18ms" },
  { level: "info", text: "cache hit orders:recent" },
  { level: "info", text: "POST /api/checkout 201 in 131ms" },
  { level: "warn", text: "slow query: select * from orders took 812ms" },
  { level: "info", text: "GET /api/customers 200 in 37ms" },
  { level: "info", text: "worker 3 picked up job send-receipt" },
  { level: "info", text: "GET /health 200 in 1ms" },
  { level: "info", text: "job send-receipt finished in 240ms" },
  { level: "error", text: "POST /api/refunds 500: payment provider timed out" },
  { level: "info", text: "retrying refund in 5s" },
];

const startTime = Date.UTC(2026, 0, 1, 9);

function getLine(index: number): LogLine {
  const message = messages[index % messages.length] as LogLine;
  const time = new Date(startTime + index * 700).toISOString().slice(11, 19);
  return { ...message, time };
}

export default function TailViewDemo() {
  const [lines, setLines] = React.useState(() =>
    Array.from({ length: 200 }, (_, index) => getLine(index)),
  );

  React.useEffect(() => {
    const timer = setInterval(() => {
      setLines((lines) => [...lines, getLine(lines.length)]);
    }, 700);
    return () => clearInterval(timer);
  }, []);

  return (
    <TailView
      lines={lines}
      getLineText={(line) => `${line.level} ${line.text}`}
    >
      <TailViewToolbar>
        <TailViewFilter />
        <TailViewStatus />
      </TailViewToolbar>
      <TailViewContent>
        <TailViewLines<LogLine> aria-label="Server log">
          {(line) => (
            <TailViewLine
              className={
                line.level === "error" ? "text-destructive" : undefined
              }
            >
              <TailViewLineNumber />
              <span className="whitespace-pre">
                <span className="text-muted-foreground">{line.time} </span>
                <TailViewLineText>{line.level.padEnd(6)}</TailViewLineText>
                <TailViewLineText>{line.text}</TailViewLineText>
              </span>
            </TailViewLine>
          )}
        </TailViewLines>
        <TailViewEmpty />
        <TailViewJump />
      </TailViewContent>
      <TailViewAnnouncer<LogLine>
        getMessage={(newLines) =>
          newLines.filter((line) => line.level === "error").at(-1)?.text
        }
      />
    </TailView>
  );
}
