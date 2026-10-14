import React, { useEffect, useState } from 'react';

interface ConfettiPiece {
  id: number;
  left: number; // percentage 0-100
  color: string;
  delay: number; // seconds
  size: number;
  shape: 'rect' | 'circle' | 'ribbon';
  duration: number;
}

const COLORS = [
  '#8d4d3f', // terracotta
  '#3c1828', // plum chocolate
  '#f59e0b', // warm gold
  '#10b981', // emerald
  '#ec4899', // rose pink
  '#f97316', // amber orange
  '#ffd9e5', // soft blush
];

export const ConfettiEffect: React.FC<{ active: boolean }> = ({ active }) => {
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    if (!active) {
      setPieces([]);
      return;
    }

    // Generate 50 confetti particles
    const newPieces: ConfettiPiece[] = Array.from({ length: 48 }, (_, i) => ({
      id: i,
      left: Math.random() * 96 + 2,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      delay: Math.random() * 0.4,
      size: Math.random() * 6 + 6,
      shape: Math.random() > 0.6 ? 'circle' : Math.random() > 0.3 ? 'rect' : 'ribbon',
      duration: Math.random() * 1.5 + 2.5,
    }));

    setPieces(newPieces);
  }, [active]);

  if (!active || pieces.length === 0) return null;

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-50">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            top: '-10px',
            backgroundColor: p.color,
            width: p.shape === 'ribbon' ? `${p.size * 1.5}px` : `${p.size}px`,
            height: p.shape === 'circle' ? `${p.size}px` : `${p.size * 1.6}px`,
            borderRadius: p.shape === 'circle' ? '9999px' : '2px',
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
};
