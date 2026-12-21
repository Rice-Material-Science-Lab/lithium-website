import SimPageClientView from "@/components/pages/sim-page/sim"
import { pageMetadata } from "@/lib/metadata"

export const metadata = pageMetadata({
  title: "Simulation",
  description:
    "Interactive in-browser Lattice Kinetic Monte Carlo (LKMC) simulator of lithium electrodeposition, dendrite growth, and SEI passivation on a 2D hexagonal lattice.",
})

export default function Page() {
  return <SimPageClientView />
}
