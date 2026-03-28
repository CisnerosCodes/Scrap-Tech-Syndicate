"use client";

import { useState, useEffect } from "react";

interface GlitchTextProps {
  lines: string[];
  interval?: number;
}

export default function GlitchText({ lines, interval = 150 }: GlitchTextProps) {
  const [visibleLines, setVisibleLines] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (currentIndex >= lines.length) return;

    const timer = setTimeout(() => {
      setVisibleLines((prev) => [...prev, lines[currentIndex]]);
      setCurrentIndex((prev) => prev + 1);
    }, interval);

    return () => clearTimeout(timer);
  }, [currentIndex, lines, interval]);

  return (
    <div className="font-mono text-neon-green text-sm space-y-1">
      {visibleLines.map((line, i) => (
        <div key={i} className={i === visibleLines.length - 1 ? "glitch-text" : ""}>
          {line}
        </div>
      ))}
      {currentIndex < lines.length && (
        <span className="inline-block w-2 h-4 bg-neon-green animate-pulse" />
      )}
    </div>
  );
}
