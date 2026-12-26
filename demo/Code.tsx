import type { ReactNode } from 'react';
import { useCopy } from './hooks';
import { INSTALL } from './links';
import type { Text } from './text';

const paint = (code: string) => code.split(/("[^"\n]*"|'[^'\n]*'|\/\/.*)/).map((part, index) => (index % 2 ? <span key={index} className={part.startsWith('/') ? 'note' : 'value'}>{part}</span> : part));

export function Code({ code, text, children }: { code: string; text: Text; children?: ReactNode }) {
  const { copied, copy } = useCopy();
  return (
    <div className={children ? 'code tabbed' : 'code'}>
      {children}
      <pre tabIndex={0}>{paint(code)}</pre>
      <button type="button" className="copy" onClick={() => copy(code)}>{copied ? text.copied : text.copy}</button>
    </div>
  );
}

export function Install({ text }: { text: Text }) {
  const { copied, copy } = useCopy();
  return (
    <button type="button" className="install" onClick={() => copy(INSTALL)}>
      <code>{INSTALL}</code>
      <span>{copied ? text.copied : text.copy}</span>
    </button>
  );
}
