import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { researchFeed } from "@/lib/research-feed"

export const metadata: Metadata = {
  title: "Research",
  description:
    "Hand-kept papers and news on lithium dendrite growth. Each title and link is copied from its source.",
}

function sourceId(url: string) {
  const doi = url.match(/doi\.org\/(.+)$/)?.[1]
  if (doi) return `doi:${doi}`
  return new URL(url).host
}

export default function ResearchPage() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-background font-sans">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-130 bg-[radial-gradient(60%_60%_at_50%_0%,color-mix(in_srgb,var(--card)_70%,transparent),transparent_70%)] dark:bg-[radial-gradient(60%_60%_at_50%_0%,color-mix(in_srgb,var(--brand)_8%,transparent),transparent_70%)]"
      />

      <main
        id="main-content"
        className="relative mx-auto max-w-3xl px-4 pt-28 pb-24 sm:px-6"
      >
        <header className="max-w-2xl space-y-5">
          <p className="text-xs font-semibold tracking-[0.18em] text-brand uppercase">
            Sources
          </p>
          <h1 className="font-heading text-4xl font-bold tracking-tight text-balance text-foreground sm:text-5xl">
            Research feed
          </h1>
          <p className="text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
            Papers and news on lithium dendrite growth. Each title, author list,
            and link is copied from the publisher record or the news page. This
            page does not summarize the sources.
          </p>
        </header>

        <ol className="mt-12 space-y-3">
          {researchFeed.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-border/70 bg-background/60 p-5"
            >
              <div className="flex gap-4">
                <span className="mt-0.5 w-24 shrink-0 font-mono text-xs font-medium text-brand/80">
                  {item.publishedLabel}
                </span>
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                    {item.kind === "paper" ? "Paper" : "News"}
                  </p>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-[15px] leading-snug font-semibold text-pretty text-foreground decoration-brand/40 underline-offset-4 hover:underline"
                  >
                    {item.title}
                  </a>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {item.authors ? (
                      <>
                        {item.authors}
                        <span aria-hidden className="mx-1.5 opacity-40">
                          ·
                        </span>
                      </>
                    ) : null}
                    <span className="italic">{item.venue}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1 rounded-full bg-brand/10 px-3 text-xs font-medium text-brand transition-colors hover:bg-brand hover:text-brand-foreground"
                    >
                      {item.kind === "paper" ? "Read paper" : "Read article"}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                    <span className="truncate font-mono text-[11px] text-muted-foreground/60">
                      {sourceId(item.url)}
                    </span>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-8 text-sm leading-relaxed text-muted-foreground">
          More papers, grouped by technique, are on the{" "}
          <Link
            href="/references"
            className="font-medium text-brand hover:underline"
          >
            references
          </Link>{" "}
          page. Some papers are behind a paywall.
        </p>
      </main>
    </div>
  )
}
