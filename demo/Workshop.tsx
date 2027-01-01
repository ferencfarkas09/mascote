import { useEffect, useRef, useState } from 'react';
import type { DragEvent, FormEvent, ReactNode } from 'react';
import { Mascote, parseCharacter, readCharacterFile, registerCharacter, templates } from 'mascote-kit';
import type { BuiltInLocale, CharacterFace, CharacterFile, Messages, Mood } from 'mascote-kit';
import { characterPrompt, createMascoteAI, providers } from 'mascote-kit/ai';
import type { ProviderName } from 'mascote-kit/ai';
import teapot from '../examples/figures/teapot.json';
import { Choice } from './Choice';
import { Code } from './Code';
import { useCopy, useInView } from './hooks';
import { LINKS } from './links';
import type { Text } from './text';

const MOODS = ['idle', 'happy', 'wave', 'worried', 'surprised', 'sleepy'] as const;
const FACE: CharacterFace = { x: 100, y: 100, scale: 1 };
const OWN = ['en', 'hu', 'de'] as const;
type Tool = 'draw' | 'upload' | 'write';

interface Connection { provider: ProviderName; key: string; model: string; address: string }

function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return <label className="field"><span className="row between">{label}{hint}</span>{children}</label>;
}

/** Registers a new id for every change, so the figures on the page notice it. */
function useFigure(figure: CharacterFile) {
  const shown = useRef<{ figure?: CharacterFile; id: string; count: number }>({ id: '', count: 0 });
  if (shown.current.figure !== figure) {
    const count = shown.current.count + 1;
    shown.current = { figure, count, id: registerCharacter({ ...figure, id: `workshop-${count}` }) };
  }
  return shown.current.id;
}

