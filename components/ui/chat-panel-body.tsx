"use client"

import { useCallback, useEffect, useId, useRef, useState } from "react"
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
  const inputId = useId()
  const [input, setInput] = useState("")
  const panelRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const lastFocusedRef = useRef<HTMLElement | null>(null)
  const sentAsk = useRef(0)

  const { messages, sendMessage, status, error, regenerate } = useChat()
  const busy = status === "streaming" || status === "submitted"
  const busyRef = useRef(busy)
  useEffect(() => {
    busyRef.current = busy
  }, [busy])

  const close = useCallback(() => {
    onOpenChange(false)
    onFloatingChange(false)
    const target = lastFocusedRef.current
    lastFocusedRef.current = null
    requestAnimationFrame(() => {
      if (target?.isConnected) target.focus()
    })
  }, [onOpenChange, onFloatingChange])

  // Remember what had focus only when the panel opens. Switching between
  // docked and floating keeps the panel open, so the original trigger stays.
  useEffect(() => {
    if (!open) return
    lastFocusedRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
  }, [open])

  useEffect(() => {
    if (!open) return
    requestAnimationFrame(() => inputRef.current?.focus())

    function handleClickOutside(e: MouseEvent) {
      const t = e.target as Node
      if (anchorRef.current?.contains(t) || panelRef.current?.contains(t))
        return
      if (!floating) close()
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault()
        close()
        return
      }
      if (e.key === "Tab" && floating && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [anchorRef, open, floating, close])

  useEffect(() => {
    if (!pending || pending.id === sentAsk.current) return
    sentAsk.current = pending.id
    if (!busyRef.current) sendMessage({ text: pending.text })
  }, [pending, sendMessage])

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
        "z-50 flex h-[min(27.5rem,calc(100dvh-6rem))] flex-col rounded-2xl border border-border bg-card text-card-foreground shadow-xl",
        floating
          ? "fixed right-4 bottom-4 max-h-[calc(100dvh-2rem)] w-[min(24rem,calc(100vw-2rem))] sm:right-6 sm:bottom-6"
          : "absolute top-full right-0 mt-3 w-96 max-w-[calc(100vw-2rem)]"
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b border-border px-5 pt-4 pb-3">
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
          className="-mt-1.5 -mr-2.5 flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <MessageScroller className="h-full">
          <MessageScrollerViewport ref={scrollRef} className="h-full px-4 py-4">
            <MessageScrollerContent
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              className="space-y-4 pb-6"
            >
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
                          <div
                            className={cn(
                              "overflow-x-auto text-sm leading-relaxed",
                              m.role === "user"
                                ? "[&_a]:text-primary-foreground"
                                : "dark:text-foreground/90 [&_a]:text-brand"
                            )}
                          >
                            <MemoizedMarkdown
                              content={m.parts
                                .map((part) =>
                                  part.type === "text" ? part.text : ""
                                )
                                .join("")}
                            />
                          </div>
                        </BubbleContent>
                      </Bubble>
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              ))}

              {busy && messages[messages.length - 1]?.role === "user" && (
                <MessageScrollerItem>
                  <p
                    role="status"
                    className="px-1 text-sm text-muted-foreground"
                  >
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
                      className="inline-flex min-h-11 items-center font-semibold text-brand underline-offset-4 hover:underline sm:min-h-8"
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
        className="space-y-1.5 border-t border-border p-3"
      >
        <label
          htmlFor={inputId}
          className="block text-xs font-medium text-muted-foreground"
        >
          Your question
        </label>
        <div className="flex items-center gap-2">
          <Input
            id={inputId}
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question…"
            className="h-11"
          />
          <Button
            type="submit"
            size="icon-lg"
            aria-label="Send message"
            className="shrink-0 bg-brand-strong text-primary-foreground hover:bg-brand-strong/90"
            disabled={!input.trim() || busy}
          >
            <Send aria-hidden="true" className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  ) : null

  return (
    <MessageScrollerProvider autoScroll>
      {floating && panel ? createPortal(panel, document.body) : panel}
    </MessageScrollerProvider>
  )
}
