// DAEBANGEO design tokens (React Native)
// 피그마 Selection colors 기준

export const colors = {
  // Brand
  primary: '#7455A0', // 피그마: purple (흰 배경 대비 약 5.9:1)
  primaryBlur: 'rgba(116, 85, 160, 0.6)', // 피그마: purple-blur (purple 60%)
  logo: '#936BC0', // 로고 전용 색 (logo.svg)

  // Accent
  star: '#FFC107', // 별점
  location: '#EF6565', // 위치 핀

  // Text
  text: '#262626',
  textSecondary: '#525252',
  black: '#000000',

  // UI
  background: '#FFFFFF',
  surface: '#F5F5F5',
  border: '#E5E5E5',
  disabled: '#D4D4D4',
} as const;

// React Native는 폰트 fallback 목록을 지원하지 않아서 이름 하나만 지정.
// Pretendard 폰트 파일을 앱에 포함해야 적용됨 (예: expo-font 또는 assets/fonts).
export const fonts = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
} as const;

export const theme = { colors, fonts } as const;
export type Theme = typeof theme;
