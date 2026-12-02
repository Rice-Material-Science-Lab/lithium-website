"use client"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useChat } from "@ai-sdk/react"
import { Send, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "./button"
import { Input } from "./input"
import { Message, MessageContent } from "@/components/ui/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import { Bubble, BubbleContent } from "./bubble"
import { MemoizedMarkdown } from "../memoized-markdown"

type PendingAsk = { text: string; id: number }

export default function ChatPanelBody({
  anchorRef,
  open,
  floating,
  pending,
  onOpenChange,
  onFloatingChange,
}: {
  anchorRef: React.RefObject<HTMLDivElement | null>
  open: boolean
  floating: boolean
  pending: PendingAsk | null
  onOpenChange: (open: boolean) => void
  onFloatingChange: (floating: boolean) => void
}) {
  const [input, setInput] = useState("")
  const panelRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const sentAsk = useRef(0)

  const { messages, sendMessage, status, error, regenerate } = useChat()
  const busy = status === "streaming" || status === "submitted"
  const busyRef = useRef(busy)
  useEffect(() => {
    busyRef.current = busy
  }, [busy])

  useEffect(() => {
    if (!open) return
    function handleClickOutside(e: MouseEvent) {
      const t = e.target as Node
      if (anchorRef.current?.contains(t) || panelRef.current?.contains(t))
        return
      if (!floating) onOpenChange(false)
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onOpenChange(false)
        onFloatingChange(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [anchorRef, open, floating, onOpenChange, onFloatingChange])

  useEffect(() => {
    if (!pending || pending.id === sentAsk.current) return
    sentAsk.current = pending.id
    if (!busyRef.current) sendMessage({ text: pending.text })
  }, [pending, sendMessage])

  function close() {
    onOpenChange(false)
    onFloatingChange(false)
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [messages])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const text = input.trim()
    if (!text || busy) return
    sendMessage({ text })
    setInput("")
  }

  const panel = open ? (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Ask the Lab"
      className={cn(
        "z-50 flex h-110 flex-col rounded-2xl border border-border bg-card text-card-foreground shadow-lg",
        floating
          ? "fixed right-4 bottom-4 max-h-[calc(100dvh-2rem)] w-[min(24rem,calc(100vw-2rem))] shadow-[0_24px_64px_-20px_rgb(0_0_0/0.45)] sm:right-6 sm:bottom-6"
          : "absolute top-full right-0 mt-3 w-96 max-w-[calc(100vw-2rem)]"
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b border-border px-5 pt-5 pb-3">
        <div>
          <p className="font-heading text-base font-bold text-foreground">
            Ask the Lab
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Ask about the simulation or dendrite science.
          </p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Close chat"
          className="-mt-1 -mr-2 flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <MessageScroller className="h-full">
          <MessageScrollerViewport ref={scrollRef} className="h-full px-4 py-4">
            <MessageScrollerContent className="space-y-4 pb-6">
              {messages.length === 0 && (
                <MessageScrollerItem>
                  <p className="px-1 py-4 text-sm text-muted-foreground">
                    Try asking &ldquo;what does the deposition rate parameter
                    do?&rdquo;
                  </p>
                </MessageScrollerItem>
              )}

              {messages.map((m) => (
                <MessageScrollerItem
                  key={m.id}
                  messageId={m.id}
                  scrollAnchor={m.role === "user"}
                >
                  <Message>
                    <MessageContent>
                      <Bubble
                        variant={m.role === "user" ? "default" : "secondary"}
                        align={m.role === "user" ? "end" : "start"}
                      >
                        <BubbleContent>
                          <div className="overflow-x-auto text-sm leading-relaxed">
                            <span className="dark:text-foreground/90">
                              <MemoizedMarkdown
                                content={m.parts
                                  .map((part) =>
                                    part.type === "text" ? part.text : ""
                                  )
                                  .join("")}
                              />
                            </span>
                          </div>
                        </BubbleContent>
                      </Bubble>
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              ))}

              {busy && messages[messages.length - 1]?.role === "user" && (
                <MessageScrollerItem>
                  <p className="px-1 text-sm text-muted-foreground">
                    Thinking…
                  </p>
                </MessageScrollerItem>
              )}

              {error && (
                <MessageScrollerItem>
                  <div
                    role="alert"
                    className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-foreground"
                  >
                    <p>Something went wrong answering that question.</p>
                    <button
                      type="button"
                      onClick={() => regenerate()}
                      className="font-semibold text-brand underline-offset-4 hover:underline"
                    >
                      Try again
                    </button>
                  </div>
                </MessageScrollerItem>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>
        </MessageScroller>

        <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2">
          <div className="pointer-events-auto">
            <MessageScrollerButton />
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-border p-3"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question…"
          aria-label="Ask a question"
          className="h-9"
        />
        <Button
          type="submit"
          size="icon-sm"
          aria-label="Send message"
          className="size-9"
          disabled={!input.trim() || busy}
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  ) : null

  return (
    <MessageScrollerProvider autoScroll>
      {floating && panel ? createPortal(panel, document.body) : panel}
    </MessageScrollerProvider>
  )
}
