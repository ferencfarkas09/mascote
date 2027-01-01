import { Mascote } from 'mascote-kit';
import type { Settings } from './App';
import { Install } from './Code';
import { useInView } from './hooks';
import { GitHubMark, LINKS, Support, VERSION } from './links';
import type { Text } from './text';

export function Closing({ text, settings }: { text: Text; settings: Settings }) {
  const copy = text.closing;
  const [ref, inView] = useInView<HTMLElement>();
  return (
    <footer className="closing" ref={ref}>
      <div className="closing-text">
        <a className="author" href={LINKS.author}>
          <img src={LINKS.avatar} width="88" height="88" alt="" loading="lazy" />
          <span>{text.by}<strong>Ferenc Farkas</strong></span>
        </a>
        <h2 className="big">{copy.title}</h2>
        <p>{copy.text}</p>
        <div className="row">
          <Install text={text} />
          <a className="button" href={LINKS.repo}><GitHubMark />{text.source}</a>
          <Support coffee={text.coffee} />
        </div>
        <ul className="links">
          <li><a href={LINKS.npm}>{copy.npm}</a></li>
          <li><a href={LINKS.issues}>{copy.issues}</a></li>
          <li><a href={LINKS.author}>{copy.more}</a></li>
          <li>{copy.licence}, v{VERSION}</li>
        </ul>
      </div>
      <Mascote {...settings} className="host" mood="wave" size={400} message={copy.bye} follow={inView} animated={inView} bubbleColor="#ffffff" bubbleTextColor="#161b33" />
    </footer>
  );
}
