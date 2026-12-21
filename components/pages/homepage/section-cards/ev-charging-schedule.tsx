"use client"

import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import {
  AlertCircle,
  BatteryCharging,
  CalendarClock,
  Car,
  ChevronDown,
  Clock,
  Loader2,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  ThermometerSnowflake,
  Zap,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { AskButton } from "@/components/ui/ask-button"
import { SavePdfButton } from "@/components/ui/save-pdf-button"
import {
  CHARGER_OPTIONS,
  CLIMATE_OPTIONS,
  DRIVING_OPTIONS,
  EV_SCHEDULE_STORAGE_KEY,
  MAX_EV_MODEL_CHARS,
  POPULAR_EV_MODELS,
  evScheduleSchema,
  type ChargerId,
  type ClimateId,
  type DrivingId,
  type EvSchedule,
  type SavedEvScheduleState,
} from "@/lib/ev-schedule"

function formatSavedDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

const EV_SCHEDULE_CHANGE_EVENT = "ev-charging-schedule-change"

function subscribeSavedState(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {}
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === EV_SCHEDULE_STORAGE_KEY) onStoreChange()
  }
  window.addEventListener("storage", onStorage)
  window.addEventListener(EV_SCHEDULE_CHANGE_EVENT, onStoreChange)
  return () => {
    window.removeEventListener("storage", onStorage)
    window.removeEventListener(EV_SCHEDULE_CHANGE_EVENT, onStoreChange)
  }
}

function getSavedStateSnapshot(): string | null {
  try {
    return window.localStorage.getItem(EV_SCHEDULE_STORAGE_KEY)
  } catch {
    return null
  }
}

function getServerSavedStateSnapshot(): string | null {
  return null
}

function parseSavedState(raw: string | null): SavedEvScheduleState | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<SavedEvScheduleState>
    if (typeof parsed?.model !== "string" || !parsed.model.trim()) return null
    const checked = evScheduleSchema.safeParse(parsed.schedule)
    if (!checked.success) return null
    return {
      model: parsed.model,
      charger: CHARGER_OPTIONS.some((o) => o.id === parsed.charger)
        ? parsed.charger
        : undefined,
      climate: CLIMATE_OPTIONS.some((o) => o.id === parsed.climate)
        ? parsed.climate
        : undefined,
      dailyDriving: DRIVING_OPTIONS.some((o) => o.id === parsed.dailyDriving)
        ? parsed.dailyDriving
        : undefined,
      schedule: checked.data,
      savedAt:
        typeof parsed.savedAt === "string"
          ? parsed.savedAt
          : new Date().toISOString(),
    }
  } catch {
    return null
  }
}

