"use client";

/* eslint-disable @next/next/no-img-element -- layered transparent artwork that animates between arrangements */

import { useEffect, useRef, useState } from "react";
import type { DesignDoc } from "@/lib/studio/doc";
import { STUDIO_FONTS } from "@/components/studio/fonts";
import { cn } from "@/lib/utils";

/** Pieces that belong to the wrap, not the arrangement — never draggable. */
const FIXED = new Set(["bq-back", "bq-inner", "bq-stems", "bq-front", "bq-ribbon", "bq-tag", "bq-msg", "bq-from"]);

/**
 * Lightweight HTML render of a bouquet design. Every piece keeps a stable id,
 * so when the recipe changes the flowers glide to their new places. With
 * `onNudge`, flowers can be dragged to rearrange the bouquet.
 */
export function BouquetPreview({
  doc,
  className,
  layout,
  onNudge,
}: {
  doc: DesignDoc;
  className?: string;
  layout?: Record<string, [number, number]>;
  /** Called while dragging a piece: its key and new offset from the automatic spot. */
  onNudge?: (key: string, offset: [number, number]) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [dragging, setDragging] = useState<string | null>(null);
  const drag = useRef<{ key: string; x: number; y: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setScale(Math.min(width / doc.width, height / doc.height));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [doc.width, doc.height]);

  return (
    <div ref={boxRef} className={cn("relative flex items-center justify-center overflow-hidden", className)}>
      {scale > 0 ? (
        <div className="relative shrink-0" style={{ width: doc.width * scale, height: doc.height * scale }}>
          <div className="absolute top-0 left-0 origin-top-left" style={{ width: doc.width, height: doc.height, transform: `scale(${scale})` }}>
            {doc.nodes.map((node) => {
              const key = node.id.startsWith("bq-") ? node.id.slice(3) : node.id;
              const movable = Boolean(onNudge) && node.type === "image" && !FIXED.has(node.id);
              const frame: React.CSSProperties = {
                position: "absolute",
                left: node.x,
                top: node.y,
                width: node.width,
                height: node.height,
                transform: `rotate(${node.rotation}deg)`,
                transformOrigin: "0 0",
                opacity: node.opacity,
                transition:
                  dragging === key
                    ? "none"
                    : "left 0.5s cubic-bezier(0.2,0.8,0.2,1), top 0.5s cubic-bezier(0.2,0.8,0.2,1), width 0.5s ease, height 0.5s ease, transform 0.5s ease, opacity 0.3s",
              };
              if (node.type === "image") {
                return (
                  <div
                    key={node.id}
                    style={{ ...frame, touchAction: movable ? "none" : undefined, zIndex: dragging === key ? 50 : undefined }}
                    className={cn("pp-rise", movable && "cursor-grab active:cursor-grabbing")}
                    onPointerDown={
                      movable
                        ? (e) => {
                            e.preventDefault();
                            e.currentTarget.setPointerCapture(e.pointerId);
                            const [ox, oy] = layout?.[key] ?? [0, 0];
                            drag.current = { key, x: e.clientX, y: e.clientY, ox, oy };
                            setDragging(key);
                          }
                        : undefined
                    }
                    onPointerMove={
                      movable
                        ? (e) => {
                            const d = drag.current;
                            if (!d || d.key !== key) return;
                            onNudge?.(key, [
                              Math.round(Math.max(-800, Math.min(800, d.ox + (e.clientX - d.x) / scale))),
                              Math.round(Math.max(-800, Math.min(800, d.oy + (e.clientY - d.y) / scale))),
                            ]);
                          }
                        : undefined
                    }
                    onPointerUp={
                      movable
                        ? () => {
                            drag.current = null;
                            setDragging(null);
                          }
                        : undefined
                    }
                  >
                    <img
                      src={node.src}
                      alt=""
                      draggable={false}
                      className={cn("h-full w-full select-none", dragging === key && "drop-shadow-[0_12px_18px_rgba(30,42,74,0.35)]")}
                      style={{ transform: node.flipX ? "scaleX(-1)" : undefined }}
                    />
                  </div>
                );
              }
              if (node.type === "text") {
                return (
                  <div
                    key={node.id}
                    style={{
                      ...frame,
                      fontFamily: STUDIO_FONTS[node.fontFamily]?.family,
                      fontSize: node.fontSize,
                      lineHeight: node.lineHeight,
                      color: node.fill,
                      textAlign: node.align,
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere",
                      pointerEvents: "none",
                    }}
                  >
                    {node.text}
                  </div>
                );
              }
              return null;
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
