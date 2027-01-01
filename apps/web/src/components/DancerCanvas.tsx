import { useEffect, useRef, useState } from "react";
import type { DancerScene } from "./dancerScene";

const MODEL_URL = "/brand/dancer.bin";

/**
 * The gold 3D dancer. `getAngle` gives the turn (radians) for the current scroll position; the picture is only redrawn
 * while the dancer still has to catch up with it. three.js and the model load when the canvas comes near the screen;
 * if they can't (no WebGL, network), the logo dancer shows instead.
 */
export default function DancerCanvas({ getAngle, className = "" }: { getAngle: () => number; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const angleRef = useRef(getAngle);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    angleRef.current = getAngle;
  }, [getAngle]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const abort = new AbortController();
    const { signal } = abort;
    let scene: DancerScene | null = null;
    let frame = 0;
    let last = 0;
    let shown = angleRef.current();

    const draw = (now: number) => {
      frame = 0;
      if (!scene) return;
      const target = angleRef.current();
      const elapsed = last ? Math.min(now - last, 50) : 16;
      const left = target - shown;
      const moving = Math.abs(left) > 0.002;
      // Ease towards the scroll position, at the same speed on any refresh rate.
      shown = moving ? shown + left * (1 - Math.exp(-elapsed / 90)) : target;
      scene.render(shown);
      last = moving ? now : 0;
      if (moving) frame = requestAnimationFrame(draw);
    };
    const request = () => {
      if (!frame && scene) frame = requestAnimationFrame(draw);
    };
    const fail = () => {
      if (!signal.aborted) setState("failed");
    };

    const start = async () => {
      try {
        const { createDancerScene } = await import("./dancerScene");
        const created = await createDancerScene(canvas, MODEL_URL, signal);
        if (signal.aborted) return created.dispose();
        scene = created;
        shown = angleRef.current();
        scene.render(shown);
        setState("ready");
      } catch {
        fail();
      }
    };

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        void start();
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(canvas);

    const resized = new ResizeObserver(() => {
      if (!scene) return;
      // Resizing clears the canvas, so draw again in the same frame.
      scene.resize();
      scene.render(shown);
      request();
    });
    resized.observe(canvas);

    window.addEventListener("scroll", request, { passive: true, signal });
    canvas.addEventListener("webglcontextlost", fail, { signal });

    return () => {
      abort.abort();
      near.disconnect();
      resized.disconnect();
      cancelAnimationFrame(frame);
      scene?.dispose();
    };
  }, []);

  return (
    <div className={`relative ${className}`} aria-hidden="true">
      <div className="absolute left-1/2 top-1/2 aspect-square h-[85%] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgb(184_146_58_/_0.3),transparent)]" />
      {state === "failed" ? (
        <img src="/brand/mark.svg" alt="" className="absolute inset-0 m-auto h-3/5 w-full object-contain" />
      ) : (
        <canvas ref={canvasRef} className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${state === "ready" ? "opacity-100" : "opacity-0"}`} />
      )}
    </div>
  );
}
