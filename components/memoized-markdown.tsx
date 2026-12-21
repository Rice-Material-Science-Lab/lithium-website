import React, {
  memo,
  useEffect,
  useMemo,
  ComponentPropsWithoutRef,
} from "react";
import ReactMarkdown, { Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { remarkExtendedTable } from "remark-extended-table";

const markdownComponents: Components = {
  table: ({ children }) => (
    <table className="w-full my-4 border border-collapse border-border">
      {children}
    </table>
  ),
  thead: ({ children }) => (
    <thead className="bg-muted text-foreground">
      {children}
    </thead>
  ),
  tbody: ({ children }) => <tbody>{children}</tbody>,
  tr: ({ children }) => (
    <tr className="border border-border even:bg-muted/50">
      {children}
    </tr>
  ),
  th: ({ children }) => (
    <th className="px-4! py-2! font-semibold text-left border border-border">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="px-4! py-2! border border-border">
      {children}
    </td>
  ),
  h1: ({ children }) => (
    <>
      <h1 className="mt-6! mb-2! text-4xl font-bold">{children}</h1>
      <hr className="mb-4! border-border" />
    </>
  ),
  h2: ({ children }) => (
    <>
      <h2 className="mt-5! mb-2! text-3xl font-bold">{children}</h2>
      <hr className="mb-4! border-border" />
    </>
  ),
  h3: ({ children }) => (
    <>
      <h3 className="mt-4! mb-2! text-2xl font-bold">{children}</h3>
      <hr className="mb-4! border-border" />
    </>
  ),
  h4: ({ children }) => (
    <>
      <h4 className="mt-3! mb-2! text-xl font-bold">{children}</h4>
      <hr className="mb-3! border-border" />
    </>
  ),
  h5: ({ children }) => (
    <h5 className="mt-2! mb-2! text-lg font-bold">{children}</h5>
  ),
  h6: ({ children }) => (
    <h6 className="mt-1! mb-2! text-base font-bold">{children}</h6>
  ),
  p: ({ children }) => <p>{children}</p>,
  code: ({
    className,
    children,
    ...props
  }: ComponentPropsWithoutRef<"code">) => {
    const match = /language-(\w+)/.exec(className || "");
    const isInline = !className;

    return !isInline && match ? (
      <pre className="my-2! overflow-x-auto rounded-lg bg-muted/60 p-3 dark:bg-transparent">
        <code className={className} {...props}>
          {children}
        </code>
      </pre>
    ) : (
      <code
        className="rounded-md bg-muted px-1.5! py-0.5! text-foreground"
        {...props}
      >
        {children}
      </code>
    );
  },
  a: ({ children, href }) => (
    <a href={href} className="inline text-sm text-current underline underline-offset-2">
      {children}
    </a>
  ),
  ul: ({ children }) => <ul className="list-disc pl-6!">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal pl-6!">{children}</ol>,
  li: ({ children }) => <li>{children}</li>,
};

const markdownPlugins = [remarkGfm, remarkExtendedTable];
const markdownRehypePlugins = [rehypeHighlight];

let hljsThemeRefs = 0;
let hljsLinkEl: HTMLLinkElement | null = null;
let hljsObserver: MutationObserver | null = null;

function mountHljsTheme() {
  if (hljsThemeRefs === 0) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.id = "highlight-js-theme";
    const updateTheme = () => {
      const isDark = document.documentElement.classList.contains("dark");
      link.href = isDark
        ? "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/styles/tomorrow-night-blue.min.css"
        : "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/styles/github.min.css";
    };
    updateTheme();
    document.head.appendChild(link);
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    hljsLinkEl = link;
    hljsObserver = observer;
  }
  hljsThemeRefs += 1;

  return () => {
    hljsThemeRefs -= 1;
    if (hljsThemeRefs === 0) {
      hljsObserver?.disconnect();
      hljsLinkEl?.remove();
      hljsObserver = null;
      hljsLinkEl = null;
    }
  };
}

export const MemoizedMarkdown = memo(function MemoizedMarkdown({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  useEffect(() => mountHljsTheme(), []);

  const renderedMarkdown = useMemo(
    () => (
      <ReactMarkdown
        rehypePlugins={markdownRehypePlugins}
        remarkPlugins={markdownPlugins}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
    ),
    [content]
  );

  return (
    <div className={`${className ?? ""}`}>{renderedMarkdown}</div>
  );
});