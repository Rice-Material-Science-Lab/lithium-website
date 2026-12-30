import { useTheme } from "next-themes"
import { useState, useEffect, useRef } from "react"

const LIGHT_SRC = "/videos/lithium-dendrites-light.mp4"
const DARK_SRC = "/videos/lithium-dendrites-dark.mp4"

const videoClass =
  "col-start-1 row-start-1 transform-[rotateX(20deg)_rotateY(20deg)] perspective-[1000px] origin-center scale-[1.5]"

export default function DendriteVideos({ paused = false }: { paused?: boolean }) {
  const { resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const isDark = resolvedTheme === "dark"

  const lightRef = useRef<HTMLVideoElement>(null)
  const darkRef = useRef<HTMLVideoElement>(null)
  const lastActiveRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    const handle = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(handle)
  }, [])

  useEffect(() => {
    if (!mounted) return

    const light = lightRef.current
    const dark = darkRef.current
    if (!light || !dark) return

    if (paused) {
      light.pause()
      dark.pause()
      return
    }

    const active = isDark ? dark : light
    const inactive = isDark ? light : dark

    // Only one video plays at a time, so on a theme switch hand the playing
    // position over to the newly visible video instead of resuming it from
    // wherever it was left (or from the start, if it never loaded).
    const previous = lastActiveRef.current
    if (previous && previous !== active) {
      const duration = active.duration
      let target = previous.currentTime
      if (Number.isFinite(duration) && duration > 0) target %= duration
      active.currentTime = target
    }
    lastActiveRef.current = active

    inactive.pause()
    if (active.paused) active.play().catch(() => {})

    const sync = () => {
      if (active.paused) active.play().catch(() => {})
    }

    const id = window.setInterval(sync, 1000)
    return () => window.clearInterval(id)
  }, [mounted, isDark, paused])

  if (!mounted) return null

  return (
    <div className="pointer-events-none absolute inset-0 grid h-full w-full">
      <video
        ref={lightRef}
        width={1920}
        height={1080}
        autoPlay={!paused && !isDark}
        loop
        muted
        playsInline
        preload={isDark ? "none" : "auto"}
        style={{ opacity: isDark ? 0 : 1 }}
        className={videoClass}
      >
        <source src={LIGHT_SRC} type="video/mp4" />
      </video>
      <video
        ref={darkRef}
        width={1920}
        height={1080}
        autoPlay={!paused && isDark}
        loop
        muted
        playsInline
        preload={isDark ? "auto" : "none"}
        style={{ opacity: isDark ? 1 : 0 }}
        className={videoClass}
      >
        <source src={DARK_SRC} type="video/mp4" />
      </video>
    </div>
  )
}