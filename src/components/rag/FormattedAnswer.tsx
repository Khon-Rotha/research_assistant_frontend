"use client";

import React, { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";
import type { RAGCitation } from "@/types/api";
import { cn, getSafeExternalUrl } from "@/lib/utils";

interface FormattedAnswerProps {
  content: string;
  citations?: RAGCitation[];
  isStreaming?: boolean;
  className?: string;
}

const CITATION_TOKEN_RE = /(\[S\d+\])/g;

function renderWithCitationBadges(
  children: React.ReactNode,
  citationsByNum: Map<number, RAGCitation>,
): React.ReactNode {
  return React.Children.map(children, (child, idx) => {
    if (typeof child === "string") {
      if (!child.includes("[S")) return child;
      const parts = child.split(CITATION_TOKEN_RE);
      return parts.map((part, pIdx) => {
        const match = /^\[S(\d+)\]$/.exec(part);
        if (!match) return part;
        const num = Number(match[1]);
        const cite = citationsByNum.get(num);
        const safeUrl =
          cite?.source_type === "web_search" && cite.url
            ? getSafeExternalUrl(cite.url)
            : null;
        const tooltip = cite
          ? `${cite.document_name}${cite.section_title ? ` — ${cite.section_title}` : ""}`
          : part;

        if (safeUrl) {
          return (
            <a
              key={`cite-${idx}-${pIdx}`}
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={tooltip}
              className="mx-0.5 inline-flex align-baseline items-center rounded-md border border-brand-primary/25 bg-brand-primary-light px-1.5 py-0 text-[11px] font-semibold leading-5 text-brand-primary no-underline transition-colors hover:bg-brand-primary hover:text-brand-primary-fg"
            >
              S{num}
            </a>
          );
        }

        return (
          <span
            key={`cite-${idx}-${pIdx}`}
            title={tooltip}
            className="mx-0.5 inline-flex align-baseline items-center rounded-md border border-brand-primary/20 bg-brand-primary-light/80 px-1.5 py-0 text-[11px] font-semibold leading-5 text-brand-primary"
          >
            S{num}
          </span>
        );
      });
    }

    if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.props?.children) {
      return React.cloneElement(child, {
        ...child.props,
        children: renderWithCitationBadges(child.props.children, citationsByNum),
      });
    }

    return child;
  });
}

export function FormattedAnswer({
  content,
  citations = [],
  isStreaming = false,
  className,
}: FormattedAnswerProps) {
  const citationsByNum = useMemo(() => {
    const map = new Map<number, RAGCitation>();
    for (const cite of citations) {
      map.set(cite.source_number, cite);
    }
    return map;
  }, [citations]);

  const components = useMemo<Components>(
    () => ({
      h1: ({ children }) => (
        <h2 className="mt-4 mb-2 border-b border-border-subtle pb-1.5 text-base font-bold tracking-tight text-fg-primary first:mt-0">
          {renderWithCitationBadges(children, citationsByNum)}
        </h2>
      ),
      h2: ({ children }) => (
        <h3 className="mt-4 mb-2 flex items-center gap-2 text-[15px] font-bold tracking-tight text-fg-primary first:mt-0">
          <span className="inline-block h-4 w-1 shrink-0 rounded-full bg-brand-primary" />
          <span>{renderWithCitationBadges(children, citationsByNum)}</span>
        </h3>
      ),
      h3: ({ children }) => (
        <h4 className="mt-3.5 mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-fg-primary first:mt-0">
          <span className="inline-block h-3.5 w-1 shrink-0 rounded-full bg-brand-primary/70" />
          <span>{renderWithCitationBadges(children, citationsByNum)}</span>
        </h4>
      ),
      p: ({ children }) => (
        <p className="my-2 text-sm leading-relaxed text-fg-primary first:mt-0 last:mb-0">
          {renderWithCitationBadges(children, citationsByNum)}
        </p>
      ),
      ul: ({ children }) => (
        <ul className="my-2.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-fg-primary marker:text-brand-primary">
          {children}
        </ul>
      ),
      ol: ({ children }) => (
        <ol className="my-2.5 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-fg-primary marker:font-semibold marker:text-brand-primary">
          {children}
        </ol>
      ),
      li: ({ children }) => (
        <li className="pl-0.5">
          {renderWithCitationBadges(children, citationsByNum)}
        </li>
      ),
      strong: ({ children }) => (
        <strong className="font-semibold text-fg-primary">
          {renderWithCitationBadges(children, citationsByNum)}
        </strong>
      ),
      blockquote: ({ children }) => (
        <blockquote className="my-3 rounded-r-xl border-l-3 border-brand-primary bg-brand-primary-light/35 px-3.5 py-2.5 text-sm italic text-fg-primary">
          {children}
        </blockquote>
      ),
      table: ({ children }) => (
        <div className="my-3 overflow-x-auto rounded-xl border border-border-subtle bg-bg-app/50">
          <table className="w-full border-collapse text-left text-xs">
            {children}
          </table>
        </div>
      ),
      thead: ({ children }) => (
        <thead className="border-b border-border-subtle bg-bg-muted/80 text-[11px] font-semibold uppercase tracking-wide text-fg-secondary">
          {children}
        </thead>
      ),
      tbody: ({ children }) => (
        <tbody className="divide-y divide-border-subtle">{children}</tbody>
      ),
      tr: ({ children }) => (
        <tr className="transition-colors hover:bg-bg-muted/40">{children}</tr>
      ),
      th: ({ children }) => <th className="px-3 py-2 font-semibold">{children}</th>,
      td: ({ children }) => (
        <td className="px-3 py-2 align-top leading-relaxed text-fg-primary">
          {renderWithCitationBadges(children, citationsByNum)}
        </td>
      ),
      hr: () => <hr className="my-3 border-border-subtle" />,
      code: ({ className: codeClassName, children }) => {
        const isBlock = Boolean(codeClassName?.includes("language-"));
        if (isBlock) {
          return (
            <code className={cn("font-mono text-xs leading-relaxed", codeClassName)}>
              {children}
            </code>
          );
        }
        return (
          <code className="rounded bg-bg-muted px-1.5 py-0.5 font-mono text-[12px] font-medium text-brand-primary">
            {children}
          </code>
        );
      },
      pre: ({ children }) => (
        <pre className="my-2.5 overflow-x-auto rounded-xl border border-border-subtle bg-bg-muted/80 p-3 text-xs text-fg-primary">
          {children}
        </pre>
      ),
      a: ({ href, children }) => {
        const safe = href ? getSafeExternalUrl(href) : null;
        if (!safe) return <span>{children}</span>;
        return (
          <a
            href={safe}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-brand-primary underline decoration-brand-primary/40 underline-offset-2 hover:decoration-brand-primary"
          >
            {children}
          </a>
        );
      },
    }),
    [citationsByNum],
  );

  return (
    <div className={cn("min-w-0 break-words", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
      {isStreaming ? (
        <span
          aria-hidden="true"
          className="ml-1 inline-block h-4 w-1.5 animate-pulse rounded-xs bg-brand-primary align-middle"
        />
      ) : null}
    </div>
  );
}
