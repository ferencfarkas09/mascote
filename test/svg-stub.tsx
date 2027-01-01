// react-native-svg draws natively. In tests its elements become the matching SVG tags.
import { createElement } from 'react';
import type { ReactNode } from 'react';

type Props = Record<string, unknown> & { children?: ReactNode };
const as = (tag: string) => ({ children, style, ...props }: Props) => createElement(tag, props, children);

export default as('svg');
export const Defs = as('defs');
export const Ellipse = as('ellipse');
export const G = as('g');
export const Path = as('path');
export const RadialGradient = ({ rx, ry, ...props }: Props) => createElement('radialGradient', { r: rx, ...props } as object, props.children);
export const Stop = as('stop');
export const SvgXml = ({ xml }: { xml: string }) => createElement('svg', { dangerouslySetInnerHTML: { __html: xml.replace(/^<svg[^>]*>|<\/svg>$/g, '') } });
