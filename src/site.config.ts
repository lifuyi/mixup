// Central site settings. Change these before launch.
export const SITE = {
  name: 'MixUp Chinese',
  // TODO: replace with your real domain once registered (no trailing slash).
  url: 'https://www.mixupchinese.com',
  tagline: 'Chinese learning games & confusable words explained in English.',
  description:
    'Play six free HSK 1–5 Chinese learning games (Hanzi Match, Tone Challenge, Idiom Fill, Idiom Chain, Hanzi Guess, HSK Sprint) with clickable character definitions, plus clear English guides to confusable Chinese words.',
  // TODO: your real name or pen name; shown as article author.
  author: 'MixUp Chinese Editor',
  // TODO: a real inbox you check.
  email: 'hello@mixupchinese.com',
  // Fill after AdSense approval, e.g. 'ca-pub-1234567890123456'. Empty = no ad code is loaded.
  adsenseClient: '',
  // Optional: Google Search Console HTML-tag verification code.
  googleSiteVerification: '',
};

export const CATEGORIES = {
  particles: {
    name: 'Grammar Particles & Adverbs',
    short: 'Particles & adverbs',
    description:
      'Small function words such as 了, 过, 再 and 又 that carry a lot of grammar. Most learner mistakes live here.',
  },
  verbs: {
    name: 'Verbs & Modal Verbs',
    short: 'Verbs & modals',
    description:
      'Near-synonym verbs and modal verbs like 会, 能 and 可以 that translate to the same English word but are used differently.',
  },
  questions: {
    name: 'Question Words & Degree Words',
    short: 'Question & degree words',
    description: 'Pairs like 几 and 多少, or 有点儿 and 一点儿, that look interchangeable but follow different rules.',
  },
  'look-alike': {
    name: 'Look-Alike Characters',
    short: 'Look-alike characters',
    description: 'Characters that differ by a single stroke, such as 己 / 已 / 巳 and 未 / 末.',
  },
  'sound-alike': {
    name: 'Sound-Alike Words & Tones',
    short: 'Sound-alike & tones',
    description: 'Words that differ only in tone, such as 买 mǎi (buy) and 卖 mài (sell).',
  },
} as const;

export type CategoryKey = keyof typeof CATEGORIES;
