import { tone } from '../utils/helpers';

// Circular score meter drawn with SVG. The arc length is stroke-dasharray maths:
// circumference = 2πr, and we show (score/100) of it.
export default function ScoreRing({ score, size = 168 }) {
  const r = 64;
  const c = 2 * Math.PI * r;
  return (
    <div className={`ring ring-${tone(score)}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 160 160" role="img" aria-label={`Score ${score} out of 100`}>
        <circle cx="80" cy="80" r={r} className="ring-track" />
        <circle cx="80" cy="80" r={r} className="ring-arc" strokeDasharray={`${(score / 100) * c} ${c}`} transform="rotate(-90 80 80)" />
      </svg>
      <div className="ring-text">
        <span className="ring-num">{score}</span>
        <span className="ring-of">out of 100</span>
      </div>
    </div>
  );
}
