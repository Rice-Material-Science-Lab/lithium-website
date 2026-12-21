"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { ArrowRight, ArrowUpRight, Globe, Mail, Plus, X } from "lucide-react"
import { FaGithub, FaLinkedinIn } from "react-icons/fa"
import { SiGooglescholar } from "react-icons/si"

import { cn } from "@/lib/utils"
import {
  team,
  type TeamLink,
  type TeamMember,
} from "@/lib/team"
import { Eyebrow, Reveal } from "@/components/pages/homepage/layout-primitives"


const LINK_META: Record<
  TeamLink["kind"],
  { label: string; icon: (p: { className?: string }) => ReactNode }
> = {
  email: { label: "Email", icon: (p) => <Mail {...p} /> },
  website: { label: "Website", icon: (p) => <Globe {...p} /> },
  scholar: { label: "Scholar", icon: (p) => <SiGooglescholar {...p} /> },
  linkedin: { label: "LinkedIn", icon: (p) => <FaLinkedinIn {...p} /> },
  github: { label: "GitHub", icon: (p) => <FaGithub {...p} /> },
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("")
}

function Portrait({
  member,
  sizes,
  className,
  priority,
}: {
  member: TeamMember
  sizes: string
  className?: string
  priority?: boolean
}) {
  return (
    <div className={cn("relative overflow-hidden bg-primary", className)}>
      {member.photo ? (
        <Image
          src={member.photo}
          alt={`Portrait of ${member.name}`}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover grayscale-[0.85] transition-[filter,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] group-hover:grayscale-0 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-chart-3 via-primary to-chart-5"
        >
          <span className="relative font-heading text-[clamp(3rem,9vw,6rem)] font-bold tracking-tight text-primary-foreground/95">
            {initials(member.name)}
          </span>
        </div>
      )}
    </div>
  )
}

function FocusChips({
  items,
  className,
}: {
  items?: string[]
  className?: string
}) {
  if (!items?.length) return null
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {items.map((f) => (
        <li
          key={f}
          className="rounded-full border border-brand/20 bg-brand/5 px-2.5 py-1 text-xs font-medium text-brand"
        >
          {f}
        </li>
      ))}
    </ul>
  )
}

