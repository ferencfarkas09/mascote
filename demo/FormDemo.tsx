import { useState } from 'react';
import { Mascote } from 'mascote-kit';
import type { BuiltInLocale } from 'mascote-kit';
import { Code } from './Code';
import type { Text } from './text';

type Values = Record<'name' | 'email' | 'phone' | 'seats', string>;
type Errors = Partial<Record<keyof Values, { type: string }>>;

const check = ({ name, email, phone, seats }: Values): Errors => ({
  ...(name.trim() ? {} : { name: { type: 'required' } }),
  ...(/^\S+@\S+\.\S+$/.test(email) ? {} : { email: { type: email ? 'email' : 'required' } }),
  ...(/^[+\d][\d\s/-]{6,}$/.test(phone) ? {} : { phone: { type: phone ? 'phone' : 'required' } }),
  ...(/^[1-9]\d*$/.test(seats) ? {} : { seats: { type: 'number' } }),
});

export function FormDemo({ text, locale }: { text: Text; locale: BuiltInLocale }) {
  const copy = text.form;
  const [values, setValues] = useState<Values>({ name: { en: 'Anna Smith', hu: 'Kovács Anna', de: 'Anna Schmidt' }[locale], email: 'anna.example.com', phone: '', seats: '2' });
  const [sent, setSent] = useState(false);
  const errors = sent ? check(values) : {};
  const count = Object.keys(errors).length;

  const field = (name: keyof Values, props?: object) => (
    <div className="field">
      <label htmlFor={`demo-${name}`}>{copy[name]}</label>
      <input
        id={`demo-${name}`}
        name={name}
        value={values[name]}
        aria-invalid={Boolean(errors[name])}
        onChange={(event) => setValues({ ...values, [name]: event.target.value })}
        {...props}
      />
    </div>
  );

  return (
    <section className="rose" id="form">
      <div className="pitch">
        <h2 className="big">{copy.heading}</h2>
        <p className="intro">{copy.how}</p>
        <Code text={text} code={'<Mascote mode="form" errors={errors} />'} />
      </div>
      <form className="card" noValidate onSubmit={(event) => { event.preventDefault(); setSent(true); }}>
        <h3 className="form-title">{copy.title}</h3>
        <p className="intro">{copy.intro}</p>
        {field('name', { autoComplete: 'off' })}
        {field('email', { type: 'email', autoComplete: 'off' })}
        {field('phone', { type: 'tel', autoComplete: 'off' })}
        {field('seats', { inputMode: 'numeric' })}
        <div className="row submit">
          <button type="submit" className="primary">{copy.submit}</button>
          <span role="status">{sent && (count ? copy.left(count) : copy.done)}</span>
        </div>
      </form>
      <Mascote mode="form" character="hopp" errors={errors} size={112} zIndex={10} />
    </section>
  );
}
