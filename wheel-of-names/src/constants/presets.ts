import type { WheelPreset } from '../types/wheel'

export const WHEEL_PRESETS: WheelPreset[] = [
  {
    id: 'default-team',
    emoji: '🎯',
    category: { vi: 'Phổ biến', en: 'Popular' },
    title: { vi: 'Chọn Tên Ngẫu Nhiên', en: 'Random Name Picker' },
    description: {
      vi: 'Danh sách mẫu gồm 8 thành viên để quay nhanh khi họp nhóm hoặc minigame.',
      en: '8 sample names ready for team standups, giveaways, or quick picks.',
    },
    paletteId: 'editorial',
    entries: {
      vi: ['Minh Anh', 'Gia Bảo', 'Thảo Vy', 'Quốc Huy', 'Ngọc Hân', 'Tuấn Kiệt', 'Khánh Linh', 'Đức Minh'],
      en: ['Alex', 'Maya', 'Jordan', 'Sofia', 'Liam', 'Chloe', 'Ethan', 'Hannah'],
    },
  },
  {
    id: 'lunch-ideas',
    emoji: '🍜',
    category: { vi: 'Đời sống', en: 'Lifestyle' },
    title: { vi: 'Trưa Nay Ăn Gì?', en: 'What to Eat?' },
    description: {
      vi: 'Giải cứu câu hỏi khó nhất mỗi ngày với những món quen thuộc.',
      en: 'Settle the daily lunch debate in one satisfying spin.',
    },
    paletteId: 'terracotta',
    entries: {
      vi: ['Phở bò', 'Cơm tấm', 'Bún chả', 'Bánh mì', 'Mì Quảng', 'Bún bò Huế', 'Sushi', 'Gà rán'],
      en: ['Ramen', 'Tacos', 'Sushi', 'Pizza', 'Poke Bowl', 'Burger', 'Pho', 'Pasta'],
    },
  },
  {
    id: 'lucky-prizes',
    emoji: '🎁',
    category: { vi: 'Sự kiện', en: 'Events' },
    title: { vi: 'Quay Thưởng May Mắn', en: 'Lucky Giveaway' },
    description: {
      vi: 'Các phần thưởng hấp dẫn cho livestream, tiệc công ty hoặc sinh nhật.',
      en: 'Exciting prize slots for livestreams, parties, or company raffles.',
    },
    paletteId: 'sunset',
    entries: {
      vi: ['Giải Đặc Biệt', 'Voucher 500K', 'Tai nghe', 'Voucher 200K', 'Áo thun', 'Ly giữ nhiệt', 'Thêm lượt quay', 'Cảm ơn bạn'],
      en: ['Grand Prize', '$50 Gift Card', 'Headphones', '$20 Gift Card', 'T-Shirt', 'Tumbler', 'Spin Again', 'Bonus Entry'],
    },
  },
  {
    id: 'yes-no',
    emoji: '⚖️',
    category: { vi: 'Quyết định', en: 'Decisions' },
    title: { vi: 'Có hay Không?', en: 'Yes or No?' },
    description: {
      vi: 'Đưa ra quyết định nhanh chóng, công bằng và vui vẻ.',
      en: 'Quick and playful binary decision maker.',
    },
    paletteId: 'ocean',
    entries: {
      vi: ['Có!', 'Không!', 'Có!', 'Không!', 'Hỏi lại sau', 'Làm luôn đi!'],
      en: ['Yes!', 'No!', 'Yes!', 'No!', 'Ask Again', 'Go For It!'],
    },
  },
  {
    id: 'classroom-qa',
    emoji: '📚',
    category: { vi: 'Giáo dục', en: 'Classroom' },
    title: { vi: 'Hoạt Động Lớp Học', en: 'Classroom Icebreaker' },
    description: {
      vi: 'Gọi phát biểu, chọn thử thách hoặc hoạt động khởi động đầu giờ.',
      en: 'Warm-up questions and fun classroom challenges.',
    },
    paletteId: 'pastel',
    entries: {
      vi: ['Nhóm 1', 'Nhóm 2', 'Nhóm 3', 'Nhóm 4', 'Nhóm 5', 'Nhóm 6'],
      en: ['Team Alpha', 'Team Beta', 'Team Gamma', 'Team Delta', 'Team Echo', 'Team Nova'],
    },
  },
  {
    id: 'numbers-1-12',
    emoji: '🎲',
    category: { vi: 'Số học', en: 'Numbers' },
    title: { vi: 'Quay Số 1 – 12', en: 'Numbers 1 – 12' },
    description: {
      vi: 'Bộ số từ 1 đến 12 sắc nét cho trò chơi, xổ số mini hoặc xúc xắc đôi.',
      en: 'Clean numbered wheel from 1 to 12 for games and draws.',
    },
    paletteId: 'citrus',
    entries: {
      vi: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
      en: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
    },
  },
  {
    id: 'standup-topics',
    emoji: '💼',
    category: { vi: 'Công việc', en: 'Work' },
    title: { vi: 'Thứ Tự Thuyết Trình', en: 'Retro & Icebreaker' },
    description: {
      vi: 'Câu hỏi phá băng nhanh cho buổi họp đội nhóm hàng tuần.',
      en: 'Lighthearted prompts for weekly team retrospectives.',
    },
    paletteId: 'forest',
    entries: {
      vi: [
        'Điều vui nhất tuần này?',
        'Một kỹ năng muốn học?',
        'Bài hát đang nghe nhiều?',
        'Món ăn yêu thích?',
        'Nơi muốn đi du lịch?',
        'Mẹo làm việc hiệu quả?',
      ],
      en: [
        'Highlight of the week?',
        'One skill to learn next?',
        'Favorite song right now?',
        'Go-to comfort food?',
        'Dream travel spot?',
        'Best productivity tip?',
      ],
    },
  },
  {
    id: 'workout-spin',
    emoji: '💪',
    category: { vi: 'Sức khỏe', en: 'Fitness' },
    title: { vi: 'Thử Thách Vận Động', en: 'Quick Workout Break' },
    description: {
      vi: 'Nghỉ giải lao 2 phút và vận động cho tỉnh táo giữa giờ làm.',
      en: 'Spin for a quick 2-minute desk break exercise.',
    },
    paletteId: 'monochrome',
    entries: {
      vi: ['20 Squat', '15 Chống đẩy', '45s Plank', '30 Jumping Jack', 'Giãn vai cổ', 'Uống 1 ly nước'],
      en: ['20 Squats', '15 Push-ups', '45s Plank', '30 Jumping Jacks', 'Shoulder Stretch', 'Drink Water'],
    },
  },
]
