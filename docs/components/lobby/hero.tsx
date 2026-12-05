import { ArrowRight, LayoutGrid } from "lucide-react";
import Link from "next/link";

import { KanbanWindow } from "@/components/lobby/kanban-window";
import { SITE_DESCRIPTION } from "@/lib/site";
import { cn } from "@/lib/utils";
import { ClientOnly } from "@/registry/bases/base/components/client-only";
import { Button } from "@/styles/radix-nova/ui/button";

const FADE_UP_CLASS_NAME =
  "animate-fade-up opacity-0 motion-reduce:animate-none motion-reduce:opacity-100";

export function Hero() {
  return (
    <section className="overflow-hidden">
      <div className="mx-auto flex max-w-312 flex-col items-center gap-16 px-6 pt-16 pb-18 md:pt-24">
        <div className="flex flex-col items-center text-center">
          <Link
            href="/docs/components/base/query-builder"
            className={cn(
              FADE_UP_CLASS_NAME,
              "group flex items-center gap-2 rounded-full border bg-card py-1 ps-1 pe-3 text-[13px] whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
            )}
          >
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
              New
            </span>
            <span>Query Builder and Presentation</span>
            <ArrowRight className="size-3.25 text-muted-foreground/70 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
          </Link>
          <h1
            className={cn(
              FADE_UP_CLASS_NAME,
              "pt-7 text-[40px] leading-[1.06] font-semibold tracking-[-0.04em] [animation-delay:60ms] sm:text-5xl md:text-[66px]",
            )}
          >
            Composable components
            <br />
            <span className="text-muted-foreground">for shadcn/ui</span>
          </h1>
          <p
            className={cn(
              FADE_UP_CLASS_NAME,
              "max-w-150 pt-6 text-base leading-[1.55] text-muted-foreground [animation-delay:120ms] md:text-lg",
            )}
          >
            {SITE_DESCRIPTION}
          </p>
          <div
            className={cn(
              FADE_UP_CLASS_NAME,
              "flex flex-wrap justify-center gap-2.5 pt-8 [animation-delay:180ms]",
            )}
          >
            <Button size="lg" asChild>
              <Link href="/docs">
                Get started
                <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/docs/components">
                <LayoutGrid data-icon="inline-start" />
                View components
              </Link>
            </Button>
          </div>
        </div>
        <ClientOnly fallback={<div className="h-[480px] w-full" />}>
          <div
            className={cn(FADE_UP_CLASS_NAME, "w-full [animation-delay:240ms]")}
          >
            <KanbanWindow />
          </div>
        </ClientOnly>
      </div>
    </section>
  );
}
