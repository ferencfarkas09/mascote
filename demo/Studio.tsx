import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { characterGroups, characters, Mascote } from 'mascote-kit';
import type { CharacterGroup, BuiltInLocale, Mood } from 'mascote-kit';
import type { Settings } from './App';
import { Choice } from './Choice';
import { Code } from './Code';
import { useInView } from './hooks';
import type { Text } from './text';

const COLOURS = ['#FFC83D', '#FF8A4C', '#E0413A', '#F7A8C4', '#8E4FD0', '#5B7CFA', '#2BB3A3', '#252B4A'];
const PAIRS = [['#FF8A4C', '#F9597A'], ['#5B7CFA', '#FFC83D'], ['#2BB3A3', '#FF7A59'], ['#8E4FD0', '#FFB3DA'], ['#252B4A', '#7FE0C3'], ['#F7A8C4', '#7C4DFF'], ['#FFC83D', '#E0413A'], ['#E0413A', '#FFD76A'], ['#7FCB6B', '#FF8A4C']] as const;
const POSES: Mood[] = ['wave', 'idle', 'happy', 'idle'];
const MOODS = ['idle', 'happy', 'wave', 'worried', 'surprised', 'sleepy'] as const;
const PLATFORMS = [['react', 'React'], ['native', 'React Native'], ['html', 'HTML'], ['node', 'Node']] as const;
type Platform = (typeof PLATFORMS)[number][0];

const oneOf = <T,>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)]!;

function write(platform: Platform, props: object): string {
  const attributes = Object.entries(props).map(([name, value]) => `\n  ${name}="${value}"`).join('');
  if (platform === 'html') return `<script type="module">\n  import 'mascote-kit/element';\n</script>\n\n<mascote-figure${attributes}\n></mascote-figure>`;
  if (platform === 'node') return `import { renderMascote } from 'mascote-kit/node';\n\nconst svg = renderMascote({${Object.entries(props).map(([name, value]) => `\n  ${name}: '${value}',`).join('')}\n});`;
  return `${platform === 'native' ? '// npx expo install react-native-svg\n' : ''}import { Mascote } from 'mascote-kit';\n\n<Mascote${attributes}\n/>`;
}

interface Props {
  text: Text;
  locale: BuiltInLocale;
  settings: Settings;
  onChange: (change: Partial<Settings>) => void;
}

export function Studio({ text, locale, settings, onChange }: Props) {
  const { character, color, accent, variant } = settings;
  const [mood, setMood] = useState<Mood>('wave');
  const [group, setGroup] = useState<CharacterGroup>('animals');
  const [all, setAll] = useState(false);
  const [platform, setPlatform] = useState<Platform>('react');
  const [team, teamInView] = useInView<HTMLDivElement>();
  const chosen = characters.find((item) => item.id === character)!;
  useEffect(() => setGroup(chosen.group), [chosen]);

  const surprise = () => {
    const [body, detail] = oneOf(PAIRS);
    onChange({ character: oneOf(characters.filter((item) => item !== chosen)).id, color: body, accent: detail });
    setMood(oneOf(MOODS.filter((id) => id !== mood)));
  };

  return (
    <section className="studio" id="studio">
      <h2 className="big">{text.studio}</h2>
      <p className="intro">{text.intro}</p>
      <div className="columns">
        <div className="stage" style={{ '--tint': color } as CSSProperties}>
          <Mascote key={character} {...settings} mood={mood} size={560} message={text.lines[mood]} follow bubbleColor="#ffffff" bubbleTextColor="#161b33" className="star pop" />
          <button type="button" className="primary dice" onClick={surprise}>{text.surprise}</button>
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
          <Code text={text} code={write(platform, { character, color, accent, mood, variant })}>
            <Choice label={text.platform} value={platform} onChange={setPlatform} options={PLATFORMS} />
          </Code>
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
      <div className="team" ref={team}>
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
              <span aria-hidden="true"><Mascote character={item.id} {...paint} mood={item.id === character ? mood : POSES[index % 4]} size={124} follow={teamInView} animated={teamInView} /></span>
              <strong>{item.name}</strong>
              <span>{item.kind[locale]}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
