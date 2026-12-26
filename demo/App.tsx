import { useEffect, useState } from 'react';
import { MascoteProvider } from 'mascote';
import type { CharacterId, Locale, Variant } from 'mascote';
import { Choice } from './Choice';
import { FormDemo } from './FormDemo';
import { Messages } from './Messages';
import { PeekDemo } from './PeekDemo';
import { Studio } from './Studio';
import { TEXT } from './text';

export interface Settings {
  character: CharacterId;
  color: string;
  accent: string;
  variant: Variant;
}

export function App() {
  const [locale, setLocale] = useState<Locale>(navigator.language.startsWith('hu') ? 'hu' : 'en');
  const [settings, setSettings] = useState<Settings>({ character: 'miu', color: '#FF8A4C', accent: '#F9597A', variant: '3d' });
  const text = TEXT[locale];

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <MascoteProvider locale={locale} variant={settings.variant}>
      <header className="top">
        <strong className="logo">mascote</strong>
        <Choice label={text.language} value={locale} onChange={setLocale} options={[['en', 'English'], ['hu', 'Magyar']]} />
      </header>
      <main>
        <Studio text={text} locale={locale} settings={settings} onChange={(change) => setSettings((now) => ({ ...now, ...change }))} />
        <FormDemo key={`form-${locale}`} text={text} locale={locale} />
        <Messages key={`messages-${locale}`} text={text} locale={locale} />
        <PeekDemo text={text} settings={settings} />
      </main>
    </MascoteProvider>
  );
}
