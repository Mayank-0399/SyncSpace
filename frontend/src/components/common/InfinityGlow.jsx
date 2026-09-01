import React, { useEffect, useRef } from 'react';
import './InfinityGlow.css';

export default function InfinityGlow({
  width = 500,
  height = 250,
  trailLength = 45,      // Number of trailing points
  headRadius = 9,        // Size of the leading bright dot
  lineWidth = 16,        // Width of the thick glowing trail
  speed = 0.09,          // Speed of movement
  color = '#38bdf8',     // Neon light color
  coreColor = '#ffffff', // Bright core color
  className = '',
  style = {},
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let t = 0;

    // Retina / HiDPI crisp scaling
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Padding ensures trails, heads and shadows are NEVER clipped
    const padX = Math.max(4, headRadius * 2.2 + lineWidth * 0.8);
    const padY = Math.max(4, headRadius * 2.2 + lineWidth * 0.8);
    const availW = Math.max(10, width - 2 * padX);
    const availH = Math.max(10, height - 2 * padY);

    // Bounding limits of Lemniscate of Bernoulli
    // max |x| = scale, max |y| = scale * (1 / (2 * sqrt(2))) = scale * 0.35355
    const scaleX = availW / 2;
    const scaleY = availH / 0.7071;
    const scale = Math.min(scaleX, scaleY);

    const getInfinityPoint = (progress) => {
      const sinT = Math.sin(progress);
      const cosT = Math.cos(progress);
      const denom = 1 + sinT * sinT;

      const x = (scale * cosT) / denom + width / 2;
      const y = (scale * sinT * cosT) / denom + height / 2;
      return { x, y };
    };

    const blurFactor = Math.max(0.3, Math.min(width, height) / 90);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Draw the fading comet trail
      for (let i = trailLength; i >= 0; i--) {
        const trailProgress = t - (i * 0.035);
        const nextTrailProgress = t - ((i - 1) * 0.035);

        const p1 = getInfinityPoint(trailProgress);
        const p2 = getInfinityPoint(nextTrailProgress);

        const ratio = 1 - (i / trailLength); // 1 at head, 0 at tail tip
        const currentAlpha = Math.pow(ratio, 1.8);
        const currentWidth = Math.max(0.8, lineWidth * Math.pow(ratio, 0.85));

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = color;
        ctx.globalAlpha = currentAlpha;
        ctx.lineWidth = currentWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Outer glow
        ctx.shadowColor = color;
        ctx.shadowBlur = Math.max(2, 16 * ratio * blurFactor);
        ctx.stroke();

        // Inner bright core of the trail
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = coreColor;
        ctx.globalAlpha = currentAlpha * 0.75;
        ctx.lineWidth = Math.max(0.4, currentWidth * 0.35);
        ctx.shadowBlur = Math.max(1, 7 * ratio * blurFactor);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Draw the leading glowing orb / dot
      const head = getInfinityPoint(t);

      ctx.save();
      // Outer intense neon aura
      ctx.beginPath();
      ctx.arc(head.x, head.y, headRadius * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = Math.max(3, 20 * blurFactor);
      ctx.globalAlpha = 0.5;
      ctx.fill();

      // Main head body
      ctx.beginPath();
      ctx.arc(head.x, head.y, headRadius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = Math.max(2, 12 * blurFactor);
      ctx.globalAlpha = 0.9;
      ctx.fill();

      // Bright white central spark
      ctx.beginPath();
      ctx.arc(head.x, head.y, Math.max(0.8, headRadius * 0.5), 0, Math.PI * 2);
      ctx.fillStyle = coreColor;
      ctx.shadowColor = coreColor;
      ctx.shadowBlur = Math.max(1, 8 * blurFactor);
      ctx.globalAlpha = 1.0;
      ctx.fill();
      ctx.restore();

      t += speed;
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [width, height, trailLength, headRadius, lineWidth, speed, color, coreColor]);

  return (
    <div className={`infinity-glow-wrapper ${className}`.trim()} style={{ width, height, ...style }}>
      <canvas
        ref={canvasRef}
        style={{ width: `${width}px`, height: `${height}px` }}
        className="infinity-canvas"
      />
    </div>
  );
}