function writeSavedState(state: SavedEvScheduleState) {
  try {
    window.localStorage.setItem(EV_SCHEDULE_STORAGE_KEY, JSON.stringify(state))
    window.dispatchEvent(new Event(EV_SCHEDULE_CHANGE_EVENT))
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

function clearSavedState() {
  try {
    window.localStorage.removeItem(EV_SCHEDULE_STORAGE_KEY)
    window.dispatchEvent(new Event(EV_SCHEDULE_CHANGE_EVENT))
  } catch {
    // Ignore storage errors.
  }
}

function optionLabel<T extends readonly { id: string; label: string }[]>(
  options: T,
  id?: string
): string | null {
  if (!id) return null
  return options.find((o) => o.id === id)?.label ?? null
}

function OptionalChipGroup<T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string
  options: readonly { id: T; label: string }[]
  value: T | undefined
  onChange: (next: T | undefined) => void
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const selected = o.id === value
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(selected ? undefined : o.id)}
              className={cn(
                "min-h-11 rounded-xl border px-3 text-xs font-medium transition-colors sm:min-h-9",
                selected
                  ? "border-brand bg-brand text-brand-foreground"
                  : "border-border bg-background text-foreground hover:border-brand/50"
              )}
            >
              {o.label}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

function PrintableEvSchedule({
  schedule,
  charger,
  climate,
  dailyDriving,
  savedAt,
}: {
  schedule: EvSchedule
  charger?: ChargerId
  climate?: ClimateId
  dailyDriving?: DrivingId
  savedAt: string | null
}) {
  const contextParts = [
    optionLabel(CHARGER_OPTIONS, charger),
    optionLabel(CLIMATE_OPTIONS, climate),
    optionLabel(DRIVING_OPTIONS, dailyDriving),
  ].filter(Boolean)

  return (
    <div className="hidden text-[13px] leading-relaxed text-black print:block">
      <header className="flex items-end justify-between border-b-2 border-black pb-3">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] uppercase">
            Battery Dendrites · EV Charging Plan
          </p>
          <h1 className="font-heading text-3xl font-bold">
            {schedule.vehicleName}
          </h1>
          <p className="mt-1 text-neutral-600">
            Chemistry: {schedule.chemistryLabel}
            {contextParts.length ? ` · ${contextParts.join(" · ")}` : ""}
            {savedAt ? ` · ${formatSavedDate(savedAt)}` : ""}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold tracking-wide text-neutral-600 uppercase">
            Daily target
          </p>
          <p className="font-heading text-4xl font-bold">
            {schedule.dailyLimitPercent}%
          </p>
          <p className="text-xs text-neutral-600">
            Trips: {schedule.tripLimitPercent}%
          </p>
        </div>
      </header>

      <p className="mt-4 text-neutral-700">{schedule.summary}</p>
      <p className="mt-2 text-xs text-neutral-600">
        <strong>100% charging:</strong> {schedule.periodicFullCharge}
      </p>

      <section className="mt-5">
        <h2 className="text-[11px] font-semibold tracking-[0.18em] uppercase">
          Recommended schedule
        </h2>
        <div className="mt-2 divide-y divide-neutral-300 rounded-lg border border-neutral-300">
          {schedule.schedule.map((item) => (
            <div
              key={`${item.when}-${item.window}-${item.action}`}
              className="grid grid-cols-[120px_1fr_72px] gap-3 p-3 break-inside-avoid"
            >
              <div>
                <p className="font-semibold">{item.when}</p>
                <p className="text-xs text-neutral-600">{item.window}</p>
              </div>
              <div>
                <p className="font-medium">{item.action}</p>
                <p className="text-xs text-neutral-600">{item.note}</p>
              </div>
              <p className="text-right font-mono font-bold">{item.targetSoc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-5 break-inside-avoid">
        <h2 className="text-[11px] font-semibold tracking-[0.18em] uppercase">
          Lithium plating &amp; longevity tips
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {schedule.platingTips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </section>

      <p className="mt-5 rounded-lg border border-neutral-300 p-3 text-xs text-neutral-600">
        <strong>Battery chemistry note:</strong> {schedule.chemistryNote}
      </p>

      <p className="mt-4 text-[11px] text-neutral-500">
        {schedule.disclaimer} Generated on Battery Dendrites, a student project
        in collaboration with Prof. Ming Tang&rsquo;s group at Rice University.
      </p>
    </div>
  )
}

export default function EvChargingSchedule() {
  const reduced = useReducedMotion()
  const savedRaw = useSyncExternalStore(
    subscribeSavedState,
    getSavedStateSnapshot,
    getServerSavedStateSnapshot
  )
  const saved = useMemo(() => parseSavedState(savedRaw), [savedRaw])

  const [modelDraft, setModelDraft] = useState<string | null>(null)
  const [chargerDraft, setChargerDraft] = useState<
    ChargerId | null | undefined
  >(undefined)
  const [climateDraft, setClimateDraft] = useState<
    ClimateId | null | undefined
  >(undefined)
  const [dailyDrivingDraft, setDailyDrivingDraft] = useState<
    DrivingId | null | undefined
  >(undefined)
  const [showOptions, setShowOptions] = useState(false)
  const [sessionResult, setSessionResult] = useState<{
    schedule: EvSchedule
    savedAt: string
  } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const model = modelDraft ?? saved?.model ?? ""
  const charger =
    chargerDraft === undefined ? saved?.charger : (chargerDraft ?? undefined)
  const climate =
    climateDraft === undefined ? saved?.climate : (climateDraft ?? undefined)
  const dailyDriving =
    dailyDrivingDraft === undefined
      ? saved?.dailyDriving
      : (dailyDrivingDraft ?? undefined)
  const schedule = sessionResult?.schedule ?? saved?.schedule ?? null
  const savedAt = sessionResult?.savedAt ?? saved?.savedAt ?? null

  const setModel = (next: string) => setModelDraft(next)
  const setCharger = (next: ChargerId | undefined) =>
    setChargerDraft(next ?? null)
  const setClimate = (next: ClimateId | undefined) =>
    setClimateDraft(next ?? null)
  const setDailyDriving = (next: DrivingId | undefined) =>
    setDailyDrivingDraft(next ?? null)

  const activeOptionCount = [charger, climate, dailyDriving].filter(
    Boolean
  ).length

  async function handleGenerate(e: FormEvent) {
    e.preventDefault()
    const trimmed = model.trim()
    if (trimmed.length < 2) {
      setError("Enter your EV model (for example, Tesla Model 3 RWD 2024).")
      return
    }
    if (trimmed.length > MAX_EV_MODEL_CHARS) {
      setError(`Keep the EV model under ${MAX_EV_MODEL_CHARS} characters.`)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch("/api/ev-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: trimmed,
          ...(charger ? { charger } : {}),
          ...(climate ? { climate } : {}),
          ...(dailyDriving ? { dailyDriving } : {}),
        }),
      })

      const data = (await res.json().catch(() => null)) as {
        schedule?: EvSchedule
        error?: string
      } | null

      if (!res.ok || !data?.schedule) {
        setError(
          data?.error ??
            "Could not generate a charging schedule right now. Please try again."
        )
        return
      }

      const checked = evScheduleSchema.safeParse(data.schedule)
      if (!checked.success) {
        setError("Received an unexpected response format. Please try again.")
        return
      }

      const timestamp = new Date().toISOString()
      setSessionResult({ schedule: checked.data, savedAt: timestamp })
      setModelDraft(trimmed)
      writeSavedState({
        model: trimmed,
        charger,
        climate,
        dailyDriving,
        schedule: checked.data,
        savedAt: timestamp,
      })
    } catch {
      setError("Network error while creating your schedule. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  function handleReset() {
    setModelDraft(null)
    setChargerDraft(undefined)
    setClimateDraft(undefined)
    setDailyDrivingDraft(undefined)
    setSessionResult(null)
    setError(null)
    clearSavedState()
  }

  const fade = reduced
    ? {}
    : {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -4 },
        transition: { duration: 0.24, ease: [0.23, 1, 0.32, 1] as const },
      }

  const activeContextLabels = [
    optionLabel(CHARGER_OPTIONS, charger),
    optionLabel(CLIMATE_OPTIONS, climate),
    optionLabel(DRIVING_OPTIONS, dailyDriving),
  ].filter((v): v is string => Boolean(v))

  return (
    <div id="ev-charging-schedule">
      {schedule && (
        <PrintableEvSchedule
          schedule={schedule}
          charger={charger}
          climate={climate}
          dailyDriving={dailyDriving}
          savedAt={savedAt}
        />
      )}

      <div className="print-hide overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:py-5">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-brand uppercase">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              AI charging planner
            </p>
            <h3 className="mt-1 text-xl font-bold text-foreground">
              Get a charging schedule for your EV
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter your EV model for a tailored schedule that reduces lithium
              plating and wear. Saved only in your browser.
            </p>
          </div>
          {schedule && (
            <SavePdfButton
              targetId="ev-charging-schedule"
              fileName={`EV charging schedule - ${schedule.vehicleName}`}
              label="Save schedule as PDF"
              className="shrink-0 self-start sm:self-auto"
            />
          )}
        </div>

        <div className="space-y-6 p-5 sm:p-8">
          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="ev-model-input"
                className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
              >
                <Car className="h-3.5 w-3.5 text-brand" aria-hidden />
                Your EV model
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Input
                  id="ev-model-input"
                  value={model}
                  maxLength={MAX_EV_MODEL_CHARS}
                  onChange={(e) => {
                    setModel(e.target.value)
                    if (error) setError(null)
                  }}
                  placeholder="e.g. Tesla Model 3 RWD (2024), Hyundai Ioniq 5..."
                  aria-describedby="ev-model-hint"
                  aria-invalid={Boolean(error)}
                  className="h-11 rounded-xl bg-background/70 px-4 text-sm sm:flex-1"
                  disabled={loading}
                />
                <Button
                  type="submit"
                  size="lg"
                  disabled={loading || !model.trim()}
                  className="h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-brand-foreground hover:bg-brand/90"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      Building schedule…
                    </>
                  ) : (
                    <>
                      <CalendarClock className="h-4 w-4" aria-hidden="true" />
                      {schedule ? "Update schedule" : "Build my schedule"}
                    </>
                  )}
                </Button>
              </div>
              <p id="ev-model-hint" className="text-xs text-muted-foreground">
                Include the year and trim when you know them. Battery chemistry
                (LFP vs. NMC/NCA) can change between trims.
              </p>
            </div>

            {/* Quick-pick chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-muted-foreground">
                Popular:
              </span>
              {POPULAR_EV_MODELS.map((preset) => {
                const active =
                  model.trim().toLowerCase() === preset.toLowerCase()
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    disabled={loading}
                    onClick={() => {
                      setModel(preset)
                      if (error) setError(null)
                    }}
                    className={cn(
                      "min-h-11 rounded-xl border px-3 text-xs font-medium transition-colors disabled:opacity-50 sm:min-h-8",
                      active
                        ? "border-brand bg-brand/10 text-brand"
                        : "border-border bg-background text-foreground hover:border-brand/50"
                    )}
                  >
                    {preset}
                  </button>
                )
              })}
            </div>

            {/* Optional context toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
              <button
                type="button"
                aria-expanded={showOptions}
                aria-controls="ev-optional-settings"
                onClick={() => setShowOptions((v) => !v)}
                className="inline-flex min-h-11 items-center gap-2 text-left text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground sm:min-h-8"
              >
                <SlidersHorizontal
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden
                />
                <span>Customize charger, climate &amp; driving (optional)</span>
                {activeOptionCount > 0 && (
                  <span className="shrink-0 rounded-full bg-brand/12 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-brand">
                    {activeOptionCount} selected
                  </span>
                )}
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 transition-transform",
                    showOptions && "rotate-180"
                  )}
                  aria-hidden
                />
              </button>

              {(schedule || model || activeOptionCount > 0) && (
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={loading}
                  className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50 sm:min-h-8"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden />
                  Clear
                </button>
              )}
            </div>

            <AnimatePresence initial={false}>
              {showOptions && (
                <motion.div
                  id="ev-optional-settings"
                  initial={reduced ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={reduced ? undefined : { opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                  className="overflow-hidden"
                >
                  <div className="grid gap-4 rounded-xl border border-border bg-background/50 p-4 sm:grid-cols-3">
                    <OptionalChipGroup
                      legend="Charger setup"
                      options={CHARGER_OPTIONS}
                      value={charger}
                      onChange={setCharger}
                    />
                    <OptionalChipGroup
                      legend="Local climate"
                      options={CLIMATE_OPTIONS}
                      value={climate}
                      onChange={setClimate}
                    />
                    <OptionalChipGroup
                      legend="Daily driving"
                      options={DRIVING_OPTIONS}
                      value={dailyDriving}
                      onChange={setDailyDriving}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-foreground"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
                  aria-hidden
                />
                <span>{error}</span>
              </div>
            )}
          </form>

          <div aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              {loading && (
                <motion.div
                  key="loading"
                  {...fade}
                  className="space-y-4 rounded-2xl border border-border bg-muted/30 p-5 sm:p-6"
                >
                  <div className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                    <Loader2
                      className="h-4 w-4 animate-spin text-brand"
                      aria-hidden
                    />
                    Tailoring a charging schedule for {model.trim()}…
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="h-20 animate-pulse rounded-xl bg-foreground/8"
                      />
                    ))}
                  </div>
                  <div className="space-y-2.5">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="h-14 animate-pulse rounded-xl bg-foreground/8"
                      />
                    ))}
                  </div>
                </motion.div>
              )}

              {!loading && schedule && (
                <motion.div
                  key={`${schedule.vehicleName}-${savedAt ?? "current"}`}
                  {...fade}
                  className="space-y-6 rounded-2xl border border-border bg-muted/25 p-5 sm:p-6"
                >
                  {!schedule.recognizedModel && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-foreground">
                      <AlertCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                        aria-hidden
                      />
                      <p>
                        We couldn&rsquo;t match that exact EV model, so this is
                        a general baseline schedule. Try adding the make, model,
                        and year (for example,{" "}
                        <span className="font-semibold">
                          Hyundai Ioniq 5 2024
                        </span>
                        ).
                      </p>
                    </div>
                  )}

                  {/* Vehicle heading */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-heading text-2xl leading-tight font-bold text-foreground">
                          {schedule.vehicleName}
                        </h4>
                        <span className="inline-flex items-center gap-1 rounded-full border border-brand/30 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                          <BatteryCharging
                            className="h-3.5 w-3.5"
                            aria-hidden
                          />
                          {schedule.chemistryLabel}
                        </span>
                      </div>
                      <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                        {schedule.summary}
                      </p>
                      {activeContextLabels.length > 0 && (
                        <p className="text-xs text-muted-foreground">
                          Tailored for: {activeContextLabels.join(" · ")}
                        </p>
                      )}
                    </div>
                    {savedAt && (
                      <span className="shrink-0 text-xs text-muted-foreground">
                        Saved locally · {formatSavedDate(savedAt)}
                      </span>
                    )}
                  </div>

                  {/* Target metrics */}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-border bg-card p-4">
                      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        Daily target
                      </p>
                      <p className="mt-1 font-heading text-3xl font-bold text-foreground tabular-nums">
                        {schedule.dailyLimitPercent}%
                      </p>
                      <div
                        className="mt-2.5 h-2 overflow-hidden rounded-full bg-foreground/10"
                        aria-hidden
                      >
                        <div
                          className="h-full rounded-full bg-success"
                          style={{ width: `${schedule.dailyLimitPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4">
                      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        Trip target
                      </p>
                      <p className="mt-1 font-heading text-3xl font-bold text-foreground tabular-nums">
                        {schedule.tripLimitPercent}%
                      </p>
                      <div
                        className="mt-2.5 h-2 overflow-hidden rounded-full bg-foreground/10"
                        aria-hidden
                      >
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${schedule.tripLimitPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4">
                      <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        <Zap className="h-3.5 w-3.5 text-brand" aria-hidden />
                        When to charge to 100%
                      </p>
                      <p className="mt-1.5 text-sm leading-snug font-medium text-foreground">
                        {schedule.periodicFullCharge}
                      </p>
                    </div>
                  </div>

                  {/* Weekly / recurring schedule */}
                  <div>
                    <p className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wide text-foreground uppercase">
                      <CalendarClock
                        className="h-3.5 w-3.5 text-brand"
                        aria-hidden
                      />
                      Recommended charging schedule
                    </p>
                    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                      {schedule.schedule.map((item) => (
                        <li
                          key={`${item.when}-${item.window}-${item.action}`}
                          className="grid gap-2 p-4 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto] sm:items-start sm:gap-4"
                        >
                          <div>
                            <p className="text-sm font-semibold text-foreground">
                              {item.when}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock
                                className="h-3 w-3 shrink-0"
                                aria-hidden
                              />
                              {item.window}
                            </p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground">
                              {item.action}
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                              {item.note}
                            </p>
                          </div>
                          <span className="inline-flex w-fit items-center rounded-full bg-brand/10 px-2.5 py-1 font-mono text-xs font-bold text-brand tabular-nums sm:justify-self-end">
                            {item.targetSoc}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Plating tips + chemistry note */}
                  <div className="grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
                    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
                      <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-foreground uppercase">
                        <ThermometerSnowflake
                          className="h-3.5 w-3.5 text-brand"
                          aria-hidden
                        />
                        Lithium plating &amp; longevity tips
                      </p>
                      <ul className="mt-3 space-y-2.5">
                        {schedule.platingTips.map((tip) => (
                          <li
                            key={tip}
                            className="flex gap-2.5 text-sm leading-relaxed text-foreground/85"
                          >
                            <span
                              aria-hidden
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
                            />
                            {tip}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
                      <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-foreground uppercase">
                        <ShieldCheck
                          className="h-3.5 w-3.5 text-success"
                          aria-hidden
                        />
                        About the battery chemistry
                      </p>
                      <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                        {schedule.chemistryNote}
                      </p>
                    </div>
                  </div>

                  {/* Disclaimer & follow-up */}
                  <div className="flex flex-col items-start gap-3 border-t border-border pt-4">
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {schedule.disclaimer}
                    </p>
                    <AskButton
                      question={`How does charging habit affect lithium plating in a ${schedule.vehicleName}?`}
                    />
                  </div>
                </motion.div>
              )}

              {!loading && !schedule && (
                <motion.div
                  key="empty"
                  {...fade}
                  className="flex flex-col gap-3 rounded-xl border border-dashed border-border bg-background/40 px-5 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <BatteryCharging
                      className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                      aria-hidden
                    />
                    <p className="leading-relaxed">
                      Pick a popular EV above or type your own model, year, and
                      trim to generate a weekly charging plan, daily target, and
                      cold-weather plating tips.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  )
}