function LinkRow({
  links,
  className,
}: {
  links?: TeamLink[]
  className?: string
}) {
  if (!links?.length) return null
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {links.map((l) => {
        const meta = LINK_META[l.kind]
        const external = l.kind !== "email"
        return (
          <a
            key={l.href}
            href={l.href}
            {...(external
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
            className="group/link inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-3.5 text-sm font-medium text-foreground transition-colors hover:border-brand/50 sm:min-h-10"
          >
            {meta.icon({ className: "h-3.5 w-3.5" })}
            {meta.label}
            {external && (
              <ArrowUpRight aria-hidden="true" className="h-3 w-3 opacity-60 transition-transform group-hover/link:translate-x-px group-hover/link:-translate-y-px motion-reduce:transition-none" />
            )}
          </a>
        )
      })}
    </div>
  )
}

function MemberCard({
  member,
  open,
  onToggle,
}: {
  member: TeamMember
  open: boolean
  onToggle: () => void
}) {
  return (
    <button
      onClick={onToggle}
      type="button"
      aria-expanded={open}
      aria-controls="team-member-panel"
      aria-label={`${open ? "Hide" : "Show"} profile for ${member.name}`}
      className={cn(
        "group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-card text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        open
          ? "border-brand ring-2 ring-brand/30"
          : "border-border hover:border-brand/50"
      )}
    >
      <div className="relative w-full">
        <Portrait
          member={member}
          sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, 100vw"
          className="aspect-4/3 w-full sm:aspect-4/5"
        />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-overlay/80 to-transparent" />
        <span
          className={cn(
            "absolute top-3 right-3 flex size-9 items-center justify-center rounded-full border border-overlay-foreground/30 bg-overlay/50 text-overlay-foreground transition-opacity duration-200",
            open
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100"
          )}
        >
          <Plus
            aria-hidden="true"
            className={cn(
              "h-4 w-4 transition-transform duration-200 motion-reduce:transition-none",
              open && "rotate-45"
            )}
          />
        </span>
        <span className="absolute right-4 bottom-4 left-4 text-[11px] font-semibold tracking-[0.12em] text-overlay-foreground uppercase">
          {member.role}
        </span>
      </div>

      <span className="flex flex-1 flex-col gap-2 p-5">
        <span className="font-heading text-xl font-bold tracking-tight text-foreground">
          {member.name}
        </span>
        <span className="text-sm leading-relaxed text-pretty text-muted-foreground">
          {member.contribution}
        </span>
        <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-brand">
          {open ? "Hide profile" : "View profile"}
          <ArrowRight
            aria-hidden="true"
            className={cn(
              "h-3.5 w-3.5 transition-transform duration-200 motion-reduce:transition-none",
              open ? "rotate-90" : "group-hover:translate-x-0.5"
            )}
          />
        </span>
      </span>
    </button>
  )
}

function MemberPanel({
  member,
  onClose,
}: {
  member: TeamMember
  onClose: () => void
}) {
  return (
    <div className="relative grid overflow-hidden rounded-3xl border border-border bg-card sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <Portrait
        member={member}
        sizes="(min-width: 640px) 360px, 100vw"
        className="aspect-16/10 w-full sm:aspect-auto sm:h-full sm:min-h-96"
      />
      <div className="flex flex-col gap-5 p-6 sm:p-10">
        <div className="space-y-2 pr-12">
          <Eyebrow>{member.role}</Eyebrow>
          <h3 className="font-heading text-3xl font-bold tracking-tight text-foreground">
            {member.name}
          </h3>
          <p className="text-sm font-medium text-foreground/85">
            {member.contribution}
          </p>
        </div>
        <div className="space-y-4 text-[15px] leading-relaxed text-pretty text-muted-foreground">
          {member.bio.split(/\n\s*\n/).map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
        <FocusChips items={member.focus} />
        <LinkRow
          links={member.links}
          className="mt-auto border-t border-border pt-5"
        />
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label={`Close ${member.name}'s profile`}
        className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <X aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  )
}

function TeamGrid() {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (openIndex === null) return
    const panel = panelRef.current
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    const behavior: ScrollBehavior = reduced ? "auto" : "smooth"
    // Single-column mobile panels expand from 0fr below the card, so scroll to "start".
    const singleColumn = window.matchMedia("(max-width: 639px)").matches
    const scrollToPanel = () =>
      panel?.scrollIntoView({
        behavior,
        block: singleColumn ? "start" : "nearest",
      })
    scrollToPanel()
    // Re-check the landing once the 500ms expand has settled and correct
    // it if the first scroll stopped short.
    const settle = singleColumn
      ? window.setTimeout(() => {
          if (!panel) return
          const margin =
            Number.parseFloat(getComputedStyle(panel).scrollMarginTop) || 0
          if (Math.abs(panel.getBoundingClientRect().top - margin) > 2) {
            scrollToPanel()
          }
        }, 550)
      : undefined
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenIndex(null)
    }
    window.addEventListener("keydown", onKey)
    return () => {
      if (settle !== undefined) window.clearTimeout(settle)
      window.removeEventListener("keydown", onKey)
    }
  }, [openIndex])

  const open = openIndex === null ? null : team[openIndex]

  return (
    <section aria-labelledby="team-title" className="scroll-mt-24">
      <Reveal className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-4">
          <Eyebrow index="02">The team</Eyebrow>
          <h2
            id="team-title"
            className="font-heading text-3xl font-bold tracking-tight text-balance text-foreground sm:text-4xl"
          >
            Students who built this
          </h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
          Student researchers working across simulation, design, and
          science writing. Select a profile to read more.
        </p>
      </Reveal>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {team.map((m, i) => (
          <li key={`${m.name}-${i}`}>
            <Reveal delay={0.08 * i} className="h-full">
              <MemberCard
                member={m}
                open={openIndex === i}
                onToggle={() => setOpenIndex(openIndex === i ? null : i)}
              />
            </Reveal>
          </li>
        ))}
      </ul>

      <div
        id="team-member-panel"
        ref={panelRef}
        role="region"
        aria-label={open ? `${open.name} profile` : undefined}
        className={cn(
          "grid scroll-mt-28 transition-[grid-template-rows,opacity,margin] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          open ? "mt-6 grid-rows-[1fr] opacity-100" : "mt-0 grid-rows-[0fr] opacity-0"
        )}
      >
        <div className="min-h-0 overflow-hidden">
          {open && openIndex !== null && (
            <MemberPanel
              key={openIndex}
              member={open}
              onClose={() => setOpenIndex(null)}
            />
          )}
        </div>
      </div>
    </section>
  )
}

