import { pageMetadata } from "@/lib/metadata"

export const metadata = pageMetadata({
  title: "References",
  description:
    "A curated collection of primary literature showing how researchers see, measure, and detect lithium dendrites, organized by technique.",
})

export default function ReferencesLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
