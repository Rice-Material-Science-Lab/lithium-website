"use client"

import Link from "next/link"
import {
  ArrowRight,
  BatteryLow,
  Flame,
  FlaskConical,
  Zap,
} from "lucide-react"

import BatteryBasics from "./section-cards/battery-basics"
import DendriteFormation from "./section-cards/dendrite-formation"
import { ChapterNav, ReadingProgress, type Chapter } from "./chapter-nav"
import {
  Eyebrow,
  FeatureCard,
  Panel,
  Reveal,
  SectionShell,
} from "./layout-primitives"
import PreventionSection from "./section-cards/prevention-section"
import ChemistryComparison from "./section-cards/chemistry-comparison"
import DetectionSection from "./section-cards/detection-methods"
import SolutionsSection from "./section-cards/solution-section"
import StatsStrip from "./section-cards/stats-strip"
import GlossarySection from "./section-cards/glossary-section"
import QuizSection from "./section-cards/quiz-section"
import Hero from "./section-cards/hero"
import DeviceGuide from "./section-cards/device-guide"
import BatteryCheckup from "./section-cards/battery-checkup"
import EvChargingSchedule from "./section-cards/ev-charging-schedule"
import {
  AviationIcon,
  ConsumerTechIcon,
  EbikeIcon,
  EVehicleIcon,
} from "./section-cards/daily-life-icons"
import type { ComponentType } from "react"

const chapters: Chapter[] = [
  { id: "basics", label: "How batteries work" },
  { id: "dendrites", label: "What are dendrites?" },
  { id: "everyday", label: "Everyday impact" },
  { id: "prevention", label: "Prevention" },
  { id: "safety", label: "Your battery" },
  { id: "chemistry", label: "Anode chemistry" },
  { id: "detection", label: "Detection" },
  { id: "solutions", label: "Engineering fixes" },
  { id: "glossary", label: "Glossary" },
  { id: "quiz", label: "Quiz" },
]

const risks = [
  {
    icon: Zap,
    title: "Short circuits",
    text: "Dendrites pierce the protective internal separator to cause fatal battery short circuits.",
  },
  {
    icon: BatteryLow,
    title: "Accelerated capacity loss",
    text: "Dendrites permanently trap lithium ions to drastically reduce the battery lifespan.",
  },
  {
    icon: Flame,
    title: "Thermal runaway and fires",
    text: "Dendrite short circuits spark intense heat that triggers explosive battery fires.",
  },
]

const dailyLifeItems: { label: string; Icon: ComponentType }[] = [
  { label: "E-bikes & scooters", Icon: EbikeIcon },
  { label: "Consumer electronics", Icon: ConsumerTechIcon },
  { label: "Electric vehicles", Icon: EVehicleIcon },
  { label: "Aviation", Icon: AviationIcon },
]

function DailyLifeCard({
  label,
  Icon,
}: {
  label: string
  Icon: ComponentType
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-4 py-6">
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-brand/8 p-3.5 text-foreground sm:h-24 sm:w-24 dark:bg-brand/10">
        <Icon />
      </div>
      <p className="text-center text-sm font-semibold text-foreground">
        {label}
      </p>
    </div>
  )
}

