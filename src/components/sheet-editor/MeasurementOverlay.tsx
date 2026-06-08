// Phase 2 — Measurement overlay for the selected placement.
// Shows W×H labels + gap distances to nearest neighbor / sheet edge.

import * as React from "react";
import type { Rect } from "@/lib/sheet-editor/geometry";

interface Props {
  selected: Rect | null;
  others: Rect[];
  sheetW: number;
  sheetH: number;
  gripper: number;
  pxPerIn: number;
}

const fmt = (v: number) => `${v.toFixed(2)}″`;

export default function MeasurementOverlay({ selected, others, sheetW, sheetH, gripper, pxPerIn }: Props) {
  if (!selected) return null;
  const s = selected;
  // gaps to nearest neighbor on each side, fallback to sheet edge
  const left = (() => {
    let best = s.x; // distance to sheet left
    for (const o of others) {
      if (o.y + o.h <= s.y || o.y >= s.y + s.h) continue;
      const d = s.x - (o.x + o.w);
      if (d >= 0 && d < best) best = d;
    }
    return best;
  })();
  const right = (() => {
    let best = sheetW - (s.x + s.w);
    for (const o of others) {
      if (o.y + o.h <= s.y || o.y >= s.y + s.h) continue;
      const d = o.x - (s.x + s.w);
      if (d >= 0 && d < best) best = d;
    }
    return best;
  })();
  const top = (() => {
    let best = s.y - gripper;
    for (const o of others) {
      if (o.x + o.w <= s.x || o.x >= s.x + s.w) continue;
      const d = s.y - (o.y + o.h);
      if (d >= 0 && d < best) best = d;
    }
    return best;
  })();
  const bot = (() => {
    let best = sheetH - (s.y + s.h);
    for (const o of others) {
      if (o.x + o.w <= s.x || o.x >= s.x + s.w) continue;
      const d = o.y - (s.y + s.h);
      if (d >= 0 && d < best) best = d;
    }
    return best;
  })();

  const px = (v: number) => v * pxPerIn;
  const cx = px(s.x + s.w / 2);
  const cy = px(s.y + s.h / 2);
  const tag = (x: number, y: number, label: string, key: string) => (
    <g key={key} pointerEvents="none">
      <rect x={x - label.length * 3.2 - 3} y={y - 7} width={label.length * 6.4 + 6} height={13} rx={2} fill="#1e293b" fillOpacity={0.88} />
      <text x={x} y={y + 3} fontSize={10} fontWeight={600} fill="#fff" textAnchor="middle">{label}</text>
    </g>
  );

  return (
    <g pointerEvents="none">
      {/* size labels (centered on edges) */}
      {tag(cx, px(s.y) - 6, fmt(s.w), "w")}
      {tag(px(s.x) - 18, cy, fmt(s.h), "h")}
      {/* gap arrows */}
      {left > 0.0625 && (
        <>
          <line x1={px(s.x - left)} y1={cy} x2={px(s.x)} y2={cy} stroke="#22c55e" strokeWidth={1} markerStart="url(#arr)" markerEnd="url(#arr)" />
          {tag(px(s.x - left / 2), cy + 10, fmt(left), "gL")}
        </>
      )}
      {right > 0.0625 && (
        <>
          <line x1={px(s.x + s.w)} y1={cy} x2={px(s.x + s.w + right)} y2={cy} stroke="#22c55e" strokeWidth={1} markerStart="url(#arr)" markerEnd="url(#arr)" />
          {tag(px(s.x + s.w + right / 2), cy + 10, fmt(right), "gR")}
        </>
      )}
      {top > 0.0625 && (
        <>
          <line x1={cx} y1={px(s.y - top)} x2={cx} y2={px(s.y)} stroke="#22c55e" strokeWidth={1} markerStart="url(#arr)" markerEnd="url(#arr)" />
          {tag(cx + 18, px(s.y - top / 2), fmt(top), "gT")}
        </>
      )}
      {bot > 0.0625 && (
        <>
          <line x1={cx} y1={px(s.y + s.h)} x2={cx} y2={px(s.y + s.h + bot)} stroke="#22c55e" strokeWidth={1} markerStart="url(#arr)" markerEnd="url(#arr)" />
          {tag(cx + 18, px(s.y + s.h + bot / 2), fmt(bot), "gB")}
        </>
      )}
    </g>
  );
}
