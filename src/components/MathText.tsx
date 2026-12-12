"use client";

import { useMemo, type ReactNode } from "react";
import { parseInlineMarkdownRuns, parseMathSegments } from "@/lib/math";

function renderFormattedText(text: string, keyPrefix: string): ReactNode {
  const runs = parseInlineMarkdownRuns(text);
  if (runs.length === 1 && !runs[0].italic && !runs[0].bold) return text;
  return runs.map((run, idx) => {
    const k = `${keyPrefix}-${idx}`;
    if (run.bold) return <strong key={k}>{run.text}</strong>;
    if (run.italic) return <em key={k}>{run.text}</em>;
    return <span key={k}>{run.text}</span>;
  });
}

export function MathText({
  text,
  className,
  style,
}: {
  text: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const segments = useMemo(() => parseMathSegments(text), [text]);

  if (!text) return null;

  // Optimization: If no math was parsed, return formatted text directly
  if (segments.length === 1 && segments[0].type === "text") {
    return (
      <span className={className} style={style}>
        {renderFormattedText(segments[0].text, "t0")}
      </span>
    );
  }

  return (
    <span className={className} style={style}>
      {segments.map((seg, i) =>
        seg.type === "text" ? (
          <span key={i}>{renderFormattedText(seg.text, `t${i}`)}</span>
        ) : (
          <span
            key={i}
            className={seg.display ? "math-display my-1.5 block text-center" : "math-inline mx-0.5"}
            dangerouslySetInnerHTML={{ __html: seg.html }}
          />
        ),
      )}
    </span>
  );
}
