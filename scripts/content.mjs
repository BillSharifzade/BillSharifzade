// Every word and link on the profile, in one place. The tiles, their alt text
// and the plain-text version at the foot of the README are all made from this.
// The wording and figures follow billsharifzade.github.io (react/src/data).

const GH = 'https://github.com/BillSharifzade'

export const SITE = 'https://billsharifzade.github.io/'
export const CV = `${SITE}cv/Sharifzoda_Bilol_CV.pdf`

export const LINKS = {
  linkedin: 'https://www.linkedin.com/in/bilal-sharifzade-555bba35a/',
  telegram: 'https://t.me/knight_of_bonnie',
  signal: 'https://signal.me/#eu/Rrvk7a7IZAngzf-XhPOkYe8_X-oy1pc9BSutK9idldmInEXjy8BPEJDELEKtQQlN',
  email: 'mailto:sharifzadebilal@gmail.com',
  mintaka: 'https://dchr.koinotinav.com/mintaka/en/studio/#start',
}

export const NAME = ['Sharifzoda', 'Bilol']
export const ROLES = ['Backend Architect', 'Founder of Mintaka']
export const LEAD = 'I build the parts of a system that are **not allowed to fall over.**'

/** "6 years, 6 months" since the first job, June 2020. */
export function uptime(now = new Date()) {
  const months = (now.getUTCFullYear() - 2020) * 12 + now.getUTCMonth() - 5
  const [y, m] = [Math.floor(months / 12), months % 12]
  return `${y} years${m ? `, ${m} month${m === 1 ? '' : 's'}` : ''}`
}

export const FETCH = [
  ['OS', 'Arch Linux'],
  ['Kernel', 'lirust, pure Rust (WIP)'],
  ['Uptime', uptime()],
  ['Running', '8+ sites in production'],
  ['Load', '5 builds in progress'],
  ['Users', '1,000+ electricians · 25+ companies'],
  ['Packages', 'apiweave · 6 protocols'],
]

// Measured on each project; see the benchmark links in the plain-text version.
export const SIGNALS = [
  ['apiweave', '6 protocols', 'one handler'],
  ['axum', '2.6k rps', 'p99 33 ms'],
  ['moka', '37k rps', 'p99 3.9 ms'],
  ['ledger', '1.9k tx/s', 'p99 50 ms'],
  ['jetstream', 'listening', 'via outbox'],
]

export const ABOUT =
  'Backend architect from **Dushanbe, Tajikistan**. Most of my time goes into **Rust, Go and C**: designing high-load ' +
  'platforms for fintech, telecom and government, then squeezing them until they run well on **low-end Android phones ' +
  'over unstable networks**. The rest goes into teaching teams how **Unix, security and applied AI** actually work.'

export const NUMBERS = [
  { label: 'Smart City', figure: '50–70×', note: 'latency and throughput gain, every change load-tested against production with k6' },
  { label: 'Reporting', figure: '~1000×', note: 'faster regulatory reports for a micro-credit engine: days down to minutes' },
  { label: 'Automation', figure: '10+', note: 'large-scale systems running core business processes for enterprise clients' },
  { label: 'Up to', figure: '80%', note: 'less manual work for those clients, and hiring cut from days to hours' },
]

export const SKILLS = [
  { name: 'Rust', icon: 'rust', star: true, logos: ['actix', 'tokio', 'tauri', 'ratatui'], list: ['Axum', 'Actix', 'Tokio', 'hyper', 'SQLx', 'Tauri', 'Ratatui'] },
  { name: 'Go', icon: 'go', logos: ['go', 'postgresql', 'docker'], list: ['chi', 'pgx', 'service APIs'] },
  { name: 'Linux', icon: 'linux', star: true, logos: ['archlinux', 'gentoo', 'kalilinux', 'gnubash'], list: ['Arch', 'Gentoo', 'Kali', 'kernel', 'systemd', 'Bash'] },
  { name: 'Low-level', icon: 'fa-microchip', logos: ['c', 'zig', 'opengl', 'vulkan'], list: ['C', 'Zig', 'Assembly', 'OpenGL', 'Vulkan'] },
  { name: 'Python', icon: 'python', logos: ['numpy', 'pandas', 'fastapi', 'tensorflow'], list: ['FastAPI', 'Django', 'NumPy', 'pandas', 'TensorFlow'] },
  { name: 'Web', icon: 'fa-square-js', logos: ['typescript', 'react', 'nextdotjs', 'bun'], list: ['TypeScript', 'React', 'Next.js', 'Node.js', 'Bun'] },
  { name: 'Data & infra', icon: 'fa-server', logos: ['postgresql', 'redis', 'apachekafka', 'nginx'], list: ['PostgreSQL', 'Redis', 'Kafka', 'Docker', 'Nginx', 'CI/CD'] },
  { name: 'Security', icon: 'fa-shield-halved', logos: ['owasp', 'gnuprivacyguard', 'wireshark'], list: ['AppSec', 'cryptography', 'network security'] },
]

