import { useEffect, useRef } from 'react';
import { createForge, type Forge as ForgeHandle, type ForgeOptions, type ForgePhase } from './forge.js';
import { mountCube, type CubeOptions } from './cube.js';
import { renderCard, type RenderOptions } from './artifact/render.js';
import type { Artifact, ArtifactKind } from './artifact/types.js';

export interface ForgeProps extends Omit<ForgeOptions, 'onPhase'> {
  kind: ArtifactKind;
  /** Leave undefined while generating; set it to finish the solve and unfold. */
  artifact?: Artifact | null;
  onPhase?: (phase: ForgePhase) => void;
  /** Called once the artifact is shown. */
  onDone?: () => void;
  className?: string;
}

/** Orb → cube → artifact. Remount (change `key`) to play it again. */
export function Forge({ kind, artifact, onPhase, onDone, className, ...opts }: ForgeProps) {
  const host = useRef<HTMLDivElement>(null), forge = useRef<ForgeHandle | null>(null);
  const cb = useRef({ onPhase, onDone }); cb.current = { onPhase, onDone };
  useEffect(() => {
    const f = createForge(kind, { ...opts, onPhase: p => cb.current.onPhase?.(p) });
    forge.current = f; host.current!.appendChild(f.el);
    return () => { f.el.remove(); f.cancel(); forge.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);
  useEffect(() => {
    const f = forge.current;
    if (artifact && f && f.phase() !== 'unfolding' && f.phase() !== 'done') f.complete(artifact).then(() => cb.current.onDone?.());
  }, [artifact]);
  return <div ref={host} className={className} />;
}

export interface ArtifactViewProps extends RenderOptions { artifact: Artifact; className?: string }

/** The finished card, without the animation. */
export function ArtifactView({ artifact, className, ...opts }: ArtifactViewProps) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = renderCard(artifact, opts);
    host.current!.appendChild(el);
    return () => el.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artifact]);
  return <div ref={host} className={className} />;
}

export interface CubeProps extends CubeOptions {
  /** Set true to finish the solve and stop on a solved cube. */
  finished?: boolean;
  onSolved?: () => void;
  className?: string;
}

/** A self-solving Rubik's cube, e.g. as a background-task indicator. */
export function Cube({ finished, onSolved, className, ...opts }: CubeProps) {
  const svg = useRef<SVGSVGElement>(null), ctl = useRef<ReturnType<typeof mountCube> | null>(null);
  const solved = useRef(onSolved); solved.current = onSolved;
  useEffect(() => {
    ctl.current = mountCube(svg.current!, opts);
    return () => ctl.current?.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opts.size, opts.moves, opts.speed]);
  useEffect(() => { if (finished) ctl.current?.finish(() => solved.current?.()); }, [finished]);
  return <svg ref={svg} className={className} />;
}
