import LibraryClientView from "@/components/pages/library"
import { pageMetadata } from "@/lib/metadata"

export const metadata = pageMetadata({
  title: "Library",
  description:
    "Watch simulated and experimental footage of lithium dendrite growth and explore case studies of notable real-world battery incidents.",
})

export default function Page() {
  return <LibraryClientView />
}
