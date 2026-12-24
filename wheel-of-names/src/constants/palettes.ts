import type { ColorPalette } from '../types/wheel'

export const COLOR_PALETTES: ColorPalette[] = [
  {
    id: 'editorial',
    name: { vi: 'Studio Kinh Điển', en: 'Editorial Classic' },
    description: { vi: 'Tươi sáng, cân bằng, độ tương phản cao', en: 'Vibrant, balanced, crisp contrast' },
    colors: ['#E14D2A', '#F59E0B', '#0D9488', '#2563EB', '#E11D48', '#15803D', '#EA580C', '#0284C7'],
    rimColor: '#18181B',
    hubBg: '#FAF8F4',
    hubText: '#18181B',
  },
  {
    id: 'terracotta',
    name: { vi: 'Đất Nung Ấm', en: 'Warm Terracotta' },
    description: { vi: 'Tông màu gốm mộc, ấm áp, sang trọng', en: 'Earthy ceramic warmth, timeless feel' },
    colors: ['#C2410C', '#D97706', '#65A30D', '#0F766E', '#B45309', '#9A3412', '#4D7C0F', '#115E59'],
    rimColor: '#292524',
    hubBg: '#FFFBEB',
    hubText: '#292524',
  },
  {
    id: 'ocean',
    name: { vi: 'Gió Biển', en: 'Ocean Breeze' },
    description: { vi: 'Xanh dương dịu mắt, hiện đại, dễ chịu', en: 'Cool coastal blues & seafoam teals' },
    colors: ['#0369A1', '#0891B2', '#0D9488', '#2563EB', '#0284C7', '#14B8A6', '#1D4ED8', '#0E7490'],
    rimColor: '#0F172A',
    hubBg: '#F8FAFC',
    hubText: '#0F172A',
  },
  {
    id: 'pastel',
    name: { vi: 'Pastel Nhẹ Nhàng', en: 'Soft Pastel' },
    description: { vi: 'Nhẹ nhàng, thân thiện cho lớp học', en: 'Gentle, playful tones for classrooms' },
    colors: ['#FCA5A5', '#FCD34D', '#86EFAC', '#93C5FD', '#FDBA74', '#5EEAD4', '#F9A8D4', '#A5F3FC'],
    rimColor: '#3F3F46',
    hubBg: '#FFFFFF',
    hubText: '#27272A',
  },
  {
    id: 'citrus',
    name: { vi: 'Cam Chanh Tươi', en: 'Citrus Pop' },
    description: { vi: 'Năng lượng bùng nổ cho sự kiện, game show', en: 'High-energy palette for events & streams' },
    colors: ['#F97316', '#EAB308', '#84CC16', '#10B981', '#EF4444', '#F59E0B', '#22C55E', '#06B6D4'],
    rimColor: '#18181B',
    hubBg: '#FEFCE8',
    hubText: '#18181B',
  },
  {
    id: 'forest',
    name: { vi: 'Rừng Xanh Sage', en: 'Forest Sage' },
    description: { vi: 'Tự nhiên, thư thái, tinh tế', en: 'Calm botanical greens and warm sand' },
    colors: ['#166534', '#4D7C0F', '#0F766E', '#CA8A04', '#15803D', '#65A30D', '#0D9488', '#D97706'],
    rimColor: '#14532D',
    hubBg: '#F7FEE7',
    hubText: '#14532D',
  },
  {
    id: 'sunset',
    name: { vi: 'Hoàng Hôn San Hô', en: 'Sunset Coral' },
    description: { vi: 'Ấm rực, nổi bật khi trình chiếu màn lớn', en: 'Radiant corals and amber for big screens' },
    colors: ['#BE123C', '#E11D48', '#EA580C', '#D97706', '#F43F5E', '#F97316', '#F59E0B', '#9F1239'],
    rimColor: '#27171A',
    hubBg: '#FFF1F2',
    hubText: '#4C0519',
  },
  {
    id: 'monochrome',
    name: { vi: 'Tối Giản Đen Trắng', en: 'Monochrome Print' },
    description: { vi: 'Đậm chất tạp chí tối giản, cực kỳ thanh lịch', en: 'Minimalist ink & paper editorial contrast' },
    colors: ['#18181B', '#E4E4E7', '#3F3F46', '#F4F4F5', '#27272A', '#D4D4D8', '#52525B', '#FAFAFA'],
    rimColor: '#09090B',
    hubBg: '#E14D2A',
    hubText: '#FFFFFF',
  },
]

export function getPaletteById(id: string): ColorPalette {
  return COLOR_PALETTES.find((p) => p.id === id) ?? COLOR_PALETTES[0]
}