export function Workshop({ text, locale }: { text: Text; locale: BuiltInLocale }) {
  const copy = text.workshop;
  const [tool, setTool] = useState<Tool>('draw');
  const [connection, setConnection] = useState<Connection>({ provider: 'claude', key: '', model: '', address: '' });
  const [figure, setFigure] = useState<CharacterFile>(() => parseCharacter(teapot));
  const [mood, setMood] = useState<Mood>('wave');
  const [wish, setWish] = useState('');
  const [changing, setChanging] = useState(false);
  const [pasted, setPasted] = useState('');
  const [over, setOver] = useState(false);
  const [about, setAbout] = useState('');
  const [languages, setLanguages] = useState<string[]>([...OWN]);
  const [more, setMore] = useState('');
  const [count, setCount] = useState('8');
  const [texts, setTexts] = useState<Messages>();
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState<AbortController>();
  const [stage, inView] = useInView<HTMLDivElement>();
  const { copied, copy: copyText } = useCopy();
  const id = useFigure(figure);

  useEffect(() => () => busy?.abort(), [busy]);

  const attempt = async (work: (signal: AbortSignal) => Promise<void>) => {
    const control = new AbortController();
    setProblem('');
    setBusy(control);
    try {
      await work(control.signal);
    } catch (error) {
      if (!control.signal.aborted) setProblem((error as Error).message.replace(/^mascote-kit: /, ''));
    }
    setBusy(undefined);
  };
  const connect = () => createMascoteAI({
    provider: connection.provider, apiKey: connection.key, model: connection.model.trim() || undefined, baseUrl: (connection.provider === 'compatible' && connection.address.trim()) || undefined,
  });
  const show = (next: CharacterFile) => { setFigure(next); setMood('wave'); };

  const draw = (event: FormEvent) => {
    event.preventDefault();
    void attempt(async (signal) => show(await connect().createCharacter(wish || copy.example, { from: changing ? figure : undefined, signal })));
  };
  const write = (event: FormEvent) => {
    event.preventDefault();
    const locales = [...languages, ...more.split(/[\s,;]+/)].filter(Boolean);
    void attempt(async (signal) => setTexts(await connect().createMessages({ about: about || copy.aboutExample, locales, count: Number(count), signal })));
  };
  const read = (file: File | undefined) => file && void attempt(async () => show(await readCharacterFile(file)));
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    read(event.dataTransfer.files[0]);
  };

  const withPicture = 'pictures' in figure ? figure : undefined;
  const face = withPicture?.face;
  const setFace = (edit: Partial<CharacterFace>) => withPicture && setFigure({ ...withPicture, face: { ...FACE, ...face, ...edit } });
  const slider = (label: string, key: 'x' | 'y' | 'scale', from: number, to: number, step: number) => (
    <Field label={label}><input type="range" min={from} max={to} step={step} value={face?.[key] ?? FACE[key]} onChange={(event) => setFace({ [key]: Number(event.target.value) })} /></Field>
  );

  const result = tool === 'write' && texts ? texts : figure;
  const save = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([`${JSON.stringify(result, null, 2)}\n`], { type: 'application/json' }));
    link.download = result === figure ? `${figure.id}.json` : 'texts.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1_000);
  };
  const code = result === figure
    ? `import { Mascote, registerCharacter } from 'mascote-kit';\nimport figure from './${figure.id}.json';\n\nregisterCharacter(figure);\n\n<Mascote character="${figure.id}" />`
    : `import { Mascote } from 'mascote-kit';\nimport texts from './texts.json';\n\n<Mascote messages={texts} locale="${locale}" />`;

  const provider = providers[connection.provider];
  const needsMore = connection.provider === 'compatible' ? !(connection.address.trim() && connection.model.trim()) : !connection.key.trim();
  const connectionFields = (
    <fieldset className="flow tight">
      <legend>{copy.connection}</legend>
      <Choice look="chips" label={copy.connection} value={connection.provider} onChange={(value) => setConnection({ ...connection, provider: value, key: '', model: '' })}
        options={[['claude', 'Claude'], ['openai', 'ChatGPT'], ['gemini', 'Gemini'], ['compatible', copy.other]]} />
      {connection.provider === 'compatible' && (
        <Field label={copy.address}><input type="url" value={connection.address} placeholder="http://localhost:11434/v1" onChange={(event) => setConnection({ ...connection, address: event.target.value })} /></Field>
      )}
      <div className="pair">
        <Field label={copy.key} hint={provider.keys && <a href={provider.keys} target="_blank" rel="noreferrer">{copy.getKey}</a>}>
          <input type="password" autoComplete="off" spellCheck={false} data-1p-ignore data-lpignore="true" value={connection.key} onChange={(event) => setConnection({ ...connection, key: event.target.value })} />
        </Field>
        <Field label={copy.model} hint={provider.model && <small>{copy.optional}</small>}>
          <input value={connection.model} placeholder={provider.model} spellCheck={false} onChange={(event) => setConnection({ ...connection, model: event.target.value })} />
        </Field>
      </div>
      <p className="small">{copy.privacy}</p>
    </fieldset>
  );
  const submit = (label: string) => (busy
    ? <div className="row"><button type="button" className="primary" onClick={() => busy.abort()}>{copy.stop}</button><span role="status">{copy.wait}</span></div>
    : <button type="submit" className="primary" disabled={needsMore}>{label}</button>);

  return (
    <section className="lilac" id="workshop">
      <h2 className="big">{copy.title}</h2>
      <p className="intro">{copy.intro}</p>
      <div className="columns">
        <div className="card panel">
          <Choice look="chips" label={copy.tool} value={tool} onChange={(next) => { setTool(next); setProblem(''); }} options={(['draw', 'upload', 'write'] as const).map((key) => [key, copy.tools[key]] as const)} />
          {problem && <p className="problem" role="alert" ref={(node) => node?.scrollIntoView({ block: 'nearest' })}><strong>{copy.problem}</strong> {problem}</p>}

          {tool === 'draw' && (
            <form className="flow" onSubmit={draw}>
              {connectionFields}
              <Field label={copy.describe}><textarea rows={3} value={wish} placeholder={changing ? copy.changing : copy.example} onChange={(event) => setWish(event.target.value)} /></Field>
              <label className="check"><input type="checkbox" checked={changing} onChange={() => setChanging(!changing)} />{copy.change}</label>
              {submit(copy.draw)}
              <div className="aside"><p>{copy.noKey}</p><button type="button" className="soft" onClick={() => copyText(characterPrompt(wish || copy.example))}>{copied ? text.copied : copy.prompt}</button></div>
            </form>
          )}

          {tool === 'upload' && (
            <div className="flow">
              <label className={over ? 'drop over' : 'drop'} onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
                <input type="file" accept=".svg,.json,.png,.jpg,.jpeg,.webp,.gif" onChange={(event) => { read(event.target.files?.[0]); event.target.value = ''; }} />
                <strong>{copy.file}</strong>{copy.kinds}
              </label>
              <form className="flow tight" onSubmit={(event) => { event.preventDefault(); void attempt(async () => show(parseCharacter(pasted))); }}>
                <Field label={copy.paste}><textarea rows={3} spellCheck={false} value={pasted} onChange={(event) => setPasted(event.target.value)} /></Field>
                <button type="submit" className="soft" disabled={!pasted.trim()}>{copy.check}</button>
              </form>
              {withPicture && (
                <fieldset className="flow tight">
                  <label className="check"><input type="checkbox" checked={Boolean(face)} onChange={() => setFigure({ ...withPicture, face: face ? undefined : FACE })} /><span>{copy.face}<small>{copy.faceNote}</small></span></label>
                  {face && (
                    <div className="pair">
                      {slider(copy.across, 'x', 20, 180, 1)}
                      {slider(copy.height, 'y', 20, 180, 1)}
                      {slider(copy.faceSize, 'scale', 0.4, 2.2, 0.05)}
                      <Field label={copy.behind}><input type="color" value={figure.color} onChange={(event) => setFigure({ ...withPicture, color: event.target.value })} /></Field>
                    </div>
                  )}
                </fieldset>
              )}
              <details>
                <summary>{copy.help}</summary>
                <ol>{copy.steps.map((step) => <li key={step}>{step}</li>)}</ol>
                <a href={LINKS.guide}>{copy.guide}</a>
              </details>
            </div>
          )}

          {tool === 'write' && (
            <form className="flow" onSubmit={write}>
              {connectionFields}
              <Field label={copy.about}><textarea rows={3} value={about} placeholder={copy.aboutExample} onChange={(event) => setAbout(event.target.value)} /></Field>
              <fieldset className="flow tight">
                <legend>{copy.languages}</legend>
                <div className="row">
                  {OWN.map((item) => (
                    <label className="check" key={item}><input type="checkbox" checked={languages.includes(item)} onChange={() => setLanguages(languages.includes(item) ? languages.filter((other) => other !== item) : [...languages, item])} />{item}</label>
                  ))}
                  <input className="grow line" aria-label={copy.more} placeholder={copy.more} value={more} onChange={(event) => setMore(event.target.value)} />
                </div>
              </fieldset>
              <div className="row between"><strong>{copy.count}</strong><Choice label={copy.count} value={count} onChange={setCount} options={[['4', '4'], ['8', '8'], ['16', '16']]} /></div>
              {submit(copy.write)}
            </form>
          )}
        </div>

        <div className="stage own" ref={stage}>
          <Mascote
            key={`${id}-${tool === 'write' && texts ? 'texts' : ''}`}
            character={id} variant="3d" size={380} className="star pop" mood={busy ? 'idle' : mood} follow={inView} animated={inView} locale={locale} bubbleColor="#ffffff" bubbleTextColor="#161b33"
            messages={busy ? templates[locale].waiting : tool === 'write' ? texts : undefined}
          />
          <Choice look="chips" label={text.mood} value={mood} onChange={setMood} options={MOODS.map((item) => [item, text.moods[item]] as const)} />
          <div className="card result">
            <div className="row between">
              <h3>{result === figure ? copy.result : copy.texts}</h3>
              <button type="button" className="soft" onClick={save}>{copy.save}</button>
            </div>
            {result !== figure && <pre className="json" tabIndex={0}>{JSON.stringify(result, null, 2)}</pre>}
            <Code text={text} code={code} />
          </div>
        </div>
      </div>
    </section>
  );
}
