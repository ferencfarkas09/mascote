/**
 * Marks a control as a form field, for controls without a `name`:
 * `<Select {...useMascoteField('country')} />`. Works the same way in React Native.
 */
export const useMascoteField = (name: string) => ({ 'data-mascote-field': name }) as const;
