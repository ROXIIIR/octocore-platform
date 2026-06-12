import { useEffect, useRef, useState, useCallback } from "react";

interface DottedBackgroundProps {
  className?: string;
}

export function DottedBackground({ className = "" }: DottedBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const scrollRef = useRef(0);
  const frameRef = useRef(0);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let running = true;
    let lastDpr = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      const rect = canvas.getBoundingClientRect();
      if (canvas.width === Math.round(rect.width * dpr) && dpr === lastDpr) return;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lastDpr = dpr;
    };

    resize();
    window.addEventListener("resize", resize);

    const handleMouse = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
      };
    };

    const handleScroll = () => {
      scrollRef.current = window.scrollY;
    };

    if (!isMobile) {
      window.addEventListener("mousemove", handleMouse, { passive: true });
    }
    window.addEventListener("scroll", handleScroll, { passive: true });

    let startTime = 0;

    const draw = (timestamp: number) => {
      if (!running) return;
      if (!startTime) startTime = timestamp;

      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;

      ctx.clearRect(0, 0, w, h);

      const spacing = isMobile ? 30 : 24;
      const baseRadius = 0.6;
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const scroll = scrollRef.current;
      const time = (timestamp - startTime) * 0.00008; // very slow

      // Parallax: dots shift based on scroll (slow layer)
      const scrollParallaxY = scroll * 0.08;
      // Mouse parallax (subtle)
      const mouseParallaxX = isMobile ? 0 : (mx - 0.5) * 8;
      const mouseParallaxY = isMobile ? 0 : (my - 0.5) * 5;

      for (let x = -spacing; x < w + spacing * 2; x += spacing) {
        for (let y = -spacing; y < h + spacing * 2; y += spacing) {
          const dx = x + mouseParallaxX;
          const dy = y + mouseParallaxY - scrollParallaxY;

          // Skip dots far outside viewport
          if (dy < -spacing || dy > h + spacing) continue;

          // Distance from mouse
          const distFromMouse = isMobile ? 1 : Math.hypot(
            (dx / w) - mx,
            (dy / h) - my
          );

          // Breathing
          const breathe = Math.sin(time * 12 + x * 0.012 + y * 0.009) * 0.06;

          // Zone brightness
          const centerDist = Math.hypot((x / w) - 0.5, (y / h) - 0.35);
          const zoneOpacity = Math.max(0, 1 - centerDist * 0.7);

          // Mouse glow
          const mouseGlow = isMobile ? 0 : Math.max(0, 1 - distFromMouse * 3.5) * 0.12;

          const baseOpacity = 0.14 + zoneOpacity * 0.08 + breathe + mouseGlow;
          const opacity = Math.max(0.06, Math.min(0.32, baseOpacity));

          // Subtle color: white with faint warm/cool shift
          const colorShift = Math.sin(time * 6 + x * 0.004) * 0.5 + 0.5;
          const r = 185 + colorShift * 35;
          const g = 165 + (1 - colorShift) * 20;
          const b = 200 + (1 - colorShift) * 25;

          ctx.beginPath();
          ctx.arc(dx, dy, baseRadius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${opacity})`;
          ctx.fill();
        }
      }

      // Ultra-soft gradient sweep
      const sweepX = (Math.sin(time * 3.5) * 0.3 + 0.5) * w;
      const sweepY = (Math.cos(time * 2.5) * 0.2 + 0.3) * h;
      const sweepGrad = ctx.createRadialGradient(sweepX, sweepY, 0, sweepX, sweepY, w * 0.4);
      sweepGrad.addColorStop(0, "rgba(234, 136, 54, 0.012)");
      sweepGrad.addColorStop(0.5, "rgba(140, 80, 200, 0.006)");
      sweepGrad.addColorStop(1, "transparent");
      ctx.fillStyle = sweepGrad;
      ctx.fillRect(0, 0, w, h);

      frameRef.current = requestAnimationFrame(draw);
    };

    frameRef.current = requestAnimationFrame(draw);

    return () => {
      running = false;
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouse);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isMobile]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
    />
  );
}
