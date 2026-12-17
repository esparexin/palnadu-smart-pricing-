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
  { label: 'Private Pricing', value: 'Hidden on public pages' },
  { label: 'Shop Link', value: 'Your own /s/your-shop page' },
  { label: 'Quotes', value: 'Instant PDF & revisions' },
] as const;

export const WORKFLOW_STEPS: readonly WorkflowStep[] = [
  {
    step: '1',
    title: 'Create your shop',
    description: 'Register your business, choose your shop link, and add your logo and address.',
  },
  {
    step: '2',
    title: 'Add products & prices',
    description: 'Add products manually or upload a CSV. Keep your dealer rates private.',
  },
  {
    step: '3',
    title: 'Share your link',
    description: 'Buyers browse products, pick options, and send quote requests from any device.',
  },
  {
    step: '4',
    title: 'Send PDF quotes',
    description: 'Confirm prices in your dashboard and share clean quotation PDFs.',
  },
];

export const BEFORE_AFTER_ROWS: readonly BeforeAfterRow[] = [
  {
    area: 'Product sharing',
    before: 'Outdated PDFs and scattered WhatsApp photos.',
    after: 'One live, searchable online catalogue.',
  },
  {
    area: 'Price privacy',
    before: 'Fixed price lists expose dealer margins.',
    after: 'Public pages hide prices; quotes are shared privately.',
  },
  {
    area: 'Quote requests',
    before: 'Unclear chat messages and missing model numbers.',
    after: 'Clear baskets with exact models, quantities, and unlisted items.',
  },
  {
    area: 'Preparing quotes',
    before: 'Manual typing and calculation errors in spreadsheets.',
    after: 'Automatic totals, saved revisions, and ready-to-share PDFs.',
  },
];

export const CORE_FEATURES: readonly FeatureItem[] = [
  {
    title: 'Branded shop pages',
    description: 'Every business gets its own storefront with its logo, address, and contact info.',
  },
  {
    title: 'Listed & unlisted items',
    description: 'Buyers can request quotes for listed products and custom items in one basket.',
  },
  {
    title: 'Locked quote snapshots',
    description: 'Sent quotes keep their original prices even if you update catalogue rates later.',
  },
  {
    title: 'Fast CSV import',
    description: 'Upload or export hundreds of products with clear row-by-row validation.',
  },
];

export const GETTING_STARTED_STEPS: readonly WorkflowStep[] = WORKFLOW_STEPS;

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: 'Are my prices visible on the public catalogue?',
    answer:
      'No. Public pages never show your MRP, offer prices, or discounts. Prices are only included in official quotations you issue.',
  },
  {
    question: 'Can multiple shops use SmartQuote separately?',
    answer:
      'Yes. Each shop has its own URL, branding, products, and quotation history kept separate from every other shop.',
  },
  {
    question: 'What if a buyer asks for a product not in my catalogue?',
    answer:
      'Buyers can add unlisted items directly in their quote basket. Priced items can be quoted right away while unlisted items stay marked Price Awaited until you add a rate.',
  },
  {
    question: 'Will changing a product price affect older quotes?',
    answer:
      'No. Each issued quotation saves an immutable snapshot of its items, prices, and business details.',
  },
  {
    question: 'Do buyers need an account to request a quote?',
    answer:
      'No. Buyers can browse products, send requests, and view or download their quote PDFs without creating an account.',
  },
  {
    question: 'How do buyers download or share an issued quotation?',
    answer:
      'Buyers can open My Quotations in the same browser to view, print, download the PDF, or share the PDF directly from supported mobile browsers.',
  },
  {
    question: 'How are shop data and customer details kept secure and private?',
    answer:
      'Each shop is isolated on the server, admin accounts use hashed credentials with role checks, and buyer sessions use signed HttpOnly cookies scoped to each shop.',
  },
  {
    question: 'Does SmartQuote work on mobile phones and support accessibility?',
    answer:
      'Yes. Layouts are mobile-first with 44px touch targets, semantic HTML landmarks, keyboard navigation, visible focus rings, and reduced-motion support.',
  },
];