export const PROJECTS = [
  {
    repo: 'HR_Progress',
    name: 'Competency Matrix Platform',
    stack: [['Go', 'go'], ['PostgreSQL', 'postgresql'], ['React', 'react'], ['TypeScript', 'typescript']],
    blurb: 'Multi-assessor scoring against a **per-grade competency matrix**, with the gaps turned into Individual Development Plans, preceptor matching and predicted-improvement tracking.',
    metrics: [{ figure: '$35k+', note: 'revenue every month' }, { figure: '25+', note: 'companies', dots: 25 }],
  },
  {
    repo: 'Rust-Screenx-HR-Automatization',
    name: 'Recruitment Automation Platform',
    stack: [['Rust', 'rust'], ['PostgreSQL', 'postgresql'], ['Next.js', 'nextdotjs'], ['Telegram', 'telegram']],
    blurb: 'Carries a candidate from registration through **AI-generated testing** to hire, across an HR/ERP system, a Telegram bot and a Mini App, with background workers driving the queue.',
    metrics: [{ figure: '$10k+', note: 'revenue every month' }, { figure: '10+', note: 'companies', dots: 10 }],
  },
  {
    repo: 'tek',
    name: 'TEK Electrical Marketplace',
    stack: [['Rust', 'rust'], ['PostgreSQL', 'postgresql'], ['Next.js', 'nextdotjs'], ['Bun', 'bun']],
    blurb: 'Online store and corporate site for an electrical-equipment supplier: **per-account pricing**, multi-axis product variants, B2B invoicing, and orders synced to 1C and the CRM.',
    metrics: [{ figure: '37k', note: 'rps cached\np99 3.9 ms' }, { figure: '2.6k', note: 'rps own prices\np99 33 ms' }, { figure: '1,000+', note: 'electricians\nuse it' }],
    proof: ['load test', `${GH}/tek/blob/main/backend/README.md?plain=1#L101-L107`],
  },
  {
    repo: 'mintaka_web',
    name: 'Mintaka Studio & Lab',
    stack: [['Rust', 'rust'], ['WebAssembly', 'webassembly'], ['TypeScript', 'typescript']],
    blurb: 'My studio’s website, where **every claim is measured in front of the visitor**: a Rust server with post-quantum TLS and HTTP/3, and a lab of live instruments you can attack yourself.',
    metrics: [{ figure: '<50 µs', note: 'server time\nper request, p99' }, { figure: '<14 kB', note: 'first screen,\ncompressed' }, { figure: '0', note: 'third-party\nrequests' }],
    proof: ['benchmark', `${GH}/mintaka_web/blob/main/bench/results/2026-10-30-koinot-dyu-1.md`],
  },
  {
    repo: 'payment_system',
    name: 'Payment System',
    stack: [['Rust', 'rust'], ['PostgreSQL', 'postgresql'], ['NATS', 'natsdotio'], ['Kotlin', 'kotlin']],
    blurb: 'A **double-entry e-money core** in alpha: idempotent transfers, tamper-evident ledger checkpoints and fingerprint payments, with an Android wallet and an admin console.',
    metrics: [{ figure: '1,870', note: 'transfers a sec\np99 50 ms' }, { figure: '0', note: 'floats, integer\nmoney only' }, { figure: 'SHA-256', note: 'Merkle log,\nEd25519 signed' }],
    proof: ['load test', `${GH}/payment_system/blob/main/crates/loadtest/README.md?plain=1#L216-L228`],
  },
  {
    repo: 'rs-apilib',
    name: 'apiweave, multi-protocol APIs',
    stack: [['Rust', 'rust'], ['GraphQL', 'graphql'], ['OpenAPI', 'openapiinitiative'], ['JSON-RPC', 'json']],
    blurb: 'Declare an operation once; serve it as **REST, GraphQL, JSON-RPC, SOAP, WebSocket and SSE** from one handler. One schema, one validation pass, one error taxonomy, no codegen.',
    metrics: [{ figure: '6', note: 'protocols from\none handler' }, { figure: '297', note: 'tests,\nend to end' }, { figure: '0', note: '*-sys\ndependencies' }],
    proof: ['tests', `${GH}/rs-apilib/blob/main/README.md?plain=1#L183`],
  },
]
export const repoUrl = (p) => `${GH}/${p.repo}`

