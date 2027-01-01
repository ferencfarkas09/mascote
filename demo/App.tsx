import { useEffect, useState } from 'react';
import { characters, MascoteProvider } from 'mascote-kit';
import type { BuiltInLocale, CharacterId, Variant } from 'mascote-kit';
import { renderMascote } from 'mascote-kit/node';
import { Closing } from './Closing';
import { FormDemo } from './FormDemo';
import { Header } from './Header';
import { Hero } from './Hero';
import { useInView } from './hooks';
import { Messages } from './Messages';
import { PeekDemo } from './PeekDemo';
import { Studio } from './Studio';
import { TEXT } from './text';
import { Workshop } from './Workshop';

export interface Settings {
  character: CharacterId;
  color: string;
  accent: string;
  variant: Variant;
}

export function App() {
  const [locale, setLocale] = useState<BuiltInLocale>(() => (['hu', 'de'] as const).find((item) => navigator.language.startsWith(item)) ?? 'en');
  const [settings, setSettings] = useState<Settings>({ character: 'miu', color: '#FF8A4C', accent: '#F9597A', variant: '3d' });
  const [stage, atTop] = useInView<HTMLElement>();
  const text = TEXT[locale];
  const change = (edit: Partial<Settings>) => setSettings((now) => ({ ...now, ...edit }));

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = `Mascote: ${text.title.join(' ')}`;
  }, [locale, text]);

  // The chosen character sits in the browser tab too.
  useEffect(() => {
    const timer = setTimeout(() => {
      const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')!;
      icon.href = `data:image/svg+xml,${encodeURIComponent(renderMascote({ ...settings, mood: 'happy', size: 64 }))}`;
    }, 200);
    return () => clearTimeout(timer);
  }, [settings]);

  return (
    <MascoteProvider locale={locale} variant={settings.variant}>
      <Header text={text} locale={locale} settings={settings} onLocale={setLocale} />
      <main>
        <Hero
          text={text}
          variant={settings.variant}
          stage={stage}
          inView={atTop}
          onPick={(character) => {
            const { color, accent } = characters.find((item) => item.id === character)!;
            change({ character, color, accent });
          }}
        />
        <Studio text={text} locale={locale} settings={settings} onChange={change} />
        <Workshop text={text} locale={locale} />
        <FormDemo key={`form-${locale}`} text={text} locale={locale} />
        <Messages key={`messages-${locale}`} text={text} locale={locale} />
        <PeekDemo text={text} settings={settings} enabled={!atTop} />
      </main>
      <Closing text={text} settings={settings} />
    </MascoteProvider>
  );
}
