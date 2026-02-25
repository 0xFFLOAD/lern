export const CANVAS_PADDING = 40;
export const MIN_VIEW_X = 300; // meters
export const MIN_VIEW_Y = 100; // meters

// Common UI tokens can be extended here to keep pages consistent
export const UI = {
  cardRadius: '12px',
};

// Shared visual standard for all canvas graphs.
// New graph components should use these tokens for consistent styling.
export const GRAPH_STYLE = {
  curve: 'rgba(56, 189, 248, 0.85)',
  marker: '#38bdf8',
  launch: '#2563eb',
  vectorPrimary: '#0ea5e9',
  vectorSecondary: '#93c5fd',
  axisAndText: '#ffffff',
  labelFill: '#38bdf8',
  labelFillHover: '#1e3a8a',
  labelStroke: '#334155',
  labelStrokeHover: '#334155',
  labelText: '#334155',
  labelTextHover: '#e5edf8',
};

// Extra bottom padding (in pixels) to ensure ground line and labels are visible
export const BOTTOM_PADDING = 0; // zero padding so x-axis sits at true bottom

export type DrawAxesOptions = {
  minPixelsPerTick?: number;
  minPixelsPerTickY?: number;
  unit?: string;
  centerY?: boolean; // if true, draw horizontal axis at center (for waves)
  posOnly?: boolean; // if true, omit negative ticks/axis segments
  posOnlyY?: boolean; // optional override for Y-axis tick positivity
  showAxisLines?: boolean;
  showXAxisLine?: boolean;
  showYAxisLine?: boolean;
};

// Draw axes with tick marks and numeric labels. Designed to be idempotent
// and inexpensive; call each render pass before drawing overlays.
export function drawAxes(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  scaleX: number,
  scaleY: number,
  canvasWidth: number,
  canvasHeight: number,
  opts: DrawAxesOptions = {}
) {
  const {
    minPixelsPerTick = 50,
    minPixelsPerTickY = minPixelsPerTick,
    unit = 'm',
    centerY = false,
    posOnly = false,
    posOnlyY = posOnly,
    showAxisLines = true,
    showXAxisLine = showAxisLines,
    showYAxisLine = showAxisLines,
  } = opts;

  // Helpers
  const chooseNiceTick = (pxPerUnit: number) => {
    if (!Number.isFinite(pxPerUnit) || pxPerUnit <= 0) return 1; // safe fallback
    // target units per tick so that pixels >= minPixelsPerTick
    const targetUnits = Math.max(1, minPixelsPerTick / pxPerUnit);
    // nice series 1,2,5 * 10^n
    const pow = Math.floor(Math.log10(targetUnits));
    const base = Math.pow(10, pow);
    const candidates = [1, 2, 5, 10].map(v => v * base);
    for (const c of candidates) {
      if (c >= targetUnits) return c;
    }
    return candidates[candidates.length - 1];
  };

  ctx.save();
  ctx.strokeStyle = GRAPH_STYLE.axisAndText;
  ctx.fillStyle = GRAPH_STYLE.axisAndText;
  ctx.lineWidth = 1.4;
  ctx.font = '14px "Spot Mono", monospace';
  ctx.textAlign = 'center';

  // Horizontal axis (x) stretches to the right of the origin; if posOnly,
  // do not draw the segment left of originX.
  const xStart = posOnly ? originX : 0;
  const xEnd = canvasWidth + 2;
  if (showXAxisLine) {
    ctx.beginPath();
    ctx.moveTo(xStart, originY);
    ctx.lineTo(xEnd, originY);
    ctx.stroke();
  }

  const pxPerUnitX = scaleX;
  const tickUnitsX = chooseNiceTick(pxPerUnitX);
  const firstTick = 0; // start at 0m
  // Draw ticks to the right — compute tick spacing in pixels, guard against bad values
  const tickPxX = tickUnitsX * pxPerUnitX;
  if (Number.isFinite(tickPxX) && tickPxX > 0) {
    const maxTicks = Math.ceil((xEnd - xStart) / tickPxX) + 2;
    for (let i = 0; i < maxTicks; i++) {
      const u = firstTick + i * tickUnitsX;
      if (posOnly && u < 0) continue;
      const x = originX + u * scaleX;
      if (x > xEnd) break;
      ctx.beginPath();
      ctx.moveTo(x, originY - 6);
      ctx.lineTo(x, originY + 6);
      ctx.stroke();
      if (u !== 0) {
        ctx.fillText(`${u}${unit}`, x, originY + 18);
      }
    }
  }

  // Vertical axis (y) - draw only upward from origin if posOnly is set
  const yStart = posOnlyY ? originY : canvasHeight;
  const yEnd = 0;
  if (showYAxisLine) {
    ctx.beginPath();
    ctx.moveTo(originX, yEnd);
    ctx.lineTo(originX, yStart);
    ctx.stroke();
  }

  // For centerY (like waves) we draw symmetric ticks around center
  if (centerY) {
    const pxPerUnitY = scaleY;
    const tickUnitsY = chooseNiceTick((pxPerUnitY / minPixelsPerTickY) * minPixelsPerTick);
    const tickPxY = tickUnitsY * pxPerUnitY;
    if (Number.isFinite(tickPxY) && tickPxY > 0) {
      const maxUp = Math.ceil(originY / tickPxY) + 2;
      const maxDown = Math.ceil((canvasHeight - originY) / tickPxY) + 2;

      for (let n = -maxDown; n <= maxUp; n++) {
        if (posOnlyY && n < 0) continue;
        const y = originY - n * tickUnitsY * pxPerUnitY;
        if (y < yEnd || y > canvasHeight) continue;
        ctx.beginPath();
        ctx.moveTo(originX - 6, y);
        ctx.lineTo(originX + 6, y);
        ctx.stroke();
        // choose label position; flip to right side if it would be cut off
        let labelX = originX - 26;
        if (labelX < 0) labelX = originX + 26;
        if (n !== 0) ctx.fillText(`${(n * tickUnitsY).toFixed(0)}${unit}`, labelX, y + 4);
      }
    }
  } else {
    const pxPerUnitY = scaleY;
    const tickUnitsY = chooseNiceTick((pxPerUnitY / minPixelsPerTickY) * minPixelsPerTick);
    const tickPxY = tickUnitsY * pxPerUnitY;
    if (Number.isFinite(tickPxY) && tickPxY > 0) {
      const maxTicksY = Math.ceil(originY / tickPxY) + 2;
      for (let i = 0; i < maxTicksY; i++) {
        const u = i * tickUnitsY;
        const y = originY - u * scaleY;
        if (y < yEnd) break;
        ctx.beginPath();
        ctx.moveTo(originX - 6, y);
        ctx.lineTo(originX + 6, y);
        ctx.stroke();
        // choose label position to avoid clipping
        let labelX = originX - 10;
        let align: CanvasTextAlign = 'right';
        if (labelX < 0) {
          labelX = originX + 10;
          align = 'left';
        }
        ctx.textAlign = align;
        if (u !== 0) {
          ctx.fillText(`${u}${unit}`, labelX, y + 4);
        }
        ctx.textAlign = 'center';
      }
    }
  }

  ctx.restore();
}
