// Single source of truth for how the site positions Pornpon to a recruiter.
// The home page hero, the resume page and index.html all read from here
// (via SITE_VARIANT) so the job title never disagrees between pages.
import { resumeVariants } from './resumeVariants';

// Switched from 'content-coordinator' on 2026-11-26, when the Product Owner role at
// Therabis was added. Setting it back restores the earlier resume variant; the home
// page copy below would then need the matching headline.
export const SITE_VARIANT = 'product-owner';
export const siteVariant = resumeVariants[SITE_VARIANT];

export const profile = {
  th: {
    role: siteVariant.titleOverride.th,
    headline: 'งานกระจัดกระจาย ผมจัดให้เป็นระบบ',
    headlineLines: ['งานกระจัดกระจาย', 'ผมจัดให้เป็นระบบ'],
    intro:
      'ผมชื่อพรพล ธนสุวรรณธาร เริ่มจากงานผลิตคอนเทนต์ ขยับมาคุมทีมหน้างาน แล้วมาสร้างระบบ CRM และ ERP ให้ธุรกิจ ล่าสุดเป็น Product Owner ดูแลระบบข้อมูลและงานขายของธุรกิจของขวัญองค์กร',
    stats: [
      { value: '4+', unit: 'ปี', label: 'ผลิตและประสานงานคอนเทนต์' },
      { value: '60+', unit: 'คน', label: 'ทีมที่เคยบริหารโดยตรง' },
      { value: '2', unit: 'ระบบ', label: 'AI MarTech ที่สร้างและใช้งานจริง' },
    ],
  },
  en: {
    role: siteVariant.titleOverride.en,
    headline: 'Scattered work. Made into a system.',
    headlineLines: ['Scattered work.', 'Made into a system.'],
    intro:
      "I'm Pornpon Thanasuwannatarn. I started in content production, moved into running floor teams, then into building CRM and ERP systems for businesses. Most recently I was Product Owner for the data and sales systems of a corporate-gift business.",
    stats: [
      { value: '4+', unit: 'yrs', label: 'producing & coordinating content' },
      { value: '60+', unit: 'people', label: 'managed directly' },
      { value: '2', unit: 'systems', label: 'AI MarTech built and in real use' },
    ],
  },
};
