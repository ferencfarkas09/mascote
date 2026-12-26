import type { StyleProp, ViewStyle } from 'react-native';
import type { CommonProps } from '../core/props';

export interface MascoteProps extends CommonProps {
  /** `peek`: distance from the bottom, for example the height of your tab bar or the safe area. @default 0 */
  bottomInset?: number;
  style?: StyleProp<ViewStyle>;
}
