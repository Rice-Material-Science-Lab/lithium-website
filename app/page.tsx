import HomepageClientView from "@/components/pages/homepage/home"
import { DEFAULT_TITLE, pageMetadata } from "@/lib/metadata"

export const metadata = pageMetadata({
  title: DEFAULT_TITLE,
  description:
    "An interactive guide to why lithium-ion batteries fail, what grows inside them, and how researchers are working to stop lithium dendrites.",
  absoluteTitle: true,
})

export default function Page() {
  return <HomepageClientView />
}
