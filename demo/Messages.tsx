import { useRef, useState } from 'react';
import { isLive, Mascote, pickMessage, templates } from 'mascote-kit';
import type { Day, BuiltInLocale, TimedMessage } from 'mascote-kit';
import type { Text } from './text';

type Line = TimedMessage & { id: number };
const WEEK: Day[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const PACKS = ['greetings', 'cheers', 'tips', 'waiting'] as const;

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** The parts of the day a text covers, in percent. */
function spans({ from, to }: TimedMessage): [number, number][] {
  const start = from ? toMinutes(from) : 0;
  const end = to ? toMinutes(to) : 1440;
  return (start < end ? [[start, end]] : [[0, end], [start, 1440]]).map(([a, b]) => [a! / 14.4, (b! - a!) / 14.4]);
}

export function Messages({ text, locale }: { text: Text; locale: BuiltInLocale }) {
  const copy = text.messages;
  const nextId = useRef(100);
  const [lines, setLines] = useState<Line[]>(() => [{ text: copy.lunch, from: '11:00', to: '13:00' }, ...templates[locale].greetings, templates[locale].cheers[0]!].map((item, id) => ({ ...item, id })));
  const [draft, setDraft] = useState('');
  const [minutes, setMinutes] = useState(705);
  const [day, setDay] = useState<Day>('mon');
  const [turn, setTurn] = useState(0);
  const said = useRef<{ turn: number; text?: string }>({ turn: 0 });

  // 2026-12-21 is a Monday.
  const now = new Date(2026, 11, 21 + WEEK.indexOf(day), 0, minutes);
  const live = lines.find((line) => line.text === said.current.text && isLive(line, now) && pickMessage(lines, now, undefined, () => 0));
  if (said.current.turn !== turn || !live) said.current = { turn, text: pickMessage(lines, now, said.current.text)?.text };
  const line = said.current.text;

  const add = (items: TimedMessage[]) => setLines((current) => [...items.map((item) => ({ ...item, id: nextId.current++ })), ...current]);
  const change = (id: number, edit: Partial<TimedMessage>) => setLines((current) => current.map((item) => (item.id === id ? { ...item, ...edit } : item)));

  return (
    <section className="sun" id="messages">
      <h2 className="big">{copy.title}</h2>
      <p className="intro">{copy.intro}</p>
      <div className="columns uneven">
        <div className="stack">
          <h3>{copy.templates}</h3>
          <div className="chips">
            {PACKS.map((pack) => (
              <button key={pack} type="button" onClick={() => add(templates[locale][pack].filter((item) => !lines.some((other) => other.text === item.text)))}>
                {copy.packs[pack]} <span>{templates[locale][pack].length}</span>
              </button>
            ))}
          </div>
          <form className="new" onSubmit={(event) => { event.preventDefault(); if (draft.trim()) add([{ text: draft.trim() }]); setDraft(''); }}>
            <label htmlFor="draft">{copy.fresh}</label>
            <input id="draft" value={draft} placeholder={copy.example} onChange={(event) => setDraft(event.target.value)} />
            <button type="submit" className="primary">{copy.add}</button>
          </form>
          <h3>{copy.yours}: {lines.length}</h3>
          <ul className="lines">
            {lines.map((item) => {
              const timed = item.from !== undefined || item.to !== undefined;
              return (
                <li key={item.id} className={item.text === line ? 'said' : isLive(item, now) ? 'live' : undefined}>
                  <div className="row tight">
                    <input className="grow" aria-label={copy.text} value={item.text} onChange={(event) => change(item.id, { text: event.target.value })} />
                    <button type="button" className="icon" aria-label={`${copy.remove}: ${item.text}`} onClick={() => setLines(lines.filter((other) => other !== item))}>
                      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 5.5H17M8 5V3H12V5M5 5.5L6 17H14L15 5.5M8.5 9V13.5M11.5 9V13.5" /></svg>
                    </button>
                  </div>
                  <div className="row tight">
                    <select
                      aria-label={copy.days}
                      value={Array.isArray(item.days) ? item.days[0] : ((item.days as string | undefined) ?? '')}
                      onChange={({ target: { value } }) => change(item.id, { days: value === '' ? undefined : value === 'weekdays' || value === 'weekend' ? value : [value as Day] })}
                    >
                      <option value="">{copy.every}</option>
                      <option value="weekdays">{copy.weekdays}</option>
                      <option value="weekend">{copy.weekend}</option>
                      {WEEK.map((id) => <option key={id} value={id}>{text.week[id]}</option>)}
                    </select>
                    <label className="check"><input type="checkbox" checked={timed} onChange={() => change(item.id, timed ? { from: undefined, to: undefined } : { from: '11:00', to: '13:00' })} />{copy.only}</label>
                    {timed && (
                      <>
                        <input type="time" aria-label={`${copy.only} 1`} value={item.from ?? '00:00'} onChange={(event) => change(item.id, { from: event.target.value || '00:00' })} />
                        {copy.and}
                        <input type="time" aria-label={`${copy.only} 2`} value={item.to ?? '23:59'} onChange={(event) => change(item.id, { to: event.target.value || '23:59' })} />
                      </>
                    )}
                  </div>
                  <div className="day" aria-hidden="true">
                    {spans(item).map(([left, width]) => <i key={left} style={{ left: `${left}%`, width: `${width}%` }} />)}
                    <b style={{ left: `${minutes / 14.4}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="card try">
          <h2>{copy.test}</h2>
          <div className="booth">{line ? <Mascote character="buksi" color="#FF8A2A" accent="#2F55C8" size={200} message={line} mood="happy" /> : <p>{copy.nothing}</p>}</div>
          <label className="row between" htmlFor="time">{copy.time}<output className="clock">{toTime(minutes)}</output></label>
          <input id="time" type="range" min={0} max={1435} step={5} value={minutes} onChange={(event) => setMinutes(Number(event.target.value))} />
          <label className="row between">{copy.day}
            <select value={day} onChange={(event) => setDay(event.target.value as Day)}>{WEEK.map((id) => <option key={id} value={id}>{text.week[id]}</option>)}</select>
          </label>
          <button type="button" className="again" onClick={() => setTurn(turn + 1)}>{copy.next}</button>
          <p>{copy.note}</p>
        </div>
      </div>
    </section>
  );
}
