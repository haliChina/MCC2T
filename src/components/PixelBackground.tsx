import { useMemo } from "react";

interface Particle {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  type: "green" | "gold";
}

export default function PixelBackground() {
  const particles = useMemo<Particle[]>(() => {
    const items: Particle[] = [];
    for (let i = 0; i < 20; i++) {
      items.push({
        id: i,
        left: `${Math.random() * 100}%`,
        size: Math.random() > 0.7 ? 6 : 4,
        duration: `${8 + Math.random() * 12}s`,
        delay: `${Math.random() * 10}s`,
        type: Math.random() > 0.6 ? "gold" : "green",
      });
    }
    return items;
  }, []);

  return (
    <>
      <div className="fixed inset-0 bg-pixel-grid bg-pixel-grid pointer-events-none z-0" />
      <div className="scanline-overlay" />
      <div className="vignette-overlay" />
      {particles.map((p) => (
        <div
          key={p.id}
          className={`pixel-particle pixel-particle-${p.type}`}
          style={{
            left: p.left,
            bottom: "-10px",
            width: `${p.size}px`,
            height: `${p.size}px`,
            animationDuration: p.duration,
            animationDelay: p.delay,
          }}
        />
      ))}
    </>
  );
}
