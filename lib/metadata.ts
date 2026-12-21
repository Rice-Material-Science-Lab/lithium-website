import type { Metadata } from "next"

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : undefined)

export const SITE_NAME = "Battery Dendrites"
export const DEFAULT_TITLE = "Battery Dendrites — An Educational Resource"
export const DEFAULT_DESCRIPTION =
  "An interactive educational resource on lithium metal battery dendrites, why batteries fail, and how researchers study them — featuring an in-browser Lattice Kinetic Monte Carlo (LKMC) simulator. Built by students in collaboration with Professor Ming Tang's Mesoscale Materials Science Group at Rice University."

export const OG_IMAGE = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "Rice University logo",
} as const

export function pageMetadata({
  title,
  description,
  absoluteTitle = false,
}: {
  title: string
  description: string
  absoluteTitle?: boolean
}): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [OG_IMAGE],
    },
  }
}
