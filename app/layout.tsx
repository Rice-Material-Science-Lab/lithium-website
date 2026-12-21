import { Geist_Mono, Lato, Cormorant_Garamond } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils"
import { TooltipProvider } from "@/components/ui/tooltip"
import type { Metadata, Viewport } from "next"
import Navbar from "@/components/ui/navbar"
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  OG_IMAGE,
  SITE_NAME,
  SITE_URL,
} from "@/lib/metadata"

export const metadata: Metadata = {
  ...(SITE_URL ? { metadataBase: new URL(SITE_URL) } : {}),
  title: {
    template: `%s | ${SITE_NAME}`,
    default: DEFAULT_TITLE,
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: "Battery Dendrites Student Team" }],
  creator: "Battery Dendrites Student Team",
  keywords: [
    "lithium dendrites",
    "battery dendrites",
    "lithium-ion battery",
    "lithium metal battery",
    "battery safety",
    "thermal runaway",
    "LKMC",
    "Kinetic Monte Carlo",
    "electrodeposition",
    "SEI",
    "Rice University",
    "Ming Tang",
    "materials science",
  ],
  category: "education",
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#00205b" },
    { media: "(prefers-color-scheme: dark)", color: "#091226" },
  ],
  colorScheme: "light dark",
}


const cormorantHeading = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-heading",
})

const lato = Lato({
  subsets: ["latin"],
  weight: ["400", "700", "900"],
  style: ["normal", "italic"],
  variable: "--font-sans",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        lato.variable,
        cormorantHeading.variable
      )}
    >
      <body className="relative min-h-dvh">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-100 focus:inline-flex focus:h-10 focus:items-center focus:rounded-full focus:bg-brand focus:px-4 focus:text-sm focus:font-semibold focus:text-brand-foreground focus:shadow-lg"
        >
          Skip to main content
        </a>
        <ThemeProvider>
          <TooltipProvider>
            <Navbar />
            {children}
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}