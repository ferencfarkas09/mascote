import { useState } from 'react';
import type { RefObject } from 'react';
import type { CharacterId, Variant } from 'mascote-kit';
import { Install } from './Code';
import { Crowd } from './Crowd';
import { GitHubMark, LINKS, Support } from './links';
import type { Text } from './text';

interface Props {
  text: Text;
  variant: Variant;
  inView: boolean;
  stage: RefObject<HTMLElement | null>;
  onPick: (character: CharacterId) => void;
}

export function Hero({ text, variant, inView, stage, onPick }: Props) {
  // Still for those who ask their system for less motion, until they press play.
  const [moving, setMoving] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  return (
    <section className="hero" id="top" ref={stage}>
      <div className="hero-text">
        <h1>{text.title.map((line) => <span key={line}>{line} </span>)}</h1>
        <div>
          <p>{text.pitch}</p>
          <div className="row">
            <Install text={text} />
            <a className="button" href={LINKS.repo}><GitHubMark />GitHub</a>
            <Support coffee={text.coffee} />
          </div>
          <div className="by">
            <p>{text.by} <a href={LINKS.author}>Ferenc Farkas</a></p>
            <button type="button" onClick={() => setMoving(!moving)}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="currentColor"><path d={moving ? 'M5 4h3.6v12H5zM11.4 4H15v12h-3.6z' : 'M6 3.5v13l10.5-6.5z'} /></svg>
              {moving ? text.crowd.pause : text.crowd.play}
            </button>
          </div>
        </div>
      </div>
      <Crowd text={text} variant={variant} inView={inView} moving={moving} onPick={onPick} />
    </section>
  );
}
