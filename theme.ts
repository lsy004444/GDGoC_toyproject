// DAEBANGEO design tokens (React Native)
// 피그마 Selection colors 기준 (AI 기능 화면 반영)

// 회색 단계 (Tailwind neutral 팔레트와 동일한 값)
export const gray = {
  50: '#FAFAFA',
  100: '#F5F5F5',
  200: '#E5E5E5',
  300: '#D4D4D4',
  400: '#A1A1A1',
  500: '#737373', // 피그마의 #767676도 이걸로 통일
  600: '#525252',
  700: '#404040',
  800: '#262626',
} as const;

export const colors = {
  // Brand
  primary: '#7455A0', // 피그마: purple (#7455AD도 이걸로 통일)
  primaryBlur: 'rgba(116, 85, 160, 0.6)', // 피그마: purple-blur
  primarySoft: '#F3EEF9', // AI가 채운 칸 배경, 내 기준 적합도 카드 배경
  mapRadius: 'rgba(116, 85, 160, 0.2)', // 매물 상세 지도 반경 원
  logo: '#936BC0', // 로고 전용 (logo.svg)

  // Accent
  star: '#FFC107',
  location: '#EF6565',

  // Status
  success: '#34C759', // 닉네임 사용 가능
  error: '#EF6565', // 닉네임 중복, AI 실패, 삭제 버튼
  positive: '#2E9E4F', // AI 후기 요약 "✓ 좋음"
  caution: '#C48A00', // AI 후기 요약 "⚠ 주의"

  // Warning badge ("⚠ 확인 필요", 잠긴 후기 티저)
  warningBg: '#FFF8E1',
  warningBorder: '#FFC107',
  warningText: '#8A6500',

  // Text
  text: gray[800],
  textSecondary: gray[600],
  textTertiary: gray[500],
  placeholder: gray[400],
  textOnPrimary: '#FFFFFF',

  // UI
  background: '#FFFFFF',
  surface: gray[100],
  surfaceLight: gray[50],
  border: gray[200],
  disabled: gray[300],

  // Overlay (모달·바텀시트 뒤 어두운 배경)
  overlay: 'rgba(0, 0, 0, 0.35)',
  overlayLight: 'rgba(0, 0, 0, 0.2)',
} as const;

// React Native는 폰트 fallback 목록을 지원하지 않아서 이름 하나만 지정.
// Pretendard 폰트 파일을 앱에 포함해야 적용됨 (예: expo-font 또는 assets/fonts).
export const fonts = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
} as const;

export const theme = { colors, gray, fonts } as const;
export type Theme = typeof theme;
