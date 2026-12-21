"use client"

import { useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { MessageSquare } from "lucide-react"
import { ASK_THE_LAB_EVENT, type AskTheLabDetail } from "@/lib/ask-the-lab"
import { Button } from "./button"

// Loaded on first open so highlight.js and the AI SDK stay out of the first load.
const ChatPanelBody = dynamic(() => import("./chat-panel-body"), {
  ssr: false,
})

type PendingAsk = { text: string; id: number }

export default function ChatPanel() {
  const ref = useRef<HTMLDivElement>(null)
  const [started, setStarted] = useState(false)
  const [open, setOpen] = useState(false)
  const [floating, setFloating] = useState(false)
  const [pending, setPending] = useState<PendingAsk | null>(null)

  useEffect(() => {
    function handleAsk(e: Event) {
      const { question } = (e as CustomEvent<AskTheLabDetail>).detail
      setStarted(true)
      setFloating(true)
      setOpen(true)
      if (question) {
        setPending((prev) => ({ text: question, id: (prev?.id ?? 0) + 1 }))
      }
    }
    window.addEventListener(ASK_THE_LAB_EVENT, handleAsk)
    return () => window.removeEventListener(ASK_THE_LAB_EVENT, handleAsk)
  }, [])

  return (
    <div className="relative" ref={ref}>
      <Button
        variant="ghost"
        size="icon"
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`hover:bg-primary-foreground/10 focus-visible:outline-primary-foreground ${open ? "text-primary-foreground" : "text-primary-foreground/80 hover:text-primary-foreground"}`}
        onClick={() => {
          setStarted(true)
          setFloating(false)
          setOpen((prev) => !(prev && !floating))
        }}
        aria-label="Ask the Lab chat"
      >
        <MessageSquare aria-hidden="true" className="h-5 w-5" />
      </Button>

      {started ? (
        <ChatPanelBody
          anchorRef={ref}
          open={open}
          floating={floating}
          pending={pending}
          onOpenChange={setOpen}
          onFloatingChange={setFloating}
        />
      ) : null}
    </div>
  )
}
