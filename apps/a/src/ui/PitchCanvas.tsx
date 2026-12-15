import { useEffect, useRef } from 'react';
import type { MatchController } from './controller';
import { PitchRenderer } from './render';

interface Props {
  controller: MatchController;
  label: string;
}

/** The canvas only hosts the renderer; the animation loop itself lives in MatchController. */
export function PitchCanvas({ controller, label }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<PitchRenderer | null>(null);

  useEffect(() => {
    const el = canvas.current!;
    const box = wrap.current!;
    const r = new PitchRenderer(el, controller);
    renderer.current = r;
    const fit = () => r.resize(box.clientWidth, box.clientHeight, Math.min(window.devicePixelRatio || 1, 2));
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    fit();
    controller.attachRenderer((alpha, now) => r.draw(alpha, now));
    return () => {
      ro.disconnect();
      controller.attachRenderer(null);
      renderer.current = null;
    };
  }, [controller]);

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const i = renderer.current?.pick(e.clientX - rect.left, e.clientY - rect.top) ?? -1;
    if (i >= 0) controller.setHeat({ mode: 'player', player: i, enabled: true });
  };

  return (
    <div className="pitch-wrap" ref={wrap}>
      <canvas ref={canvas} className="pitch" role="img" aria-label={label} onClick={onClick} />
    </div>
  );
}
