// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { messagesIn, registerLocale, templates } from '../src/core';
import '../src/element';
import { Mascote } from '../src/react';

afterEach(cleanup);
const TEXTS = { en: ['Hello'], hu: ['Szia'], de: ['Hallo'] };

describe('languages', () => {
  it('picks the list of the language, a close one, English, or the first', () => {
    expect(messagesIn(TEXTS, 'hu')).toEqual(['Szia']);
    expect(messagesIn(TEXTS, 'de-AT')).toEqual(['Hallo']);
    expect(messagesIn(TEXTS, 'fr')).toEqual(['Hello']);
    expect(messagesIn({ fr: ['Salut'] }, 'hu')).toEqual(['Salut']);
    expect(messagesIn(['One'], 'hu')).toEqual(['One']);
    expect(messagesIn(undefined, 'hu')).toBeUndefined();
    expect(messagesIn(TEXTS, 'constructor')).toEqual(['Hello']);
  });

  it('speaks German out of the box', () => {
    render(<Mascote locale="de" messages={TEXTS} />);
    expect(screen.getByText('Hallo')).toBeTruthy();
    expect(screen.getByRole('button').getAttribute('aria-label')).toBe('Miu, Katze. Sag etwas anderes');
  });

  it('learns further languages', () => {
    registerLocale('fr', { ...templates.en, labels: { close: 'Fermer', another: 'Dis autre chose' } });
    render(<Mascote locale="fr-CA" messages={{ fr: ['Salut'] }} />);
    expect(screen.getByText('Salut')).toBeTruthy();
    expect(screen.getByRole('button').getAttribute('aria-label')).toBe('Miu, cat. Dis autre chose');
  });

  it('works in the custom element too', () => {
    const element = document.createElement('mascote-figure');
    element.setAttribute('locale', 'hu');
    element.setAttribute('messages', JSON.stringify(TEXTS));
    document.body.append(element);
    expect(element.shadowRoot!.textContent).toContain('Szia');
    element.remove();
  });
});
