export function Choice<Value extends string>(props: {
  label: string;
  value: Value;
  options: readonly (readonly [Value, string, number?])[];
  onChange: (value: Value) => void;
  look?: 'switch' | 'chips';
}) {
  return (
    <div role="group" aria-label={props.label} className={props.look ?? 'switch'}>
      {props.options.map(([value, name, count]) => (
        <button key={value} type="button" aria-pressed={value === props.value} onClick={() => props.onChange(value)}>
          {name}
          {count !== undefined && <span> {count}</span>}
        </button>
      ))}
    </div>
  );
}
