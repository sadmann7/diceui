"use client";

import { Badge } from "@/registry/bases/ui-sdk/ui/badge";
import { BadgeOverflow } from "@/registry/bases/ui-sdk/ui/badge-overflow";

const technologies = [
  "React",
  "TypeScript",
  "Next.js",
  "Tailwind CSS",
  "Shadcn UI",
  "Radix UI",
  "Zustand",
  "React Query",
  "Prisma",
  "PostgreSQL",
  "Docker",
  "Kubernetes",
  "AWS",
  "Vercel",
  "GitHub Actions",
];

export default function BadgeOverflowMultilineDemo() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-medium">Single Line (default)</h3>
        <div className="w-64 rounded-md border p-3">
          <BadgeOverflow
            items={technologies}
            renderBadge={(_, label) => (
              <Badge variant="secondary">{label}</Badge>
            )}
          />
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-medium">Two Lines</h3>
        <div className="w-64 rounded-md border p-3">
          <BadgeOverflow
            items={technologies}
            lineCount={2}
            renderBadge={(_, label) => <Badge variant="outline">{label}</Badge>}
          />
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-medium">Three Lines</h3>
        <div className="w-64 rounded-md border p-3">
          <BadgeOverflow
            items={technologies}
            lineCount={3}
            renderBadge={(_, label) => <Badge variant="default">{label}</Badge>}
          />
        </div>
      </div>
    </div>
  );
}
