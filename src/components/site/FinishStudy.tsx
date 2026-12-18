'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { drawCoupe } from './coupe';
import styles from './FinishStudy.module.css';

const chapters = [
  ['Clay bar', 'Lift bonded grit from the paint.'],
  ['Gloss enhancement', 'Bring out depth and clarity in the finish.'],
  ['Six-month sealant', 'Seal the surface to help repel water and grime.'],
];

export function FinishStudy() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const chapter = Math.min(2, Math.floor(position));

  useEffect(() => {
    const surface = canvas.current!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPlaying(!motion.matches);
    sync();
    motion.addEventListener('change', sync);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(surface);
    return () => { observer.disconnect(); motion.removeEventListener('change', sync); };
  }, []);

  useEffect(() => {
    if (!playing || !visible) return;
    let last = performance.now();
    let frame = 0;
    function tick(now: number) {
      const delta = now - last;
      if (delta >= 32) {
        last = now;
        setPosition(p => (p + Math.min(delta, 80) / 6000) % 3);
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, visible]);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) drawCoupe(ctx, position);
  }, [position]);

  function seek(value: number) { setPlaying(false); setPosition(value); }

  return (
    <figure className={styles.study} aria-label="Premium Detail process">
      <div className={styles.header}>
        <span>Premium Detail</span>
        <button type="button" aria-label={playing ? 'Pause animation' : 'Play animation'} onClick={() => setPlaying(!playing)}>
          {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
        </button>
      </div>
      <canvas ref={canvas} width="1200" height="840" role="img" aria-label="A rotating contour model of a sports coupe with a red light scanning the paint" />
      <figcaption>
        <strong>{chapters[chapter][0]}</strong>
        <p>{chapters[chapter][1]}</p>
        <input type="range" min="0" max="3" step=".01" value={position} aria-label="Scrub through detailing stages"
          aria-valuetext={chapters[chapter][0]} onChange={e => seek(e.target.valueAsNumber)}
          style={{background: `linear-gradient(to right,#ff4449 ${position / 3 * 100}%,#ffffff38 0) center / 100% 2px no-repeat`}} />
        <div className={styles.steps}>
          {['Clay', 'Gloss', 'Seal'].map((label, i) =>
            <button type="button" key={label} aria-pressed={i === chapter} onClick={() => seek(i + .5)}>0{i+1} / {label}</button>)}
        </div>
      </figcaption>
    </figure>
  );
}
