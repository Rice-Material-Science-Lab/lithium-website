import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardFooter, CardHeader } from "@/components/ui/card"
import {
  CollapsibleTrigger,
  CollapsibleContent,
  Collapsible,
} from "@/components/ui/collapsible"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import {
  TooltipTrigger,
  TooltipContent,
  Tooltip,
} from "@/components/ui/tooltip"
import { CircleQuestionMarkIcon, ChevronDownIcon } from "lucide-react"

export default function ParamsCard({
  handleSubmit,
  isLiveMode,
  setIsLiveMode,
  width,
  setWidth,
  height,
  setHeight,
  drawingCarbon,
  setDrawingCarbon,
  carbonEnergy,
  setCarbonEnergy,
  carbonSites,
  carbonUndoStack,
  undoCarbonSite,
  clearCarbon,
  graphiteHeight,
  setGraphiteHeight,
  graphiteAngle,
  setGraphiteAngle,
  continueSteps,
  setContinueSteps,
  continueSim,
  canContinue,
  addGraphiteLattice,
  temp,
  setTemp,
  dropRate,
  setDropRate,
  stepsToRun,
  setStepsToRun,
  updateInterval,
  setUpdateInterval,
  seed,
  setSeed,
  bondedEnergy,
  setBondedEnergy,
  atomSubstrate,
  setAtomSubstrate,
  freeAttFreq,
  setFreeAttFreq,
  depAttFreq,
  setDepAttFreq,
  passAttFreq,
  setPassAttFreq,
  presetNames,
  applyPreset,
  wasmModule,
  isPaused,
  handleResumeSim,
  handlePauseSim,
  isRunning,
  handleStopSim,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
}: any) {
  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="flex h-full shrink-0 flex-col justify-between gap-6"
      >
        <Card className="flex h-full flex-col justify-start rounded-2xl border border-border">
          <CardHeader className="pl-2">
            <h2 className="text-xl font-bold">Parameters</h2>
          </CardHeader>

          <div className="flex flex-col gap-4 overflow-y-auto px-2 py-4">
            {Array.isArray(presetNames) && presetNames.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Presets</span>
                <div className="flex flex-wrap gap-2">
                  {presetNames.map((name: string) => (
                    <Button
                      key={name}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-xl"
                      onClick={() => applyPreset?.(name)}
                    >
                      {name}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            <Alert
              className={
                "flex shrink-0 items-center justify-between overflow-hidden rounded-xl p-3! transition-colors " +
                (isLiveMode ? "border-brand bg-brand/5" : "border-border")
              }
            >
              <div className="space-y-1">
                <AlertTitle className="leading-none">
                  <Label
                    htmlFor="live-mode"
                    className="cursor-pointer text-sm font-medium"
                  >
                    Live Mode
                  </Label>
                </AlertTitle>
                <AlertDescription>
                  <p className="text-xs text-muted-foreground">
                    Update parameters in real time
                  </p>
                </AlertDescription>
              </div>
              <AlertAction className="mt-0 shrink-0">
                <Switch
                  id="live-mode"
                  checked={isLiveMode}
                  onCheckedChange={setIsLiveMode}
                  aria-label="Live Mode"
                />
              </AlertAction>
            </Alert>
            <div className="flex flex-col gap-2">
              <Label
                htmlFor="width-input"
                className="flex items-center text-sm font-medium"
              >
                Width
                <Tooltip>
                  <TooltipTrigger
                    aria-label="Width help"
                    className="ml-1 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground sm:size-6"
                    type="button"
                  >
                    <CircleQuestionMarkIcon aria-hidden="true" size={16} />
                  </TooltipTrigger>
                  <TooltipContent>
                    The width of the simulation lattice
                  </TooltipContent>
                </Tooltip>
              </Label>
              <Input
                id="width-input"
                type="number"
                min={1}
                className="rounded-xl"
                value={width}
                onChange={(e) => setWidth(e.target.value)}
              />
              <Label
                htmlFor="height-input"
                className="flex items-center text-sm font-medium"
              >
                Height
                <Tooltip>
                  <TooltipTrigger
                    aria-label="Height help"
                    className="ml-1 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground sm:size-6"
                    type="button"
                  >
                    <CircleQuestionMarkIcon aria-hidden="true" size={16} />
                  </TooltipTrigger>
                  <TooltipContent>
                    The height of the simulation lattice
                  </TooltipContent>
                </Tooltip>
              </Label>
              <Input
                id="height-input"
                type="number"
                min={1}
                className="rounded-xl"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
              />

              <Separator className="my-4" />

              <Alert className="flex shrink-0 items-center justify-between overflow-hidden rounded-xl border-border p-3!">
                <div className="space-y-1">
                  <AlertTitle className="leading-none">
                    <Label
                      htmlFor="draw-carbon"
                      className="cursor-pointer text-sm font-medium"
                    >
                      Draw Carbon (Anode)
                    </Label>
                  </AlertTitle>
                  <AlertDescription>
                    <p className="text-xs text-muted-foreground">
                      Click grid cells to place graphite anode sites
                    </p>
                  </AlertDescription>
                </div>
                <AlertAction className="mt-0 shrink-0">
                  <Switch
                    aria-label="Draw carbon"
                    id="draw-carbon"
                    checked={drawingCarbon}
                    onCheckedChange={setDrawingCarbon}
                  />
                </AlertAction>
              </Alert>
              <div className="flex flex-col gap-2 rounded-xl border border-border p-3">
                <div className="flex items-center text-sm font-medium">
                  Graphite Lattice
                  <Tooltip>
                    <TooltipTrigger
                      aria-label="Graphite lattice help"
                      className="ml-1 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground sm:size-6"
                      type="button"
                    >
                      <CircleQuestionMarkIcon aria-hidden="true" size={16} />
                    </TooltipTrigger>
                    <TooltipContent>
                      Adds straight, parallel carbon columns on the substrate,
                      one empty lattice line apart, all the same height
                      (typically 10&ndash;20 atoms). Drawing or clearing the
                      lattice resets the simulation.
                    </TooltipContent>
                  </Tooltip>
                </div>
                <div className="flex flex-col gap-1">
                  <Label
                    htmlFor="graphite-height-input"
                    className="text-xs text-muted-foreground"
                  >
                    Column height (atoms)
                  </Label>
                  <Input
                    id="graphite-height-input"
                    type="number"
                    min={1}
                    className="rounded-xl"
                    value={graphiteHeight}
                    onChange={(e) => setGraphiteHeight(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span
                    id="graphite-angle-label"
                    className="text-xs text-muted-foreground"
                  >
                    Column angle
                  </span>
                  <div
                    role="radiogroup"
                    aria-labelledby="graphite-angle-label"
                    className="grid grid-cols-3 gap-1 rounded-xl border border-border p-1"
                  >
                    {(
                      [
                        ["60", "60\u00b0", "Touching atoms along a lattice line"],
                        ["30", "30\u00b0", "Atoms one lattice step apart"],
                        [
                          "90",
                          "90\u00b0",
                          "Vertical stacks with empty columns between them (shows intercalation stats)",
                        ],
                      ] as const
                    ).map(([value, label, hint], idx, arr) => (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        data-angle={value}
                        aria-checked={graphiteAngle === value}
                        tabIndex={graphiteAngle === value ? 0 : -1}
                        title={hint}
                        onKeyDown={(e) => {
                          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
                          e.preventDefault()
                          const nextIdx =
                            e.key === "ArrowRight"
                              ? (idx + 1) % arr.length
                              : (idx - 1 + arr.length) % arr.length
                          const nextVal = arr[nextIdx][0]
                          setGraphiteAngle(nextVal)
                          ;(
                            e.currentTarget.parentElement?.querySelector(
                              `[data-angle="${nextVal}"]`
                            ) as HTMLButtonElement | null
                          )?.focus()
                        }}
                        onClick={() => setGraphiteAngle(value)}
                        className={
                          "min-h-11 rounded-lg px-3 text-sm font-medium transition-colors sm:min-h-9 " +
                          (graphiteAngle === value
                            ? "bg-brand text-brand-foreground"
                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground")
                        }
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl"
                  onClick={addGraphiteLattice}
                >
                  Add Graphite Lattice
                </Button>
              </div>
              {drawingCarbon && (
                <div className="flex flex-col">
                  <div className="flex items-center justify-between">
                    <Label
                      htmlFor="atom-bond-energy-input"
                      className="flex items-center text-sm font-medium"
                    >
                      <span>Carbon Atom Bond Energy</span>
                      <Tooltip>
                        <TooltipTrigger
                          aria-label="Carbon bond energy help"
                          className="ml-1 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground sm:size-6"
                          type="button"
                        >
                          <CircleQuestionMarkIcon aria-hidden="true" size={16} />
                        </TooltipTrigger>
                        <TooltipContent>
                          The strength of the bonds between carbon atoms and
                          atoms bonded to them
                        </TooltipContent>
                      </Tooltip>
                    </Label>
                    <span className="font-mono text-sm text-muted-foreground">
                      {carbonEnergy}
                    </span>
                  </div>
                  <Slider
                    id="atom-bond-energy-input"
                    aria-label="Carbon atom bond energy"
                    min={-2.0}
                    max={0}
                    step={0.01}
                    value={[carbonEnergy]}
                    onValueChange={(val: number[]) => setCarbonEnergy(val[0])}
                  />
                </div>
              )}
              {carbonSites.size > 0 && (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 rounded-xl"
                    onClick={clearCarbon}
                  >
                    Clear Carbon ({carbonSites.size})
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl"
                    onClick={undoCarbonSite}
                    disabled={carbonUndoStack.length === 0}
                  >
                    Undo
                  </Button>
                </div>
              )}

              <Separator className="my-4" />

              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <Label
                      htmlFor="temp-input"
                      className="flex items-center text-sm font-medium"
                    >
                      <span>Temperature (K)</span>
                      <Tooltip>
                        <TooltipTrigger
                          aria-label="Temperature help"
                          className="ml-1 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground sm:size-6"
                          type="button"
                        >
                          <CircleQuestionMarkIcon aria-hidden="true" size={16} />
                        </TooltipTrigger>
                        <TooltipContent>
                          The temperature being simulated
                        </TooltipContent>
                      </Tooltip>
                    </Label>
                    <span className="font-mono text-sm text-muted-foreground">
                      {temp} K
                    </span>
                  </div>
                  <Slider
                    aria-label="Temperature (K)"
                    id="temp-input"
                    min={100}
                    max={600}
                    step={1}
                    value={[temp]}
                    onValueChange={(val: number[]) => setTemp(val[0])}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <Label
                      htmlFor="drop-rate-input"
                      className="flex items-center text-sm font-medium"
                    >
                      <span>
                        Drop Rate (d<sub>0</sub>)
                      </span>
                      <Tooltip>
                        <TooltipTrigger
                          aria-label="Drop rate help"
                          className="ml-1 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground sm:size-6"
                          type="button"
                        >
                          <CircleQuestionMarkIcon aria-hidden="true" size={16} />
                        </TooltipTrigger>
                        <TooltipContent>
                          The rate at which atoms spawn
                        </TooltipContent>
                      </Tooltip>
                    </Label>
                    <span className="font-mono text-sm text-muted-foreground">
                      {dropRate}
                    </span>
                  </div>
                  <Slider
                    id="drop-rate-input"
                    aria-label="Drop rate"
                    min={1}
                    max={100000}
                    step={100}
                    value={[dropRate]}
                    onValueChange={(val: number[]) => setDropRate(val[0])}
                  />
                </div>
              </div>

              <Separator className="my-4" />

              <Label
                htmlFor="steps-to-run-input"
                className="flex items-center text-sm font-medium"
              >
                Steps
                <Tooltip>
                  <TooltipTrigger
                    aria-label="Step count help"
                    className="ml-1 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground sm:size-6"
                    type="button"
                  >
                    <CircleQuestionMarkIcon aria-hidden="true" size={16} />
                  </TooltipTrigger>
                  <TooltipContent>
                    The amount of steps that will be run upon starting the
                    simulation
                  </TooltipContent>
                </Tooltip>
              </Label>
              <Input
                id="steps-to-run-input"
                type="number"
                min={1}
                className="rounded-xl"
                value={stepsToRun}
                onChange={(e) => setStepsToRun(e.target.value)}
              />

              <Label
                htmlFor="update-interval-input"
                className="mt-2 flex items-center text-sm font-medium"
              >
                Update Frequency (steps)
                <Tooltip>
                  <TooltipTrigger
                    aria-label="Update interval help"
                    className="ml-1 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground sm:size-6"
                    type="button"
                  >
                    <CircleQuestionMarkIcon aria-hidden="true" size={16} />
                  </TooltipTrigger>
                  <TooltipContent>
                    How many simulated steps run between each visual and chart
                    update. Lower values show short-lived states like free atoms
                    more often, at the cost of performance.
                  </TooltipContent>
                </Tooltip>
              </Label>
              <Input
                id="update-interval-input"
                type="number"
                min={1}
                className="rounded-xl"
                value={updateInterval}
                onChange={(e) => setUpdateInterval(e.target.value)}
              />

              <Label
                htmlFor="seed-input"
                className="mt-2 flex items-center text-sm font-medium"
              >
                Seed (optional)
                <Tooltip>
                  <TooltipTrigger
                    aria-label="Seed help"
                    className="ml-1 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground sm:size-6"
                    type="button"
                  >
                    <CircleQuestionMarkIcon aria-hidden="true" size={16} />
                  </TooltipTrigger>
                  <TooltipContent>
                    Fix the RNG seed to reproduce an identical run. Leave blank
                    for a new random seed each time.
                  </TooltipContent>
                </Tooltip>
              </Label>
              <Input
                id="seed-input"
                type="number"
                placeholder="random"
                className="rounded-xl"
                value={seed}
                onChange={(e) => setSeed(e.target.value)}
              />

              <Collapsible className="w-full rounded-md">
                <CollapsibleTrigger className="flex min-h-11 w-full items-center justify-center sm:min-h-9">
                  <span className="flex w-full items-center gap-2 text-xs font-medium text-muted-foreground">
                    <span className="h-px flex-1 bg-border" />
                    <span className="inline-flex items-center gap-1.5 px-1">
                      Advanced <ChevronDownIcon aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <span className="h-px flex-1 bg-border" />
                  </span>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <Label
                          htmlFor="bonded-energy-input"
                          className="flex items-center text-sm font-medium"
                        >
                          <span>
                            Bonded Energy e<sub>0</sub> (eV)
                          </span>
                          <Tooltip>
                            <TooltipTrigger
                              aria-label="Bonded energy help"
                              className="ml-1 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground sm:size-6"
                              type="button"
                            >
                              <CircleQuestionMarkIcon aria-hidden="true" size={16} />
                            </TooltipTrigger>
                            <TooltipContent>
                              The energy stored in bonds between atoms; more
                              negative values make bonds stronger
                            </TooltipContent>
                          </Tooltip>
                        </Label>
                        <span className="font-mono text-sm text-muted-foreground">
                          {bondedEnergy}
                        </span>
                      </div>
                      <Slider
                        id="bonded-energy-input"
                        aria-label="Bonded energy (eV)"
                        min={-2.0}
                        max={0}
                        step={0.01}
                        value={[bondedEnergy]}
                        onValueChange={(val: number[]) =>
                          setBondedEnergy(val[0])
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <Label
                          htmlFor="atom-substrate-input"
                          className="flex items-center text-sm font-medium"
                        >
                          <span>
                            Atom-substrate e<sub>1</sub> (eV)
                          </span>
                          <Tooltip>
                            <TooltipTrigger
                              aria-label="Atom-substrate bond energy help"
                              className="ml-1 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground sm:size-6"
                              type="button"
                            >
                              <CircleQuestionMarkIcon aria-hidden="true" size={16} />
                            </TooltipTrigger>
                            <TooltipContent>
                              The energy stored in bonds between atoms and the
                              substrate; being more negative than the bonded
                              energy promotes vertical growth
                            </TooltipContent>
                          </Tooltip>
                        </Label>
                        <span className="font-mono text-sm text-muted-foreground">
                          {atomSubstrate}
                        </span>
                      </div>
                      <Slider
                        id="atom-substrate-input"
                        aria-label="Atom-substrate energy (eV)"
                        min={-2.0}
                        max={0}
                        step={0.01}
                        value={[atomSubstrate]}
                        onValueChange={(val: number[]) =>
                          setAtomSubstrate(val[0])
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <Label
                          htmlFor="free-att-freq-input"
                          className="flex items-center text-sm font-medium"
                        >
                          <span>
                            Free Attempt Freq. (&nu;<sub>f</sub>)
                          </span>
                          <Tooltip>
                            <TooltipTrigger
                              aria-label="Free attempt frequency help"
                              className="ml-1 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground sm:size-6"
                              type="button"
                            >
                              <CircleQuestionMarkIcon aria-hidden="true" size={16} />
                            </TooltipTrigger>
                            <TooltipContent>
                              Vibrational frequency of isolated surface atoms
                              that may attempt displacement
                            </TooltipContent>
                          </Tooltip>
                        </Label>
                        <span className="font-mono text-sm text-muted-foreground">
                          {freeAttFreq.toExponential(1)}
                        </span>
                      </div>
                      <Slider
                        id="free-att-freq-input"
                        aria-label="Free attempt frequency"
                        min={1e8}
                        max={1e10}
                        step={1e8}
                        value={[freeAttFreq]}
                        onValueChange={(val: number[]) =>
                          setFreeAttFreq(val[0])
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <Label
                          htmlFor="dep-att-freq-input"
                          className="flex items-center text-sm font-medium"
                        >
                          <span>
                            Dep. Attempt Freq. (&nu;<sub>d</sub>)
                          </span>
                          <Tooltip>
                            <TooltipTrigger
                              aria-label="Deposited attempt frequency help"
                              className="ml-1 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground sm:size-6"
                              type="button"
                            >
                              <CircleQuestionMarkIcon aria-hidden="true" size={16} />
                            </TooltipTrigger>
                            <TooltipContent>
                              Vibrational frequency of bonded surface atoms that
                              may attempt displacement
                            </TooltipContent>
                          </Tooltip>
                        </Label>
                        <span className="font-mono text-sm text-muted-foreground">
                          {depAttFreq.toExponential(1)}
                        </span>
                      </div>
                      <Slider
                        id="dep-att-freq-input"
                        aria-label="Deposited attempt frequency"
                        min={1e8}
                        max={1e10}
                        step={1e8}
                        value={[depAttFreq]}
                        onValueChange={(val: number[]) => setDepAttFreq(val[0])}
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <Label
                          htmlFor="pass-att-freq-input"
                          className="flex items-center text-sm font-medium"
                        >
                          <span>
                            Passivation Attempt Freq. (&nu;<sub>p</sub>)
                          </span>
                          <Tooltip>
                            <TooltipTrigger
                              aria-label="Passivation attempt frequency help"
                              className="ml-1 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground sm:size-6"
                              type="button"
                            >
                              <CircleQuestionMarkIcon aria-hidden="true" size={16} />
                            </TooltipTrigger>
                            <TooltipContent>
                              Flat rate at which an exposed deposited atom
                              (with at least one empty neighbor) converts to
                              passivated with no energy barrier
                            </TooltipContent>
                          </Tooltip>
                        </Label>
                        <span className="font-mono text-sm text-muted-foreground">
                          {passAttFreq.toExponential(1)}
                        </span>
                      </div>
                      <Slider
                        id="pass-att-freq-input"
                        aria-label="Passivation attempt frequency"
                        min={0}
                        max={1e6}
                        step={1e2}
                        value={[passAttFreq]}
                        onValueChange={(val: number[]) =>
                          setPassAttFreq(val[0])
                        }
                      />
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>
          </div>
          <CardFooter className="mt-auto! flex flex-wrap gap-2 p-0">
            <Button
              type="submit"
              variant="default"
              className="flex-5 rounded-xl bg-brand-strong text-primary-foreground hover:bg-brand-strong/90"
              disabled={!wasmModule}
            >
              {wasmModule
                ? "Run " + (Number(stepsToRun) || 0).toLocaleString() + " steps"
                : "Loading simulator..."}
            </Button>
            {isPaused ? (
              <Button
                type="button"
                variant="outline"
                className="flex-1 rounded-xl"
                onClick={handleResumeSim}
                disabled={!wasmModule}
              >
                Resume
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="flex-1 rounded-xl"
                onClick={handlePauseSim}
                disabled={!wasmModule || !isRunning}
              >
                Pause
              </Button>
            )}
            <Button
              type="button"
              variant="destructive"
              className="flex-1 rounded-xl"
              onClick={handleStopSim}
              disabled={!wasmModule || (!isRunning && !isPaused)}
            >
              Stop
            </Button>
          </CardFooter>
          <div className="space-y-1">
            <Label htmlFor="continue-steps-input" className="text-xs text-muted-foreground">
              Steps to continue
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="continue-steps-input"
                type="number"
                min={1}
                className="flex-1 rounded-xl"
                value={continueSteps}
                onChange={(e) => setContinueSteps(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                className="flex-1 rounded-xl"
                onClick={continueSim}
                disabled={!canContinue}
                title="Run more steps on the current simulation without restarting"
              >
                Continue {(Number(continueSteps) || 0).toLocaleString()} steps
              </Button>
            </div>
          </div>
        </Card>
      </form>
    </>
  )
}
