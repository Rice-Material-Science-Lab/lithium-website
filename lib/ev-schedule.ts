import { z } from "zod"

export const EV_SCHEDULE_STORAGE_KEY = "ev-charging-schedule-v1"

export const MAX_EV_MODEL_CHARS = 120

export const CHARGER_OPTIONS = [
  { id: "level1", label: "Level 1 (120V wall outlet)" },
  { id: "level2", label: "Level 2 (240V home / work)" },
  { id: "public-dcfc", label: "Mostly public DC fast" },
  { id: "mixed", label: "Mix of Level 2 & DC fast" },
] as const

export const CLIMATE_OPTIONS = [
  { id: "cold", label: "Cold winters (< 0 °C)" },
  { id: "mild", label: "Mild / temperate" },
  { id: "hot", label: "Hot summers (> 35 °C)" },
  { id: "seasonal", label: "Four seasons" },
] as const

export const DRIVING_OPTIONS = [
  { id: "light", label: "Under 25 mi / day" },
  { id: "typical", label: "25–60 mi / day" },
  { id: "heavy", label: "60+ mi / day" },
] as const

export const POPULAR_EV_MODELS = [
  "Tesla Model 3 RWD (2024)",
  "Tesla Model Y Long Range (2024)",
  "Hyundai Ioniq 5 (2024)",
  "Ford Mustang Mach-E (2024)",
  "Rivian R1S (2024)",
  "Chevrolet Equinox EV (2025)",
] as const

export type ChargerId = (typeof CHARGER_OPTIONS)[number]["id"]
export type ClimateId = (typeof CLIMATE_OPTIONS)[number]["id"]
export type DrivingId = (typeof DRIVING_OPTIONS)[number]["id"]

export const evScheduleRequestSchema = z.object({
  model: z
    .string()
    .trim()
    .min(2, "Enter your EV model (for example, Tesla Model 3 RWD 2024).")
    .max(
      MAX_EV_MODEL_CHARS,
      `Keep the EV model under ${MAX_EV_MODEL_CHARS} characters.`
    )
    .regex(/^[^<>]*$/, "Remove < and > from the EV model name."),
  charger: z.enum(["level1", "level2", "public-dcfc", "mixed"]).optional(),
  climate: z.enum(["cold", "mild", "hot", "seasonal"]).optional(),
  dailyDriving: z.enum(["light", "typical", "heavy"]).optional(),
})

export type EvScheduleRequest = z.infer<typeof evScheduleRequestSchema>

export const evScheduleItemSchema = z.object({
  when: z
    .string()
    .describe("Day or cadence, e.g. 'Mon, Wed, Fri' or 'Before a road trip'"),
  window: z
    .string()
    .describe("Suggested time window, e.g. '11 PM – 5 AM (off-peak)'"),
  action: z
    .string()
    .describe("Short action summary, e.g. 'Plug in on Level 2'"),
  targetSoc: z
    .string()
    .describe("Target state of charge, e.g. '80%' or '100%'"),
  note: z
    .string()
    .describe("Concise battery-longevity or plating-avoidance rationale"),
})

export const evScheduleSchema = z.object({
  recognizedModel: z
    .boolean()
    .describe("True if the input appears to be a real electric vehicle model"),
  vehicleName: z
    .string()
    .describe("Normalized EV make/model/trim name based on the user input"),
  chemistryLabel: z
    .string()
    .describe("Short likely battery chemistry label, e.g. 'LFP', 'NMC / NCA', or 'Varies by trim'"),
  chemistryNote: z
    .string()
    .describe(
      "Brief note on why trim/year matters for chemistry and how that affects charge limits"
    ),
  dailyLimitPercent: z
    .number()
    .int()
    .min(50)
    .max(100)
    .describe("Recommended everyday charge target percentage"),
  tripLimitPercent: z
    .number()
    .int()
    .min(80)
    .max(100)
    .describe("Recommended charge target before long road trips"),
  periodicFullCharge: z
    .string()
    .describe(
      "How often to charge to 100% (e.g. weekly for LFP calibration, or only before trips for NMC/NCA)"
    ),
  summary: z
    .string()
    .describe("One or two sentence plain-language overview of the charging plan"),
  schedule: z
    .array(evScheduleItemSchema)
    .min(3)
    .max(5)
    .describe("Concrete weekly or recurring charging schedule slots"),
  platingTips: z
    .array(z.string())
    .min(3)
    .max(4)
    .describe(
      "Actionable tips on cold weather, heat, and DC fast charging tied to lithium plating / battery wear"
    ),
  disclaimer: z
    .string()
    .describe(
      "Short reminder that this is AI-generated educational guidance and owners should confirm with their manual"
    ),
})

export type EvSchedule = z.infer<typeof evScheduleSchema>

export interface SavedEvScheduleState {
  model: string
  charger?: ChargerId
  climate?: ClimateId
  dailyDriving?: DrivingId
  schedule: EvSchedule
  savedAt: string
}
