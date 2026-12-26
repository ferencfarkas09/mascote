import { createContext, useContext, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { withDefaults } from '../core/props';
import type { CommonProps } from '../core/props';

function useShallowStable<T extends object>(value: T): T {
  const ref = useRef(value);
  const before = Object.entries(ref.current);
  const now = value as Record<string, unknown>;
  if (before.length !== Object.keys(value).length || before.some(([key, item]) => !Object.is(item, now[key]))) ref.current = value;
  return ref.current;
}

/** Builds the provider for a platform. Nested providers add to the settings of the outer ones. */
export function createDefaults<Props extends CommonProps>() {
  const Context = createContext<Partial<Props>>({});
  function MascoteProvider({ children, ...props }: Partial<Props> & { children?: ReactNode }) {
    const parent = useContext(Context);
    const own = useShallowStable(props);
    const value = useMemo(() => withDefaults(parent, own) as Partial<Props>, [parent, own]);
    return <Context.Provider value={value}>{children}</Context.Provider>;
  }
  return { MascoteProvider, useDefaults: () => useContext(Context) };
}