export default function HomepageClientView() {
  return (
    <div id="top" className="min-h-screen bg-background font-sans">
      <ReadingProgress />
      <Hero />

      <main id="main-content">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-14 lg:px-8">
          <ChapterNav chapters={chapters} />

          <div className="min-w-0 divide-y divide-border">
          <SectionShell
            id="basics"
            index="01"
            eyebrow="The basics"
            title="How a lithium-ion battery works"
            description="Every lithium-ion battery is a sandwich: two electrodes, a liquid electrolyte between them, and a thin separator that keeps them apart. Energy is stored by moving lithium ions from one side to the other and back again."
            ask="Why do lithium ions move from anode to cathode during discharging?"
          >
            <BatteryBasics />
          </SectionShell>

          <SectionShell
            id="dendrites"
            index="02"
            eyebrow="The problem"
            title="What are dendrites?"
            description="Every time a lithium battery charges, lithium ions move to the negative electrode. Ideally they tuck neatly inside it. Under the wrong conditions, the lithium instead grows as thin, branching metal filaments called dendrites."
            ask="Why do dendrites grow as branches?"
          >
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {risks.map((r) => (
                  <FeatureCard
                    key={r.title}
                    icon={r.icon}
                    title={r.title}
                    tone="danger"
                  >
                    {r.text}
                  </FeatureCard>
                ))}
              </div>

              <Panel>
                <div className="mb-6">
                  <h3 className="text-xl font-bold text-foreground">
                    How a dendrite actually forms
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Play through the five stages, or tap any step to jump to it.
                  </p>
                </div>
                <DendriteFormation />
              </Panel>

              <Link
                href="/sim"
                className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl bg-brand-strong p-6 text-primary-foreground focus-visible:outline-brand sm:flex-row sm:items-center sm:justify-between sm:p-8"
              >
                <div className="relative flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-foreground/15">
                    <FlaskConical aria-hidden="true" className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-lg font-bold">
                      Watch dendrites grow atom by atom
                    </p>
                    <p className="mt-1 text-sm text-primary-foreground/85">
                      Our kinetic Monte Carlo simulator lets you change the
                      conditions and see what the lithium does.
                    </p>
                  </div>
                </div>
                <span className="relative inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-xl bg-primary-foreground px-5 text-sm font-semibold text-brand-strong transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none sm:self-auto">
                  Open the simulator
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </span>
              </Link>
            </div>
          </SectionShell>

          <SectionShell
            id="everyday"
            index="03"
            eyebrow="Why it matters"
            title="Where this shows up in daily life"
            description="Lithium-ion batteries are in nearly everything that holds a charge: phones, laptops, power tools, power banks, e-bikes and scooters, hearing aids, electric vehicles, and grid-scale storage. When they fail, the costs add up fast."
            ask="What incidents have been most catastrophic in everyday life due to battery dendrites?"
          >
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                {dailyLifeItems.map((item) => (
                  <DailyLifeCard key={item.label} {...item} />
                ))}
              </div>
              <StatsStrip />
            </div>
          </SectionShell>

          <SectionShell
            id="prevention"
            index="04"
            eyebrow="Best practices"
            title="Keeping dendrites at bay"
            description="A few everyday habits keep lithium plating slow, even, and manageable."
            ask="Which charging habit makes the biggest difference for dendrites?"
          >
            <PreventionSection />
          </SectionShell>

          <SectionShell
            id="safety"
            index="05"
            eyebrow="Your battery"
            title="Personal advice for the batteries you own"
            description="Tell us what you use and how you charge it, and get advice that fits. Then see how much capacity your own battery has left, or build an AI charging schedule for your EV."
            ask="How can I tell if my battery is wearing out?"
          >
            <div className="space-y-6">
              <BatteryCheckup />
              <DeviceGuide />
              <EvChargingSchedule />
            </div>
          </SectionShell>

          <SectionShell
            id="chemistry"
            index="06"
            eyebrow="Chemistry"
            title="How the anode shapes dendrite growth"
            description="Dendrites grow on the anode, the negative electrode that lithium flows into while charging. What it's made of changes how likely lithium is to pile up as metal, and it trades off against how much energy the battery holds and how long it lasts."
            ask="Why does lithium metal form dendrites more easily than graphite?"
          >
            <ChemistryComparison />
          </SectionShell>

          <SectionShell
            id="detection"
            index="07"
            eyebrow="Detection"
            title="How researchers actually see dendrites"
            description="Dendrites are microscopic and hidden inside a sealed cell, so seeing them takes X-rays, electron beams, and specially built cells."
            ask="How do scientists see dendrites inside a sealed battery?"
          >
            <DetectionSection />
          </SectionShell>

          <SectionShell
            id="solutions"
            index="08"
            eyebrow="Engineering"
            title="What's being done about it"
            description="None of these fully solve dendrite growth on their own. Most products combine several."
            ask="Which fix for dendrites looks most promising right now?"
          >
            <SolutionsSection />
          </SectionShell>

          <SectionShell
            id="glossary"
            index="09"
            eyebrow="Reference"
            title="Glossary"
            description="The vocabulary you'll run into throughout this site."
          >
            <GlossarySection />
          </SectionShell>
          </div>
        </div>

        <section
          id="quiz"
          aria-labelledby="quiz-title"
          className="relative mt-8 overflow-hidden border-t border-border bg-brand/5 py-20 sm:py-28"
        >
          <div className="relative mx-auto max-w-3xl px-4 sm:px-6">
            <Reveal className="mb-10 text-center">
              <Eyebrow className="justify-center">Check yourself</Eyebrow>
              <h2
                id="quiz-title"
                className="mt-4 text-3xl font-bold tracking-tight text-balance text-foreground sm:text-5xl"
              >
                How well do you know your dendrites?
              </h2>
              <p className="mt-4 text-base text-muted-foreground">
                Six quick questions on everything above.
              </p>
            </Reveal>
            <Reveal delay={0.08}>
              <QuizSection />
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-sm text-muted-foreground sm:flex-row sm:px-8">
          <p>
            <span className="font-heading font-bold text-foreground">
              Battery Dendrites
            </span>{" "}
            · In collaboration with Prof. Ming Tang&rsquo;s Mesoscale Materials
            Science Group, Rice University
          </p>
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-2 gap-y-1">
            <Link href="/sim" className="inline-flex min-h-11 items-center px-2 transition-colors hover:text-foreground sm:min-h-9">
              Simulator
            </Link>
            <Link href="/library" className="inline-flex min-h-11 items-center px-2 transition-colors hover:text-foreground sm:min-h-9">
              Library
            </Link>
            <Link
              href="/research"
              className="inline-flex min-h-11 items-center px-2 transition-colors hover:text-foreground sm:min-h-9"
            >
              Research
            </Link>
            <Link
              href="/references"
              className="inline-flex min-h-11 items-center px-2 transition-colors hover:text-foreground sm:min-h-9"
            >
              References
            </Link>
            <Link href="/about" className="inline-flex min-h-11 items-center px-2 transition-colors hover:text-foreground sm:min-h-9">
              About
            </Link>
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault()
                const reduce = window.matchMedia(
                  "(prefers-reduced-motion: reduce)"
                ).matches
                window.scrollTo({
                  top: 0,
                  behavior: reduce ? "auto" : "smooth",
                })
              }}
              className="inline-flex min-h-11 items-center px-2 transition-colors hover:text-foreground sm:min-h-9"
            >
              Back to top
            </a>
          </nav>
        </div>
      </footer>
    </div>
  )
}
