import { useMemo } from "react";
import { tokenizeHighlights } from "@/lib/highlight";

interface HighlightedTextProps {
  text: string;
  className?: string | undefined;
  highlightClassName?: string | undefined;
}

export function HighlightedText({
  text,
  className,
  highlightClassName = "text-signal",
}: HighlightedTextProps) {
  const parts = useMemo(() => {
    if (!text) return [];
    return tokenizeHighlights(text).map((token, index) => {
      if (token.isHighlighted) {
        return (
          <span key={index} className={highlightClassName}>
            {token.text}
          </span>
        );
      }
      return <span key={index}>{token.text}</span>;
    });
  }, [text, highlightClassName]);

  return <span className={className}>{parts}</span>;
}