const MISSION_POINTS = [
  {
    k: "Grounded in research",
    v: "Built on the lattice kinetic Monte Carlo model from Prof. Ming Tang’s Mesoscale Materials Science Group at Rice University.",
  },
  {
    k: "Visualization",
    v: "An interactive simulation that runs right in your browser, so anyone can watch dendrites form as you change the charging conditions.",
  },
  {
    k: "Made for everyone",
    v: "Clear explanations and cited sources for students, everyday battery users, and future engineers.",
  },
]

function MissionStatement() {
  return (
    <section aria-labelledby="mission-statement-title" className="scroll-mt-24">
      <div className="relative grid gap-10 overflow-hidden rounded-3xl border border-border bg-card p-6 sm:p-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:p-12">
        <Reveal className="space-y-4">
          <Eyebrow index="01">Our mission</Eyebrow>
          <h2
            id="mission-statement-title"
            className="font-heading text-3xl leading-tight font-bold tracking-tight text-balance text-foreground sm:text-4xl"
          >
            Our mission is to make the hidden failure of lithium-ion batteries{" "}
            <span className="text-brand">visible</span>, and give everyone
            the understanding to prevent it.
          </h2>
        </Reveal>

        <Reveal delay={0.06} className="space-y-8">
          <div className="space-y-4 text-[15px] leading-relaxed text-pretty text-muted-foreground sm:text-base">
            <p>
              Every time a lithium-ion battery charges, lithium can build up
              unevenly on the anode and grow into thin, branching structures
              called dendrites. Left unchecked, they can pierce the separator,
              short-circuit the cell, and lead to overheating or fire, often
              with no warning on the outside.
            </p>
            <p>
              Battery Dendrites brings that process into view. We pair an
              interactive, research-based simulation with plain-language
              explanations of how batteries work, how dendrites are detected,
              and which charging habits, designs, and materials help keep them
              from forming.
            </p>
          </div>

          <dl className="divide-y divide-foreground/10 border-y border-foreground/10">
            {MISSION_POINTS.map((p) => (
              <div
                key={p.k}
                className="grid gap-x-6 gap-y-1 py-5 sm:grid-cols-[11rem_minmax(0,1fr)]"
              >
                <dt className="pt-0.5 text-[11px] font-semibold tracking-[0.18em] text-brand uppercase">
                  {p.k}
                </dt>
                <dd className="text-[15px] leading-relaxed text-pretty text-muted-foreground">
                  {p.v}
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  )
}


const PILLARS = [
  {
    k: "Simulate",
    v: "Model how lithium deposits atom by atom, so dendrite growth can be visualized for the public.",
  },
  {
    k: "Educate",
    v: "Explain how and why dendrites grow so readers understand battery safety and longevity.",
  },
  {
    k: "Prevent",
    v: "Point to the habits, designs, and materials that keep batteries from failing.",
  },
]

function Mission() {
  return (
    <section aria-labelledby="mission-title" className="scroll-mt-24">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <Reveal className="space-y-4">
          <Eyebrow index="03">Why we built this</Eyebrow>
          <h2
            id="mission-title"
            className="font-heading text-3xl leading-tight font-bold tracking-tight text-balance text-foreground sm:text-4xl"
          >
            Battery failure is dangerous. We want people to see it coming.
          </h2>
        </Reveal>
        <ol className="divide-y divide-foreground/10 border-y border-foreground/10">
          {PILLARS.map((p, i) => (
            <li key={p.k}>
              <Reveal
                delay={0.06 * i}
                className="group grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 gap-y-2 py-6 sm:grid-cols-[3rem_9rem_minmax(0,1fr)]"
              >
                <span className="pt-1.5 font-mono text-xs text-muted-foreground tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="font-heading text-lg font-bold text-foreground transition-colors group-hover:text-brand">
                  {p.k}
                </span>
                <p className="col-start-2 text-[15px] leading-relaxed text-muted-foreground sm:col-start-3">
                  {p.v}
                </p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}


const FEEDBACK_EMAIL = "faye.tang.r@gmail.com"
const FEEDBACK_HREF = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(
  "Educator feedback: Battery Dendrites"
)}`

const EDUCATOR_ASKS = [
  "How you used the site or simulation with your students",
  "Anything that was unclear, too advanced, or inaccurate",
  "Topics or classroom tools you would like to see next",
]

function Educators() {
  return (
    <section aria-labelledby="educators-title" className="scroll-mt-24">
      <div className="grid gap-10 rounded-3xl border border-border bg-card/60 p-6 sm:p-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:p-12">
        <Reveal className="space-y-4">
          <Eyebrow index="04">For educators</Eyebrow>
          <h2
            id="educators-title"
            className="font-heading text-3xl leading-tight font-bold tracking-tight text-balance text-foreground sm:text-4xl"
          >
            Teachers, we&rsquo;d love to hear from you.
          </h2>
        </Reveal>

        <Reveal delay={0.06} className="space-y-6">
          <p className="text-[15px] leading-relaxed text-pretty text-muted-foreground sm:text-base">
            We built this site to be used in classrooms, and feedback from
            teachers helps us make it clearer, more accurate, and more useful
            for students at every level.
          </p>
          <ul className="space-y-3">
            {EDUCATOR_ASKS.map((item) => (
              <li
                key={item}
                className="flex gap-3 text-[15px] leading-relaxed text-muted-foreground"
              >
                <span
                  aria-hidden
                  className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
                />
                {item}
              </li>
            ))}
          </ul>
          <a
            href={FEEDBACK_HREF}
            className="group inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand/90"
          >
            <Mail aria-hidden="true" className="h-4 w-4" />
            Send us feedback
          </a>
        </Reveal>
      </div>
    </section>
  )
}

function Closing() {
  return (
    <Reveal>
      <section className="relative overflow-hidden rounded-3xl bg-primary px-6 py-14 text-center text-primary-foreground sm:px-12 sm:py-20">
        <div className="relative mx-auto max-w-2xl space-y-6">
          <h2 className="font-heading text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            See a dendrite grow for yourself
          </h2>
          <p className="text-pretty text-primary-foreground/85">
            Change the charging conditions in the simulator and watch how the
            lithium responds.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/sim"
              className="group inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary-foreground px-6 text-sm font-semibold text-primary transition-colors hover:bg-primary-foreground/90 focus-visible:outline-primary-foreground"
            >
              Open the simulator
              <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
            </Link>
            <Link
              href="/references"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary-foreground/30 px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-foreground/10 focus-visible:outline-primary-foreground"
            >
              Browse our sources
            </Link>
          </div>
        </div>
      </section>
    </Reveal>
  )
}


export default function AboutClientView() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-background font-sans">
      <main
        id="main-content"
        className="relative mx-auto max-w-6xl space-y-24 px-4 pt-32 pb-24 sm:space-y-32 sm:px-6 sm:pt-36"
      >
        <Reveal>
          <header className="max-w-3xl space-y-6">
            <Eyebrow>About the team</Eyebrow>
            <h1 className="font-heading text-5xl leading-[1.04] font-bold tracking-tight text-balance text-foreground sm:text-6xl">
              The people behind{" "}
              <span className="text-brand">Battery Dendrites</span>
            </h1>
            <p className="max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground">
              We&rsquo;re a small team of student researchers studying how
              lithium dendrites form and building tools that make battery
              safety easier to understand, in collaboration with Professor
              Ming Tang&rsquo;s Mesoscale Materials Science Group at Rice
              University.
            </p>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span>Student research team</span>
              <span aria-hidden className="opacity-40">
                /
              </span>
              <span>
                In collaboration with Prof. Ming Tang, Mesoscale Materials
                Science Group, Rice University
              </span>
            </p>
          </header>
        </Reveal>

        <MissionStatement />
        <TeamGrid />
        <Mission />
        <Educators />
        <Closing />
      </main>
    </div>
  )
}