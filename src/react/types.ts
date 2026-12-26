import type { CSSProperties, RefObject } from 'react';
import type { CommonProps } from '../core/props';
import type { Placement } from '../dom/fields';

export interface MascoteProps extends CommonProps {
  /** The eyes follow the pointer. In 3D the whole figure turns along. @default false */
  follow?: boolean;
  /** `form`: only look for fields inside this element. Useful with several forms on a page. */
  scope?: RefObject<HTMLElement | null>;
  /** `form`: sits on the field's top edge or stands to its right. @default "auto" */
  placement?: Placement;
  /** `peek` and `form`: stacking order. @default 1000 */
  zIndex?: number;
  className?: string;
  style?: CSSProperties;
}
