import { useState } from 'react';
import type { CSSProperties } from 'react';
import { characterGroups, characters, Mascote } from 'mascote';
import type { CharacterGroup, Locale, Mood } from 'mascote';
import type { Settings } from './App';
import { Choice } from './Choice';
import type { Text } from './text';

const COLOURS = ['#FFC83D', '#FF8A4C', '#E0413A', '#F7A8C4', '#8E4FD0', '#5B7CFA', '#2BB3A3', '#252B4A'];
const POSES: Mood[] = ['wave', 'idle', 'happy', 'idle'];
const MOODS = ['idle', 'happy', 'wave', 'worried', 'surprised', 'sleepy'] as const;

interface Props {
  text: Text;
  locale: Locale;
  settings: Settings;
  onChange: (change: Partial<Settings>) => void;
}

export function Studio({ text, locale, settings, onChange }: Props) {
  const { character, color, accent, variant } = settings;
  const [mood, setMood] = useState<Mood>('wave');
  const [group, setGroup] = useState<CharacterGroup>('animals');
  const [all, setAll] = useState(false);
  const [copied, setCopied] = useState(false);
  const chosen = characters.find((item) => item.id === character)!;
  const code = `<Mascote\n  character="${character}"\n  color="${color}"\n  accent="${accent}"\n  mood="${mood}"\n  variant="${variant}"\n/>`;

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1_500);
  };

  return (
    <section className="studio">
      <h1>{text.title}</h1>
      <p className="intro">{text.intro}</p>
      <div className="columns">
        <div className="stage" style={{ '--tint': color } as CSSProperties}>
          <Mascote {...settings} mood={mood} size={460} message={text.lines[mood]} follow bubbleColor="#ffffff" bubbleTextColor="#161b33" className="star" />
        </div>
        <div className="card panel">
          <div className="row between">
            <h2>{chosen.name} <small>{chosen.kind[locale]}</small></h2>
            <Choice label={text.look} value={variant} onChange={(value) => onChange({ variant: value })} options={[['2d', '2D'], ['3d', '3D']]} />
          </div>
          <div>
            <h3>{text.body}</h3>
            <div className="row">
              {COLOURS.map((hex, index) => (
                <button key={hex} type="button" className="swatch" style={{ background: hex }} aria-label={text.colours[index]} aria-pressed={hex === color.toUpperCase()} onClick={() => onChange({ color: hex })} />
              ))}
            </div>
            <div className="row pickers">
              <label><input type="color" value={color} onChange={(event) => onChange({ color: event.target.value.toUpperCase() })} />{text.anyBody}</label>
              <label><input type="color" value={accent} onChange={(event) => onChange({ accent: event.target.value.toUpperCase() })} />{text.anyAccent}</label>
            </div>
          </div>
          <div>
            <h3>{text.mood}</h3>
            <Choice look="chips" label={text.mood} value={mood} onChange={setMood} options={MOODS.map((id) => [id, text.moods[id]] as const)} />
          </div>
          <div className="code">
            <pre>{code}</pre>
            <button type="button" onClick={copy}>{copied ? text.copied : text.copy}</button>
          </div>
        </div>
      </div>
      <div className="row between team-head">
        <h2>{text.team}</h2>
        <label className="check"><input type="checkbox" checked={all} onChange={() => setAll(!all)} />{text.all}</label>
      </div>
      <Choice
        look="chips"
        label={text.group}
        value={group}
        onChange={setGroup}
        options={characterGroups.map((id) => [id, text.groups[id], characters.filter((item) => item.group === id).length] as const)}
      />
      <div className="team">
        {characters.filter((item) => item.group === group).map((item, index) => {
          const paint = all ? { color, accent } : { color: item.color, accent: item.accent };
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === character}
              style={{ '--tint': paint.color } as CSSProperties}
              onClick={() => onChange({ character: item.id, ...paint })}
            >
              <span aria-hidden="true"><Mascote character={item.id} {...paint} mood={item.id === character ? mood : POSES[index % 4]} size={124} follow /></span>
              <strong>{item.name}</strong>
              <span>{item.kind[locale]}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
