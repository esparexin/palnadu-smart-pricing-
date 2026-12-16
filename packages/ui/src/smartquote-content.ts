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

export interface UseCaseItem {
  industry: string;
  scenario: string;
  outcome: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const HERO_METRICS = [
  { label: 'Private Pricing Protection', value: '100% Hidden on Public Views' },
  { label: 'Multi-Tenant Storefronts', value: 'Dedicated /s/your-shop URL' },
  { label: 'Quotation Output', value: 'Server-Calculated PDF & Revisions' },
] as const;

export const WORKFLOW_STEPS: readonly WorkflowStep[] = [
  {
    step: '01',
    title: 'Register & Configure Your Shop',
    description:
      'Create your shop owner account, claim your unique storefront URL (/s/your-shop), upload your logo, and add business & GST details.',
  },
  {
    step: '02',
    title: 'Add Products & Private Pricing',
    description:
      'Manage categories, brands, product variants, and specifications manually or via CSV while keeping dealer rates and discounts private.',
  },
  {
    step: '03',
    title: 'Share Your Branded Storefront',
    description:
      'Customers browse your live catalogue on mobile or desktop, add listed or custom unlisted items to a quote basket, and submit enquiries.',
  },
  {
    step: '04',
    title: 'Review, Issue & Track Quotations',
    description:
      'Auto-issue priced items or finalize pending rates in your dashboard, preserve immutable quote snapshots, and share branded PDFs.',
  },
];

export const BEFORE_AFTER_ROWS: readonly BeforeAfterRow[] = [
  {
    area: 'Product Sharing',
    before: 'Scattered WhatsApp PDFs, outdated spreadsheets, and missing product specs.',
    after: 'Live, searchable, mobile-first storefront synced directly from your database.',
  },
  {
    area: 'Price Confidentiality',
    before: 'Sending static price lists leaks dealer margins and internal discounts publicly.',
    after:
      'Public storefronts hide internal MRP/offer margins; pricing stays server-authoritative.',
  },
  {
    area: 'Enquiry Capture',
    before: 'Ambiguous chat messages with wrong model numbers and back-and-forth calls.',
    after:
      'Structured multi-item quote baskets with exact product/variant IDs and unlisted requests.',
  },
  {
    area: 'Quotation Preparation',
    before: 'Manual copy-paste into Word/Excel templates with frequent arithmetic mistakes.',
    after: 'Server-calculated line totals, immutable quote snapshots, and instant PDF downloads.',
  },
  {
    area: 'Multi-Branch / Multi-Shop Control',
    before: 'Separate disconnected spreadsheets or mixed customer records across outlets.',
    after:
      'Strict tenant-isolated shops with per-shop branding, terms, products, and quotation ledgers.',
  },
];

export const CORE_FEATURES: readonly FeatureItem[] = [
  {
    title: 'Dedicated Shop Storefronts',
    description:
      'Every registered business gets an isolated, SEO-ready storefront displaying its own logo, trading name, address, and contact details.',
  },
  {
    title: 'Mixed Catalogue & Unlisted Requests',
    description:
      'Customers can request quotes for published products alongside custom unlisted items without leaving your storefront.',
  },
  {
    title: 'Immutable Quotation Snapshots & Revisions',
    description:
      'Issued quotations freeze pricing, terms, and company snapshots so later catalogue edits never alter past customer quotes.',
  },
  {
    title: 'Centralized Master Data & Variants',
    description:
      'Reuse standard units, models, conditional category specs, and product duplication to onboard large catalogues quickly.',
  },
  {
    title: 'CSV Bulk Import & Export',
    description:
      'Upload or update hundreds of products from CSV files with row-level validation and error reports.',
  },
  {
    title: 'Role-Based Access & Tenant Isolation',
    description:
      'Keep platform administrators, shop owners, and customer sessions cleanly separated with strict server-side shop context checks.',
  },
];

export const REAL_WORLD_USE_CASES: readonly UseCaseItem[] = [
  {
    industry: 'CCTV & Security Integrators',
    scenario:
      'Contractors compare NVR channels, dome/bullet cameras, cables, and installation kits.',
    outcome: 'Customers assemble complete site BOM baskets while integrator margins stay private.',
  },
  {
    industry: 'Laptop, IT & Networking Dealers',
    scenario:
      'Corporate buyers request multi-configuration RAM/SSD variants and bulk workstation quotes.',
    outcome: 'Teams issue clean, itemized PDF quotations with revision history in minutes.',
  },
  {
    industry: 'Mobile & Electronics Wholesalers',
    scenario:
      'Retailers browse daily availability across brands, models, and accessory compatibility.',
    outcome: 'Shops update specs once and auto-issue standard quotes without manual retyping.',
  },
  {
    industry: 'Solar, Electrical & Industrial Supply',
    scenario: 'Project engineers submit mixed catalogue + bespoke switchgear requirements.',
    outcome: 'Standard items auto-quote while custom items stay cleanly marked Price Awaited.',
  },
];

export const GETTING_STARTED_STEPS: readonly WorkflowStep[] = [
  {
    step: '1',
    title: 'Create your Shop Owner account',
    description:
      'Register with your business email, verify your account, and set your 6-digit security PIN.',
  },
  {
    step: '2',
    title: 'Configure your storefront profile',
    description: 'Set your shop slug, logo, legal/trading name, address, GSTIN, and quote terms.',
  },
  {
    step: '3',
    title: 'Publish your catalogue',
    description: 'Add categories, brands, products, variants, images, and confidential pricing.',
  },
  {
    step: '4',
    title: 'Share & quote',
    description: 'Share your /s/your-shop link with customers and manage all quotations centrally.',
  },
];

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: 'Does SmartQuote show my private prices on the public storefront?',
    answer:
      'No. Public catalogue endpoints and storefront pages structurally exclude private MRP, offer prices, and discount structures. Pricing is calculated server-side only on authorized quotations.',
  },
  {
    question: 'Can multiple businesses or shops run independently on SmartQuote?',
    answer:
      'Yes. Each registered shop has its own URL slug, branding, products, customer enquiries, and quotation ledger enforced by strict server-side tenant isolation.',
  },
  {
    question: 'What happens if a customer requests an item that is not yet in my catalogue?',
    answer:
      'Customers can add unlisted items directly inside the quote basket. Standard priced items can be auto-issued while unlisted items remain Price Awaited under the same reference until you resolve them.',
  },
  {
    question: 'Will changing product prices later overwrite previously issued quotations?',
    answer:
      'No. Issued quotations store immutable product, pricing, and company profile snapshots so historical PDFs and revisions remain accurate.',
  },
  {
    question: 'Do customers need an account to request a quotation?',
    answer:
      'No. Customers can browse your storefront, build a quote basket, submit an enquiry, and view or download their PDF quotations via secure session cookies.',
  },
];