export const MORE = [
  { repo: 'AutoRAG', name: 'KARAG', lang: 'Python', note: 'Multi-tenant corporate RAG: cited text, computed numbers, clearance inside the query.' },
  { repo: 'AtS_booking', name: 'AtS Booking', lang: 'Python', note: 'Room booking with a Telegram bot, a React admin panel and async FastAPI.' },
  { repo: 'BillSharifzade.github.io', name: 'Portfolio', lang: 'React', note: 'The site this page mirrors, with the CV built to six formats from one source.' },
]

export const WIP = [
  { name: 'kernel', at: 'Mintaka', progress: 0.94, stack: 'Rust · PostgreSQL · Kafka · TigerBeetle', desc: 'C2C money-transfer backend' },
  { name: 'arss', at: 'Azal Rust Software Solutions', progress: 0.6, stack: 'Rust · CRMs · mobile · embedded', desc: 'B2B, B2C and B2G software' },
  { name: 'karag', at: 'Koinoti Nav', progress: 0.5, stack: 'Python · TensorFlow · pgvector', desc: 'closed corporate AI agent, runs locally' },
  { name: 'rff', at: 'personal', progress: 0.5, stack: 'Rust · ASM · C', desc: 'cross-platform app framework in pure Rust' },
  { name: 'lirust', at: 'personal', progress: 0.4, stack: 'Rust', desc: 'OS kernel in pure Rust, inspired by Linux' },
]

export const JOURNEY = [
  { logo: 'azal', date: 'January 2026 - Present', title: 'Head of Software Department', at: 'Azal Telecommunications', note: 'Architecture and technical enablement for enterprise and government-scale systems.' },
  { logo: 'mintaka', date: 'December 2025 - Present', title: 'Founder', at: 'Mintaka', note: 'A software company shipping platforms, systems and SaaS for B2C, B2B and B2G.' },
  { logo: 'kit', date: 'October 2025 - Present', title: 'Backend Architect', at: 'Koinoti Nav', note: 'High-load Rust and Next.js, and a security-first Linux distribution for partners.' },
  { logo: 'milli', date: 'June 2025 - January 2026', title: 'Software Engineer', at: 'Milli Eats', note: 'Three-sided delivery marketplace with realtime tracking on iOS and Android.' },
  { logo: 'technohub', date: 'January 2025 - February 2026', title: 'Technical Instructor', at: 'TechnoHub', note: 'Python, JavaScript, C, Ruby and Assembly, plus AI training for corporate teams.' },
]

export const HOBBIES = [
  ['Astrophysics', 'fa-meteor'],
  ['Mathematics', 'fa-infinity'],
  ['Chess', 'fa-chess-knight'],
  ['Card games', 'spade'],
  ['Guitar', 'fa-guitar'],
  ['Knitting', 'fa-mitten'],
  ['Poems', 'fa-feather-pointed'],
  ['Philosophy', 'fa-yin-yang'],
  ['Bodybuilding', 'fa-dumbbell'],
]
export const HOBBIES_TITLE = 'Cosmos, Strategy, Craft & Words'
export const HOBBIES_NOTE = 'The analytical side and the quiet one: relativity and non-Euclidean geometry, a long game on the board, something made by hand.'

export const CONTACTS = [
  { name: 'Signal', handle: 'qwantum.01', icon: 'signal', cta: 'Message me', href: LINKS.signal },
  { name: 'Telegram', handle: '@knight_of_bonnie', icon: 'telegram', cta: 'Message me', href: LINKS.telegram },
  { name: 'LinkedIn', handle: 'Bilal Sharifzade', icon: 'fa-linkedin', cta: 'Connect', href: LINKS.linkedin },
  { name: 'Website', handle: 'billsharifzade.github.io', icon: 'fa-globe', cta: 'Have a look', href: SITE },
]
export const EMAIL = 'sharifzadebilal@gmail.com'
export const CONTACT_LEAD = ['Hiring, building something, or want to talk systems?', 'Every channel here reaches me directly.']
export const STUDIO_NOTE = 'Need a whole team? We build high-load Rust backends and the fast interfaces on top of them.'

export const CERTS = ['B.Sc. Computer Science, RTSU', 'Cisco CCNA', 'Cisco Certified Instructor', 'Microsoft AZ-900 / AI-900']
