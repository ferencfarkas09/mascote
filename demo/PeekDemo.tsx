import { useState } from 'react';
import { Mascote } from 'mascote-kit';
import type { Position } from 'mascote-kit';
import type { Settings } from './App';
import { Choice } from './Choice';
import { Code } from './Code';
import type { Text } from './text';

export function PeekDemo({ text, settings, enabled }: { text: Text; settings: Settings; enabled: boolean }) {
  const copy = text.peek;
  const [position, setPosition] = useState<Position>('right');
  const [visit, setVisit] = useState(0);
  return (
    <section className="mint" id="peek">
      <h2 className="big">{copy.title}</h2>
      <p className="intro">{copy.intro}</p>
      <div className="row">
        <Choice label={copy.position} value={position} onChange={setPosition} options={(['left', 'center', 'right'] as const).map((id) => [id, copy.positions[id]] as const)} />
        <button type="button" className="primary" onClick={() => setVisit(visit + 1)}>{copy.now}</button>
      </div>
      <Code text={text} code={`<Mascote mode="peek" character="${settings.character}" position="${position}" frequency="often" />`} />
      <Mascote key={visit} mode="peek" {...settings} position={position} enabled={enabled || visit > 0} delay={visit ? 0 : 15_000} frequency="often" />
    </section>
  );
}
