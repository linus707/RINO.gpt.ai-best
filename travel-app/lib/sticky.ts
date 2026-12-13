import { Platform, type ViewStyle } from 'react-native';

/** 웹(PC)에서만: 스크롤해도 옆 지도가 따라 내려오게 */
export const stickyTop = (top: number): ViewStyle =>
  (Platform.OS === 'web' ? ({ position: 'sticky', top } as unknown as ViewStyle) : {});
