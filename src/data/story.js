// Copy for the home page chapters, Thai and English.
//
// Employers, titles and dates are not repeated here: the history chapter reads
// them from `translations.js` (the canonical work history). What is here is the
// narrative around them. Every statement describes work the owner did; nothing
// is a measured outcome unless it says so.
//
// `state` marks how far a piece of work went, and the page draws it as a line
// style:  live = in real use · built = built or handed over, use not measured
//         open = scaffolded, unfinished

import shotLightroom from '../assets/02.webp';
import shotTimeline from '../assets/03.webp';
import shotBackstage from '../assets/04.webp';
import shotFleet from '../assets/06.webp';
import shotSignage from '../assets/dimsum.webp';
import shotCart from '../assets/pre_mock1.webp';
import shotPackaging from '../assets/pre_packaging.webp';

export const GITHUB_URL = 'https://github.com/Freshair129';

export const story = {
  th: {
    nav: [
      { id: 'arc', label: 'เส้นทาง' },
      { id: 'systems', label: 'ระบบ' },
      { id: 'principles', label: 'หลักคิด' },
      { id: 'history', label: 'ประวัติ' },
      { id: 'content', label: 'คอนเทนต์' },
      { id: 'contact', label: 'ติดต่อ' },
    ],
    navLabel: 'บทในหน้านี้',
    langLabel: 'ภาษา',
    hero: {
      available: 'เปิดรับงานใหม่ ประจำกรุงเทพฯ',
      resume: 'ดู Resume ฉบับเต็ม',
      contact: 'ติดต่อพรพล',
      hintPointer: 'ลากเมาส์ผ่านจุดให้กระจาย แล้วมันจะกลับเข้าที่เอง',
      hintTouch: 'เลื่อนลง จุดชุดเดิมจะเปลี่ยนรูปตามงานแต่ละช่วง',
    },
    arc: {
      label: 'เส้นทางการทำงาน',
      steps: [
        {
          years: '2019–2023',
          verb: 'จัด',
          lead: 'คอนเทนต์ออกตามแพลน ต่อเนื่องสามปี',
          body:
            'วาง Content Calendar รายวันถึงรายเดือนให้ Saint Thonglor Clinic คุมบรีฟและคิวถ่ายทำ ประสานทีมแพทย์กับเอเจนซี่ภายนอก แล้วลงมือตัดต่อและทำ Motion Graphic เอง',
          places: ['Saint Thonglor Clinic', 'U-Turn Shop', 'Punnisa Clinic'],
        },
        {
          years: '2024–2025',
          verb: 'คุม',
          lead: 'ทีมหน้างานกว่า 60 คน',
          body:
            'รองผู้จัดการที่ Hospital Feel Good Club แบ่งโซน มอบหมายงาน จัดตารางเวร และประเมิน KPI ของทีม Service กับ Host/PR ทั้งยังเป็นคนอบรมพนักงานให้ใช้ระบบ POS, CRM และ Loyalty',
          places: ['Hospital Feel Good Club', 'Joe Luxury Car Service'],
        },
        {
          years: '2026',
          verb: 'วัด',
          lead: 'ระบบที่บอกได้ว่าคนใช้จริงไหม',
          body:
            'ที่ V School ผมสร้าง CRM ที่รวมแชต Meta และ LINE ไว้ที่เดียว ให้ AI ประเมินการตอบแชตของแอดมินรายคน แล้วออกรายงาน KPI รายเดือน ในระบบเดียวกันผมออกแบบสต็อกวัตถุดิบที่ตัดตามสูตรของแต่ละคอร์ส และวงจรจัดซื้อตั้งแต่ใบสั่งซื้อถึงรับของ',
          places: ['V School Food Institute'],
        },
        {
          years: '2026',
          verb: 'ย้าย',
          lead: 'เอกสารทั้งธุรกิจ เข้าแหล่งข้อมูลเดียว',
          body:
            'ในฐานะ Product Owner ของ SmartGift ผมสร้าง pipeline ดึงใบราคา แคตตาล็อก และข้อมูลจาก FlowAccount เข้าฐานข้อมูลกลางที่ตรวจย้อนกลับได้ ย้ายงานขายเข้ามาทำบนระบบ ต่อฐานความรู้เข้ากับ LINE Chatbot ของบริษัท และเตรียมข้อมูลให้ฝ่ายบัญชีกระทบยอด',
          note: 'ส่งมอบให้ทีม in-house เมื่อครบสัญญา 3 เดือน โมดูลจัดซื้อวางโครงไว้แล้ว แต่ยังไม่ได้อบรมผู้ใช้',
          places: ['Terabiz'],
        },
      ],
    },
    systems: {
      title: 'ระบบที่สร้าง\nและสถานะจริงของแต่ละชิ้น',
      lead:
        'ในหน้านี้ลายเส้นคือสถานะ เส้นทึบคือใช้งานจริง เส้นประคือยังไม่จบ งานที่ส่งมอบแล้วผมยังไม่นับว่าสำเร็จ จนกว่าจะได้วัดผลการใช้',
      legendLabel: 'ความหมายของลายเส้น',
      states: {
        live: 'ใช้งานจริง',
        built: 'สร้างหรือส่งมอบแล้ว ยังไม่ได้วัดผลการใช้',
        open: 'วางโครงไว้ ยังไม่จบ',
      },
      statesShort: { live: 'ใช้งานจริง', built: 'ส่งมอบแล้ว ยังไม่วัดผล', open: 'ยังไม่จบ' },
      items: [
        {
          id: 'vschool',
          title: 'Zuri และ V School CRM',
          where: 'V School Food Institute',
          state: 'live',
          body:
            'Zuri คือระบบ ERP ที่ผมพัฒนาเอง ที่นี่ปรับมาเป็นระบบหลังบ้านของโรงเรียนสอนทำอาหาร รวมแชตลูกค้า การขายหน้าร้าน สต็อกวัตถุดิบ และการจัดซื้อไว้ในที่เดียว',
          parts: [
            { label: 'Unified Inbox รวมแชต Meta และ LINE', state: 'live' },
            { label: 'รายงาน KPI การตอบแชตของแอดมิน ประเมินด้วย AI', state: 'live' },
            { label: 'POS สำหรับขายคอร์สและสินค้า', state: 'built' },
            { label: 'สต็อกวัตถุดิบ ตัดตามสูตรของแต่ละคอร์ส', state: 'built' },
            { label: 'จัดซื้อ จากใบสั่งซื้อถึงรับของ', state: 'built' },
          ],
          shots: [
            { src: '/marketing/crm_stock.webp', alt: 'หน้าคลังวัตถุดิบห้องครัวใน V School CRM', w: 1440, h: 900 },
            { src: '/marketing/crm_pos.webp', alt: 'หน้า POS ของ V School', w: 1440, h: 900 },
            { src: '/marketing/zuri_leaderboard.webp', alt: 'หน้าสรุปผลงานทีมใน Zuri', w: 1024, h: 478 },
          ],
        },
        {
          id: 'smartgift',
          title: 'ระบบข้อมูลและงานขายของ SmartGift',
          where: 'Terabiz',
          state: 'built',
          body:
            'ปรับ Zuri ให้เข้ากับ workflow ของ SmartGift รวมเอกสารธุรกิจที่กระจายอยู่ใน Excel, PDF และ Google Drive ให้เป็นฐานข้อมูลเดียวที่ตรวจย้อนกลับได้ แล้วต่อออกไปยังงานขาย แดชบอร์ดผู้บริหาร และแชตบอต',
          flow: {
            sources: ['ใบราคา', 'แคตตาล็อก', 'FlowAccount', 'Google Drive'],
            core: 'Pipeline และ Source of Truth',
            coreNote: 'ทุกตัวเลขสาวกลับไปหาไฟล์ต้นทางได้',
            outputs: [
              { label: 'งานขายบนระบบ', state: 'built' },
              { label: 'แดชบอร์ดผู้บริหาร', state: 'built' },
              { label: 'ฐานความรู้ และ LINE Chatbot', state: 'built' },
              { label: 'ข้อมูลกระทบยอดให้ฝ่ายบัญชี', state: 'built' },
              { label: 'จัดซื้อ', state: 'open' },
            ],
          },
        },
        {
          id: 'zuri-ai',
          title: 'zuri.ai',
          where: 'ผลิตภัณฑ์ของตัวเอง กำลังพัฒนา',
          state: 'open',
          body:
            'ระบบปฏิบัติการธุรกิจที่รับงานผ่าน LINE และมีเว็บเป็นหลังบ้าน แบ่งโมดูลตามหลัก ERP โดยมี PRD และบันทึกการตัดสินใจกำกับทุกส่วน',
          parts: [
            { label: 'Inventory บัญชีสต็อก ล็อต และสูตรการผลิต', state: 'built' },
            { label: 'Procurement ผู้ขาย ใบสั่งซื้อ และการรับของ', state: 'built' },
            { label: 'Customer กล่องข้อความและงานติดตามลูกค้า', state: 'built' },
            { label: 'Order Management ใบสั่งขายและการชำระเงิน', state: 'open' },
            { label: 'Warehouse ตำแหน่งจัดเก็บและการตรวจนับ', state: 'open' },
          ],
          shots: [
            { src: '/marketing/zuriai_inventory.webp', alt: 'หน้าคลังสินค้าใน zuri.ai ข้อมูลทดสอบ', w: 1280, h: 720 },
            { src: '/marketing/zuriai_procurement.webp', alt: 'หน้าใบสั่งซื้อและใบรับของใน zuri.ai ข้อมูลทดสอบ', w: 1280, h: 720 },
          ],
        },
        {
          id: 'fung',
          title: 'FUNG ผู้ช่วยการประชุม',
          where: 'ผลิตภัณฑ์ของตัวเอง เปิดเบต้าบน Windows',
          state: 'built',
          body:
            'แอปเดสก์ท็อปที่บันทึกเสียงประชุมและถอดความบนเครื่องของผู้ใช้เอง เป้าหมายคือผู้ช่วยที่ฟัง เข้าใจ ค้นข้อมูล และช่วยลงมือระหว่างประชุม แล้วสรุปกับงานติดตามให้หลังจบ',
          parts: [
            { label: 'บันทึกเสียงและถอดความบนเครื่อง (เบต้า v0.1.0)', state: 'built' },
            { label: 'ทบทวนบันทึกการประชุมย้อนหลัง', state: 'built' },
            { label: 'เก็บข้อมูลการประชุมใน GenesisBlockDB บนเครื่อง', state: 'built' },
            { label: 'ผู้ช่วยที่ช่วยค้นข้อมูลและลงมือระหว่างประชุม', state: 'open' },
            { label: 'แอปมือถือ', state: 'open' },
          ],
          shots: [
            { src: '/marketing/fung_live.webp', alt: 'หน้าประชุมสดของ FUNG Desktop', w: 1280, h: 720 },
            { src: '/marketing/fung_review_mockup.webp', alt: 'แบบร่างหน้าบันทึกย้อนหลังของ FUNG (mockup ข้อมูลตัวอย่าง)', w: 1440, h: 901 },
          ],
        },
        {
          id: 'genesisblock',
          title: 'GenesisBlockDB',
          where: 'ผลิตภัณฑ์ของตัวเอง โอเพนซอร์ส',
          state: 'built',
          body:
            'ฐานข้อมูลกราฟและเวกเตอร์แบบฝังในแอป ทำงานบนเครื่องเป็นหลัก เขียนแกนด้วย Rust ใช้เก็บความสัมพันธ์ของข้อมูลให้แอป AI และแอปที่ข้อมูลโยงกันเยอะ เป็นฐานข้อมูลของ FUNG, NotiKeeper และ GoVibe',
          parts: [
            { label: 'แกน Rust: WAL, กราฟ, ดัชนีเวกเตอร์ HNSW และประวัติย้อนเวลา', state: 'built' },
            { label: 'แพ็กเกจ Node.js, REST server, MCP server และ Docker', state: 'built' },
            { label: 'SDK สำหรับ iOS, Android และ React Native', state: 'built' },
            { label: 'โครงสร้างกราฟแคตตาล็อกสินค้าของ SmartGift', state: 'built' },
            { label: 'แพ็กเกจ Rust บน crates.io', state: 'open' },
          ],
        },
      ],
    },
    coverage: {
      title: 'งาน ERP ที่ทำมาแล้ว\nและทำถึงขั้นไหน',
      columns: ['งาน', 'สิ่งที่ทำ', 'สถานะ'],
      rows: [
        {
          area: 'งานขายและ CRM',
          lines: [
            { text: 'Unified Inbox รวมแชตลูกค้าที่ V School', state: 'live' },
            { text: 'ย้ายงานขายของ SmartGift เข้ามาทำบนระบบ', state: 'built' },
          ],
        },
        {
          area: 'สินค้าคงคลัง',
          lines: [
            { text: 'สต็อกวัตถุดิบตัดตามสูตรอาหาร ที่ V School', state: 'built' },
            { text: 'BOM ของชุดของขวัญและต้นทุนนำเข้า ที่ SmartGift', state: 'built' },
          ],
        },
        {
          area: 'จัดซื้อ',
          lines: [
            { text: 'วงจรใบสั่งซื้อถึงรับของ ที่ V School', state: 'built' },
            { text: 'โครงโมดูลจัดซื้อของ SmartGift ยังไม่ได้อบรมผู้ใช้', state: 'open' },
          ],
        },
        {
          area: 'ข้อมูลบัญชี',
          lines: [{ text: 'เตรียมข้อมูลจาก FlowAccount ให้ฝ่ายบัญชีกระทบยอด', state: 'built' }],
        },
        {
          area: 'ย้ายข้อมูล',
          lines: [{ text: 'Pipeline จากเอกสารและ Google Drive เข้าฐานข้อมูลกลาง และสอนทีมย้ายข้อมูลเอง', state: 'built' }],
        },
        {
          area: 'ฐานความรู้และแชตบอต',
          lines: [{ text: 'ฐานความรู้ที่ต่อกับ LINE Chatbot ของบริษัท', state: 'built' }],
        },
        {
          area: 'วัดผลการใช้งาน',
          lines: [{ text: 'รายงาน KPI การตอบแชตของแอดมิน ที่ V School', state: 'live' }],
        },
        {
          area: 'อบรมผู้ใช้',
          lines: [{ text: 'อบรมพนักงานให้ใช้ POS, CRM และ Loyalty ที่ Hospital Feel Good Club', state: 'live' }],
        },
      ],
    },
    principles: {
      label: 'หลักที่ผมยึดเวลาทำระบบ',
      text:
        'ระบบดีแค่ไหน ถ้าคนไม่ใช้ก็ไร้ค่า ผมจึงวัดว่าคนใช้จริงไหม ก่อนจะบอกว่างานเสร็จ ข้อมูลขยะเข้า ผลลัพธ์ก็เป็นขยะ ผมจึงเริ่มจากจัดต้นทางให้สะอาด และตัวเลขทุกตัวต้องสาวกลับไปหาที่มาได้ ถ้ายังไม่มีข้อมูล ผมจะเขียนว่ายังไม่มี',
      note: 'หน้านี้ทำตามหลักเดียวกัน จึงไม่มีตัวเลขผลลัพธ์ที่ผมยังไม่ได้วัดเอง',
    },
    history: {
      title: 'ประวัติการทำงาน',
      columns: ['ช่วงเวลา', 'ตำแหน่งและที่ทำงาน', 'รูปแบบ'],
      educationTitle: 'การศึกษา',
      toolsTitle: 'เครื่องมือ',
      toolGroups: { marketing: 'การตลาดและข้อมูล', design: 'ออกแบบและสื่อ', ai: 'AI', office: 'สำนักงาน' },
      resume: 'เปิด Resume ฉบับพิมพ์ได้',
    },
    content: {
      title: 'ก่อนทำระบบ\nผมทำคอนเทนต์',
      body:
        'ถ่าย ตัดต่อ ทำ Motion Graphic และออกแบบสื่อเองมาตั้งแต่ปี 2019 งานที่เผยแพร่แล้วอยู่ในหน้า Portfolio ส่วนภาพเบื้องหลังอยู่ในแกลเลอรี่',
      portfolio: 'ดูผลงานวิดีโอ',
      gallery: 'ดูแกลเลอรี่ภาพ',
      frames: [
        { src: shotTimeline, caption: 'ไทม์ไลน์ตัดต่อวิดีโอ', w: 1536, h: 2048 },
        { src: shotLightroom, caption: 'ปรับแต่งภาพถ่ายใน Lightroom', w: 1600, h: 906 },
        { src: shotBackstage, caption: 'เบื้องหลังกองถ่าย', w: 960, h: 720 },
        { src: shotPackaging, caption: 'ออกแบบบรรจุภัณฑ์ V Signature', w: 1600, h: 1011 },
        { src: shotCart, caption: 'ม็อกอัปรถเข็น V Signature', w: 1600, h: 2267 },
        { src: shotSignage, caption: 'ป้าย The V School Express', w: 1600, h: 800 },
        { src: shotFleet, caption: 'ขบวนรถของ Joe Luxury Car Service', w: 1536, h: 2048 },
      ],
    },
    contact: {
      title: 'คุยกันได้เลย',
      body: 'โทร ส่งอีเมล หรือฝากข้อความไว้ในแบบฟอร์ม ผมจะติดต่อกลับเอง',
      phone: 'โทร',
      email: 'อีเมล',
      location: 'ที่อยู่',
      github: 'GitHub',
      portraitAlt: 'พรพลถือไมค์ขณะเป็นพิธีกร',
      footer: 'ทุกจุดบนหน้านี้คือจุดชุดเดียวกัน',
    },
  },
  en: {
    nav: [
      { id: 'arc', label: 'Path' },
      { id: 'systems', label: 'Systems' },
      { id: 'principles', label: 'Principles' },
      { id: 'history', label: 'History' },
      { id: 'content', label: 'Content' },
      { id: 'contact', label: 'Contact' },
    ],
    navLabel: 'Chapters on this page',
    langLabel: 'Language',
    hero: {
      available: 'Available for work, based in Bangkok',
      resume: 'View full resume',
      contact: 'Contact Pornpon',
      hintPointer: 'Drag across the dots to scatter them. They settle back on their own.',
      hintTouch: 'Scroll down. The same dots take the shape of each job.',
    },
    arc: {
      label: 'Career path',
      steps: [
        {
          years: '2019–2023',
          verb: 'Arrange',
          lead: 'Content on schedule, three years running.',
          body:
            'Daily-to-monthly content calendars for Saint Thonglor Clinic: briefs, shoot schedules, and coordination between the medical team and an outside agency. I edited the video and motion graphics myself.',
          places: ['Saint Thonglor Clinic', 'U-Turn Shop', 'Punnisa Clinic'],
        },
        {
          years: '2024–2025',
          verb: 'Run',
          lead: 'A floor team of more than 60.',
          body:
            'Deputy Manager at Hospital Feel Good Club: zoning, assignments, shift rosters and KPI reviews for the service and host teams. I also trained staff on the POS, CRM and loyalty systems.',
          places: ['Hospital Feel Good Club', 'Joe Luxury Car Service'],
        },
        {
          years: '2026',
          verb: 'Measure',
          lead: 'A system that shows whether people use it.',
          body:
            "At V School I built a CRM that brings Meta and LINE chats into one inbox, has AI review each admin's replies, and produces a monthly KPI report. In the same system I designed ingredient stock deducted by each course's recipes, and purchasing from order to goods receipt.",
          places: ['V School Food Institute'],
        },
        {
          years: '2026',
          verb: 'Migrate',
          lead: "A business's documents, into one source of truth.",
          body:
            "As Product Owner for SmartGift I built the pipeline that pulls price sheets, catalogues and FlowAccount exports into one auditable database, moved the sales process onto the system, connected the knowledge base to the company's LINE chatbot, and prepared data for accounting to reconcile.",
          note: 'Handed over to the in-house team at the end of a three-month contract. Purchasing was scaffolded; user training had not started.',
          places: ['Terabiz'],
        },
      ],
    },
    systems: {
      title: 'What I built, and where each piece stands.',
      lead:
        "On this page, line style is status. Solid means in real use; dashed means unfinished. I don't count handed-over work as a success until its use has been measured.",
      legendLabel: 'What the line styles mean',
      states: {
        live: 'In real use',
        built: 'Built or handed over, use not yet measured',
        open: 'Scaffolded, unfinished',
      },
      statesShort: { live: 'In use', built: 'Delivered, unmeasured', open: 'Unfinished' },
      items: [
        {
          id: 'vschool',
          title: 'Zuri and V School CRM',
          where: 'V School Food Institute',
          state: 'live',
          body:
            'Zuri is the ERP I built myself. Here it became the back office of a cooking school: customer chat, point of sale, ingredient stock and purchasing in one place.',
          parts: [
            { label: 'Unified inbox for Meta and LINE chats', state: 'live' },
            { label: 'Admin chat KPI reports, reviewed by AI', state: 'live' },
            { label: 'POS for courses and products', state: 'built' },
            { label: "Ingredient stock, deducted by each course's recipes", state: 'built' },
            { label: 'Purchasing, from order to goods receipt', state: 'built' },
          ],
          shots: [
            { src: '/marketing/crm_stock.webp', alt: 'Kitchen ingredient stock screen in V School CRM', w: 1440, h: 900 },
            { src: '/marketing/crm_pos.webp', alt: 'V School point-of-sale screen', w: 1440, h: 900 },
            { src: '/marketing/zuri_leaderboard.webp', alt: 'Team performance summary in Zuri', w: 1024, h: 478 },
          ],
        },
        {
          id: 'smartgift',
          title: 'SmartGift data and sales system',
          where: 'Terabiz',
          state: 'built',
          body:
            'Zuri adapted to the SmartGift workflow: business documents scattered across Excel, PDF and Google Drive, brought into one auditable database, then connected to sales, an executive dashboard and a chatbot.',
          flow: {
            sources: ['Price sheets', 'Catalogues', 'FlowAccount', 'Google Drive'],
            core: 'Pipeline and source of truth',
            coreNote: 'Every figure traces back to its source file',
            outputs: [
              { label: 'Sales on the system', state: 'built' },
              { label: 'Executive dashboard', state: 'built' },
              { label: 'Knowledge base and LINE chatbot', state: 'built' },
              { label: 'Reconciliation data for accounting', state: 'built' },
              { label: 'Purchasing', state: 'open' },
            ],
          },
        },
        {
          id: 'zuri-ai',
          title: 'zuri.ai',
          where: 'My own product, in development',
          state: 'open',
          body:
            'A business operating system that takes work in through LINE and uses the web as its back office. Modules follow ERP domains, each governed by a PRD and decision records.',
          parts: [
            { label: 'Inventory: stock ledger, lots and recipes', state: 'built' },
            { label: 'Procurement: suppliers, purchase orders, goods receipts', state: 'built' },
            { label: 'Customer: inbox and sales follow-ups', state: 'built' },
            { label: 'Order management: sales orders and payments', state: 'open' },
            { label: 'Warehouse: storage locations and stocktakes', state: 'open' },
          ],
          shots: [
            { src: '/marketing/zuriai_inventory.webp', alt: 'Inventory screen in zuri.ai, test data', w: 1280, h: 720 },
            { src: '/marketing/zuriai_procurement.webp', alt: 'Purchase order and goods receipt screen in zuri.ai, test data', w: 1280, h: 720 },
          ],
        },
        {
          id: 'fung',
          title: 'FUNG meeting assistant',
          where: 'My own product, public beta on Windows',
          state: 'built',
          body:
            'A desktop app that records meetings and transcribes them on the user\'s own machine. The goal is an assistant that listens, understands, looks things up and helps act during the meeting, then leaves a summary and follow-ups afterwards.',
          parts: [
            { label: 'On-device recording and transcription (beta v0.1.0)', state: 'built' },
            { label: 'Reviewing past meeting records', state: 'built' },
            { label: 'Meeting data stored locally in GenesisBlockDB', state: 'built' },
            { label: 'Assistant that looks things up and acts during the meeting', state: 'open' },
            { label: 'Mobile app', state: 'open' },
          ],
          shots: [
            { src: '/marketing/fung_live.webp', alt: 'Live meeting screen in FUNG Desktop', w: 1280, h: 720 },
            { src: '/marketing/fung_review_mockup.webp', alt: 'Design mockup of the FUNG meeting history screen, sample data', w: 1440, h: 901 },
          ],
        },
        {
          id: 'genesisblock',
          title: 'GenesisBlockDB',
          where: 'My own product, open source',
          state: 'built',
          body:
            'An embedded, local-first graph and vector database with a Rust core. It stores connected data for AI apps and other relationship-heavy apps, and is the database behind FUNG, NotiKeeper and GoVibe.',
          parts: [
            { label: 'Rust core: WAL, property graph, HNSW vector index and bitemporal history', state: 'built' },
            { label: 'Node.js package, REST server, MCP server and Docker image', state: 'built' },
            { label: 'iOS, Android and React Native SDKs', state: 'built' },
            { label: 'Product catalog graph schema for SmartGift', state: 'built' },
            { label: 'Rust crate on crates.io', state: 'open' },
          ],
        },
      ],
    },
    coverage: {
      title: 'ERP work so far, and how far each went.',
      columns: ['Area', 'What I did', 'Status'],
      rows: [
        {
          area: 'Sales and CRM',
          lines: [
            { text: 'Unified customer inbox at V School', state: 'live' },
            { text: "Moved SmartGift's sales process onto the system", state: 'built' },
          ],
        },
        {
          area: 'Inventory',
          lines: [
            { text: 'Recipe-based ingredient stock at V School', state: 'built' },
            { text: 'Gift-set BOM and landed cost at SmartGift', state: 'built' },
          ],
        },
        {
          area: 'Purchasing',
          lines: [
            { text: 'Purchase order to goods receipt at V School', state: 'built' },
            { text: 'Purchasing module scaffold at SmartGift; users not yet trained', state: 'open' },
          ],
        },
        {
          area: 'Accounting data',
          lines: [{ text: 'Prepared FlowAccount data for accounting to reconcile', state: 'built' }],
        },
        {
          area: 'Data migration',
          lines: [{ text: 'Pipeline from documents and Google Drive into one database, and taught the team to migrate data themselves', state: 'built' }],
        },
        {
          area: 'Knowledge base and chatbot',
          lines: [{ text: "Knowledge base connected to the company's LINE chatbot", state: 'built' }],
        },
        {
          area: 'Measuring use',
          lines: [{ text: 'Admin chat KPI reports at V School', state: 'live' }],
        },
        {
          area: 'User training',
          lines: [{ text: 'Trained staff on POS, CRM and loyalty at Hospital Feel Good Club', state: 'live' }],
        },
      ],
    },
    principles: {
      label: 'What I hold to when building systems',
      text:
        "A system is worth nothing if people don't use it, so I measure real use before I call the work done. Garbage in, garbage out, so I start by cleaning the source. And every number has to trace back to where it came from. If the data isn't there yet, I say so.",
      note: "This page follows the same rule, so it carries no outcome figures I haven't measured myself.",
    },
    history: {
      title: 'Work history',
      columns: ['Period', 'Role and employer', 'Type'],
      educationTitle: 'Education',
      toolsTitle: 'Tools',
      toolGroups: { marketing: 'Marketing and data', design: 'Design and media', ai: 'AI', office: 'Office' },
      resume: 'Open the printable resume',
    },
    content: {
      title: 'Before systems, I made content.',
      body:
        "I've shot, edited, animated and designed my own material since 2019. Published work is on the Portfolio page; behind-the-scenes photos are in the gallery.",
      portfolio: 'See video work',
      gallery: 'See the photo gallery',
      frames: [
        { src: shotTimeline, caption: 'Video editing timeline', w: 1536, h: 2048 },
        { src: shotLightroom, caption: 'Retouching in Lightroom', w: 1600, h: 906 },
        { src: shotBackstage, caption: 'Behind the scenes on a shoot', w: 960, h: 720 },
        { src: shotPackaging, caption: 'V Signature packaging design', w: 1600, h: 1011 },
        { src: shotCart, caption: 'V Signature cart mockup', w: 1600, h: 2267 },
        { src: shotSignage, caption: 'The V School Express signage', w: 1600, h: 800 },
        { src: shotFleet, caption: 'Joe Luxury Car Service fleet', w: 1536, h: 2048 },
      ],
    },
    contact: {
      title: "Let's talk.",
      body: 'Call, email, or leave a message in the form and I will get back to you.',
      phone: 'Phone',
      email: 'Email',
      location: 'Location',
      github: 'GitHub',
      portraitAlt: 'Pornpon holding a microphone while hosting an event',
      footer: 'Every dot on this page is the same set of dots.',
    },
  },
};
