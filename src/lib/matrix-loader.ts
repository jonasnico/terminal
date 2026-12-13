export interface MatrixLoaderOptions {
  rows?: number;
  direction?: "top-to-bottom" | "left-to-right";
  mode?: "greek" | "katakana";
}

const LINE_HEIGHT = 20;
const CHARACTER_WIDTH = 9.6;

function generateGlyph(mode: "greek" | "katakana"): string {
  if (mode === "greek") {
    const isUppercase = Math.random() < 0.5;
    const code = isUppercase
      ? 0x0391 + Math.floor(Math.random() * (0x03a9 - 0x0391 + 1))
      : 0x03b1 + Math.floor(Math.random() * (0x03c9 - 0x03b1 + 1));
    return String.fromCharCode(code);
  }

  const code = 0x30a0 + Math.floor(Math.random() * (0x30ff - 0x30a0 + 1));
  return String.fromCharCode(code);
}

export function mountMatrixLoader(
  canvas: HTMLCanvasElement,
  options: MatrixLoaderOptions = {}
): () => void {
  const ctx = canvas.getContext("2d");
  const parent = canvas.parentElement;
  if (!ctx || !parent) return () => {};

  const { rows = 25, direction = "top-to-bottom", mode = "greek" } = options;
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let cssWidth = 0;
  let cssHeight = rows * LINE_HEIGHT;
  let positions: number[] = [];
  let intervalId: number | null = null;
  let themeTextColor = "#ffffff";
  let fontFamily = "monospace";

  const refreshTheme = () => {
    const computed = getComputedStyle(document.documentElement);
    themeTextColor = computed.getPropertyValue("--theme-text").trim() || "#ffffff";
    fontFamily = computed.getPropertyValue("--font-family-mono").trim() || "monospace";
  };

  const drawFrame = () => {
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    ctx.globalCompositeOperation = "source-over";
    ctx.textBaseline = "top";
    ctx.font = `16px ${fontFamily}`;
    ctx.fillStyle = themeTextColor;

    if (direction === "top-to-bottom") {
      for (let i = 0; i < positions.length; i++) {
        const y = positions[i];
        const x = i * CHARACTER_WIDTH;
        ctx.fillText(generateGlyph(mode), x, y);
        positions[i] = y > cssHeight + Math.random() * 1000 ? 0 : y + LINE_HEIGHT;
      }
    } else {
      for (let i = 0; i < positions.length; i++) {
        const x = positions[i];
        const y = i * LINE_HEIGHT;
        ctx.fillText(generateGlyph(mode), x, y);
        positions[i] = x > cssWidth + Math.random() * 1000 ? 0 : x + CHARACTER_WIDTH;
      }
    }
  };

  const resizeCanvas = () => {
    const dpr = window.devicePixelRatio || 1;
    cssWidth = parent.clientWidth || 300;
    cssHeight = rows * LINE_HEIGHT;

    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    canvas.width = Math.floor(cssWidth * dpr);
    canvas.height = Math.floor(cssHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count =
      direction === "top-to-bottom"
        ? Math.max(1, Math.floor(cssWidth / CHARACTER_WIDTH))
        : rows;
    positions = Array<number>(count).fill(0);

    if (reducedMotionQuery.matches) {
      drawFrame();
    }
  };

  const stop = () => {
    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  };

  const start = () => {
    if (intervalId !== null || document.hidden || reducedMotionQuery.matches) {
      return;
    }
    intervalId = window.setInterval(drawFrame, 50);
  };

  const handleStateChange = () => {
    if (document.hidden || reducedMotionQuery.matches) {
      stop();
    } else {
      start();
    }
  };

  refreshTheme();
  resizeCanvas();
  start();

  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("theme-change", refreshTheme);
  document.addEventListener("visibilitychange", handleStateChange);
  reducedMotionQuery.addEventListener("change", handleStateChange);

  return () => {
    stop();
    window.removeEventListener("resize", resizeCanvas);
    window.removeEventListener("theme-change", refreshTheme);
    document.removeEventListener("visibilitychange", handleStateChange);
    reducedMotionQuery.removeEventListener("change", handleStateChange);
  };
}
