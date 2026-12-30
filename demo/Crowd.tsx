import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { characters, Mascote } from 'mascote-kit';
import type { CharacterId, Mood, Variant } from 'mascote-kit';
import type { Text } from './text';

interface Seat {
  who: CharacterId;
  mood: Mood;
  /** Grows with every newcomer, so each one makes an entrance. */
  turn: number;
  leaving?: boolean;
  says?: 'hello' | 'picked';
}

type Place = [CharacterId, number, Mood];
const BACK: Place[] = [['napi', 146, 'happy'], ['kocka', 138, 'idle'], ['fagyi', 146, 'happy'], ['csipi', 132, 'idle'], ['bip', 140, 'wave'], ['szuri', 146, 'wave'], ['rozi', 142, 'idle'], ['csili', 136, 'happy'], ['para', 132, 'wave']];
const FRONT: Place[] = [['burgi', 172, 'happy'], ['rexi', 214, 'wave'], ['pandi', 182, 'idle'], ['miu', 226, 'wave'], ['turbi', 202, 'happy'], ['hopp', 210, 'surprised'], ['pofi', 176, 'happy']];
const PLACES = [...BACK, ...FRONT];
const HOP: Keyframe[] = [{ transform: 'none' }, { transform: 'translateY(-20%) rotate(-5deg)', easing: 'ease-in' }, { transform: 'scale(1.05, .93)' }, { transform: 'none' }];
const EVERY = 3_400;

const nameOf = (id: CharacterId) => characters.find((item) => item.id === id)!.name;

interface Props {
  text: Text;
  variant: Variant;
  inView: boolean;
  moving: boolean;
  onPick: (character: CharacterId) => void;
}

/** The team on its steps. Every few seconds someone ducks away and another of the 80 pops up. */
export function Crowd({ text, variant, inView, moving, onPick }: Props) {
  const [seats, setSeats] = useState<Seat[]>(() => PLACES.map(([who, , mood]) => ({ who, mood, turn: 0 })));
  const [watched, setWatched] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const playing = inView && moving && !watched;

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => {
      if (document.hidden) return;
      const shown = [...stage.current!.querySelectorAll<HTMLElement>('.seat')].flatMap((seat, index) => (seat.offsetWidth ? [index] : []));
      const dice = Math.random();
      setSeats((now) => {
        const free = shown.filter((index) => !now[index]!.says);
        const next = free[Math.floor(dice * free.length)];
        return now.map((seat, index) => ({ ...seat, says: undefined, leaving: index === next }));
      });
    }, EVERY);
    return () => clearInterval(timer);
  }, [playing]);

  const replace = (place: number) => {
    const dice = Math.random();
    setSeats((now) => {
      const waiting = characters.filter(({ id }) => !now.some((seat) => seat.who === id));
      const { id } = waiting[Math.floor(dice * waiting.length)]!;
      return now.map((seat, index) => (index === place ? { who: id, mood: 'wave', turn: seat.turn + 1, says: 'hello' } : seat));
    });
  };

  const pick = (place: number, event: MouseEvent) => {
    if (seats[place]!.leaving) return;
    if (moving) event.currentTarget.animate(HOP, { duration: 460, easing: 'ease-out' });
    setSeats((now) => now.map((seat, index) => ({ ...seat, says: index === place ? 'picked' : undefined, mood: index === place ? 'happy' : seat.mood })));
    onPick(seats[place]!.who);
  };

  const row = (from: number, to: number) => seats.slice(from, to).map((seat, index) => {
    const place = from + index;
    return (
      <div key={place} className={seat.says ? 'seat talking' : 'seat'} style={{ '--w': PLACES[place]![1] } as CSSProperties}>
        <div
          key={seat.turn}
          className={seat.leaving ? 'actor leaving' : 'actor'}
          style={seat.turn ? undefined : { animationDelay: `${120 + ((place * 5) % 16) * 38}ms` }}
          onAnimationEnd={(event) => event.animationName === 'duck' && replace(place)}
          onClick={(event) => pick(place, event)}
        >
          <Mascote character={seat.who} variant={variant} mood={seat.mood} message={seat.says && text.crowd[seat.says](nameOf(seat.who))} follow={inView} animated={inView} bubbleColor="#ffffff" bubbleTextColor="#161b33" />
        </div>
      </div>
    );
  });

  return (
    // A shortcut for the pointer only: the studio below offers the same characters as buttons.
    <div
      ref={stage}
      className={moving ? 'crowd moving' : 'crowd'}
      aria-hidden="true"
      onPointerEnter={(event) => setWatched(event.pointerType === 'mouse')}
      onPointerLeave={() => setWatched(false)}
    >
      <div className="step back">{row(0, BACK.length)}</div>
      <div className="step front">{row(BACK.length, PLACES.length)}</div>
    </div>
  );
}
