export interface SmartQuoteNavLink {
  label: string;
  href: string;
}

export const PRIMARY_NAV_LINKS: readonly SmartQuoteNavLink[] = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about' },
  { label: 'Contact Us', href: '/contact' },
  { label: 'Support', href: '/support' },
  { label: 'Storefronts', href: '/storefronts' },
];

export interface BeforeAfterRow {
  area: string;
  before: string;
  after: string;
}

export interface WorkflowStep {
  step: string;
  title: string;
  description: string;
}

export interface FeatureItem {
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const HERO_METRICS = [
  { label: 'Private Prices', value: 'Hidden on public pages' },
  { label: 'Shop Link', value: 'Your own /s/your-shop page' },
  { label: 'PDF Quotes', value: 'Fast quotes and updates' },
] as const;

export const WORKFLOW_STEPS: readonly WorkflowStep[] = [
  {
    step: '1',
    title: 'Create your shop',
    description: 'Add your business name, shop link, logo, and address.',
  },
  {
    step: '2',
    title: 'Add products & prices',
    description: 'Add items manually or upload a CSV file. Your prices stay private.',
  },
  {
    step: '3',
    title: 'Share your link',
    description: 'Buyers view products, pick options, and send quote requests from any device.',
  },
  {
    step: '4',
    title: 'Send PDF quotes',
    description: 'Set final prices in your dashboard and send clean PDF quotes.',
  },
];

export const BEFORE_AFTER_ROWS: readonly BeforeAfterRow[] = [
  {
    area: 'Sharing products',
    before: 'Old PDFs and mixed-up WhatsApp photos.',
    after: 'One live product catalogue customers can search anytime.',
  },
  {
    area: 'Price privacy',
    before: 'Public price lists show your dealer rates to everyone.',
    after: 'Public pages hide prices; quotes are shared privately.',
  },
  {
    area: 'Quote requests',
    before: 'Unclear chat messages with missing model names.',
    after: 'Clear requests with exact models, quantities, and custom items.',
  },
  {
    area: 'Preparing quotes',
    before: 'Typing bills by hand with total mistakes.',
    after: 'Totals calculated for you with saved updates and PDFs.',
  },
];

export const CORE_FEATURES: readonly FeatureItem[] = [
  {
    title: 'Your own shop page',
    description: 'Every shop gets its own page with its logo, address, and contact details.',
  },
  {
    title: 'Listed & custom items',
    description: 'Buyers can request catalogue products and custom items in one basket.',
  },
  {
    title: 'Saved quote prices',
    description: 'Sent quotes keep their original prices even when you change rates later.',
  },
  {
    title: 'Easy CSV upload',
    description: 'Upload or export hundreds of products with clear row checks.',
  },
];

export const GETTING_STARTED_STEPS: readonly WorkflowStep[] = WORKFLOW_STEPS;

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: 'Are my prices visible on the public catalogue?',
    answer:
      'No. Public pages never show your MRP, offer prices, or discounts. Prices are included only in official quotes you send.',
  },
  {
    question: 'Can multiple shops use SmartQuote separately?',
    answer:
      'Yes. Each shop has its own URL, branding, products, and quote history kept separate from every other shop.',
  },
  {
    question: 'What if a buyer asks for a product not in my catalogue?',
    answer:
      'Buyers can add custom items directly in their quote basket. Catalogue items can be quoted right away while custom items stay marked Price Awaited until you add a rate.',
  },
  {
    question: 'Will changing a product price affect older quotes?',
    answer: 'No. Each sent quote saves a locked copy of its items, prices, and business details.',
  },
  {
    question: 'Do buyers need an account to request a quote?',
    answer:
      'No. Buyers can browse products, send requests, and view or download their quote PDFs without creating an account.',
  },
  {
    question: 'How do buyers download or share an issued quotation?',
    answer:
      'Buyers can open My Quotations in the same browser to view, print, download the PDF, or share it directly from supported phones.',
  },
  {
    question: 'How are shop data and customer details kept secure and private?',
    answer:
      'Each shop is kept separate on the server, admin accounts use hashed sign-in with role checks, and buyer sessions use signed HttpOnly cookies scoped to each shop.',
  },
  {
    question: 'Does SmartQuote work on mobile phones and support accessibility?',
    answer:
      'Yes. Layouts are mobile-first with 44px touch targets, semantic HTML landmarks, keyboard navigation, visible focus rings, and reduced-motion support.',
  },
];
