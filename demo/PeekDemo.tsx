import { useState } from 'react';
import { Mascote } from 'mascote';
import type { Position } from 'mascote';
import type { Settings } from './App';
import { Choice } from './Choice';
import type { Text } from './text';

export function PeekDemo({ text, settings }: { text: Text; settings: Settings }) {
  const copy = text.peek;
  const [position, setPosition] = useState<Position>('right');
  const [visit, setVisit] = useState(0);
  return (
    <section className="mint">
      <h2 className="big">{copy.title}</h2>
      <p className="intro">{copy.intro}</p>
      <div className="row">
        <Choice label={copy.position} value={position} onChange={setPosition} options={(['left', 'center', 'right'] as const).map((id) => [id, copy.positions[id]] as const)} />
        <button type="button" className="primary" onClick={() => setVisit(visit + 1)}>{copy.now}</button>
      </div>
      <Mascote key={visit} mode="peek" {...settings} position={position} delay={visit ? 0 : 20_000} frequency="often" />
    </section>
  );
}
