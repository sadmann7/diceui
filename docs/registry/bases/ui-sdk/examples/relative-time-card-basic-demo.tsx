"use client";

import * as React from "react";

import { RelativeTimeCard } from "@/registry/bases/ui-sdk/ui/relative-time-card";

export default function RelativeTimeCardBasicDemo() {
  const [now] = React.useState(() => new Date());
  const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  return (
    <div className="flex flex-col gap-4">
      <RelativeTimeCard date={fiveMinutesAgo} />
      <RelativeTimeCard date={oneHourAgo} />
      <RelativeTimeCard date={oneDayAgo} />
    </div>
  );
}
