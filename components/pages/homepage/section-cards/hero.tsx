import { useState } from "react"
import { ArrowDown, ArrowRight, Pause, Play } from "lucide-react"
import { useReducedMotion, motion } from "motion/react"
import DendriteVideos from "./dendrite-videos"
import { Eyebrow } from "../layout-primitives"
import { Highlighter } from "@/components/ui/highlighter"
import Link from "next/link"

const HERO_MASK =
  "linear-gradient(to bottom, white 0%, white 70%, transparent 100%), linear-gradient(to left, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.7) 40%, rgba(255,255,255,0.3) 100%)"

export default function Hero() {
  const reduced = useReducedMotion()
  const [userPaused, setUserPaused] = useState<boolean | null>(null)
  const videoPaused = userPaused ?? Boolean(reduced)

  const rise = (delay: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.55,
            delay,
            ease: [0.23, 1, 0.32, 1] as const,
          },
        }

  return (
    <header className="relative h-svh min-h-160 w-full max-w-screen overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          maskImage: HERO_MASK,
          maskComposite: "intersect",
          WebkitMaskImage: HERO_MASK,
          WebkitMaskComposite: "source-in",
        }}
      >
        <DendriteVideos paused={videoPaused} />
      </div>
      {/* soft wash so text always maintains high contrast over the video */}
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-r from-background via-background/75 to-transparent"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-b from-transparent to-background"
      />

      <div className="relative z-10 flex h-full items-center px-6 pt-20 sm:px-20">
        <div className="flex max-w-3xl flex-col gap-6">
          <motion.div {...rise(0)}>
            <Eyebrow>
              In collaboration with Rice University · Mesoscale Materials
              Science Group
            </Eyebrow>
          </motion.div>
          <motion.h1
            {...rise(0.08)}
            className="relative text-5xl leading-[1.05] font-bold tracking-tight text-balance sm:text-6xl md:text-7xl"
          >
            Solving{" "}
            <Highlighter action="underline" color="var(--color-destructive)">
              Dendrites
            </Highlighter>
          </motion.h1>
          <motion.p
            {...rise(0.16)}
            className="max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground sm:text-xl"
          >
            An interactive guide to why lithium-ion batteries fail, what grows
            inside them, and how researchers are working to stop it.
          </motion.p>
          <motion.div
            {...rise(0.24)}
            className="flex flex-wrap items-center gap-3"
          >
            <a
              href="#basics"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand/90 active:scale-98"
            >
              Start learning
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>
            <Link
              href="/sim"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-border bg-card/90 px-6 text-sm font-semibold text-foreground backdrop-blur transition-colors hover:border-brand/50 hover:bg-card active:scale-98"
            >
              Open the simulator
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </motion.div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setUserPaused((p) => !(p ?? Boolean(reduced)))}
        aria-label={
          videoPaused ? "Play background simulation video" : "Pause background simulation video"
        }
        className="absolute right-6 bottom-6 z-10 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card/90 px-3.5 text-xs font-medium text-foreground backdrop-blur transition-colors hover:border-brand/50 sm:right-8 sm:bottom-8"
      >
        {videoPaused ? (
          <>
            <Play className="h-3.5 w-3.5" aria-hidden />
            Play background
          </>
        ) : (
          <>
            <Pause className="h-3.5 w-3.5" aria-hidden />
            Pause background
          </>
        )}
      </button>

      <motion.a
        href="#basics"
        aria-label="Scroll to content"
        className="absolute bottom-8 left-1/2 z-10 hidden h-10 w-6 -translate-x-1/2 justify-center rounded-full border-2 border-foreground/25 pt-2 sm:flex"
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
      >
        <motion.span
          className="h-2 w-1 rounded-full bg-foreground/60"
          animate={
            reduced || videoPaused
              ? { y: 0, opacity: 0.7 }
              : { y: [0, 10, 0], opacity: [1, 0.25, 1] }
          }
          transition={
            reduced || videoPaused
              ? { duration: 0.2 }
              : { duration: 1.8, repeat: Infinity }
          }
        />
      </motion.a>
    </header>
  )
}
