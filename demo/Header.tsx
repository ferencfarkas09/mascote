import { Mascote } from 'mascote-kit';
import type { BuiltInLocale } from 'mascote-kit';
import type { Settings } from './App';
import { Choice } from './Choice';
import { GitHubMark, LINKS } from './links';
import type { Text } from './text';

export function Header({ text, locale, settings, onLocale }: { text: Text; locale: BuiltInLocale; settings: Settings; onLocale: (locale: BuiltInLocale) => void }) {
  return (
    <header className="top">
      <a className="logo" href="#top">
        <span key={settings.character} className="pop" aria-hidden="true"><Mascote {...settings} mood="happy" size={46} /></span>
        mascote
      </a>
      <nav aria-label={text.menu}>
        {(['studio', 'workshop', 'form', 'messages', 'peek'] as const).map((id) => <a key={id} href={`#${id}`}>{text.nav[id]}</a>)}
      </nav>
      <Choice label={text.language} value={locale} onChange={onLocale} options={[['en', 'EN'], ['hu', 'HU'], ['de', 'DE']]} />
      <a className="button" href={LINKS.repo}><GitHubMark />GitHub</a>
    </header>
  );
}
