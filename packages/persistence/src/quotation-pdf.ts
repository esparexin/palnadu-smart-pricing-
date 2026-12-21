import {
  formatCustomerAddress,
  formatPaiseDecimal,
  SMARTQUOTE_BRAND,
  type AdminQuotationDetail,
  type CompanyProfile,
} from '@palnadu/contracts';

// Adobe Helvetica Type1 AFM glyph widths (1/1000 em) for printable ASCII 0x20..0x7E.
// prettier-ignore
const HELVETICA_ASCII_WIDTHS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
] as const;

const PDF_PRINTABLE_WIDTH_PT = 505;
const PDF_FONT_SIZE_PT = 10;

function formatMoney(paise: number): string {
  return `INR ${formatPaiseDecimal(paise)}`;
}

/** Measures rendered width in PDF points for /F1 10 Tf Type1 Helvetica. */
export function measureHelveticaWidthPt(text: string, fontSizePt = PDF_FONT_SIZE_PT): number {
  let units = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    units += code >= 32 && code <= 126 ? (HELVETICA_ASCII_WIDTHS[code - 32] ?? 556) : 556;
  }
  return (units * fontSizePt) / 1000;
}

function sanitizePdfChars(input: string): string {
  return input
    .replaceAll('\u20B9', 'Rs. ')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replaceAll('\u00A0', ' ')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ');
}

const hasUnsupportedUnicode = (input: string) =>
  [...input].some((c) => {
    const code = c.charCodeAt(0);
    return code > 0x024f && !(code >= 0x2000 && code <= 0x20cf);
  });

function normalizePdfText(input: string, indicateUnsupportedScript = false): string {
  const hasUnsupported = hasUnsupportedUnicode(input);
  const replaced = sanitizePdfChars(input)
    .replace(/\s+/g, ' ')
    .replace(/\s+([,;:.])/g, '$1')
    .replace(/,\s*,+/g, ',')
    .replace(/^[,;:\s]+/, '')
    .trim();
  if (indicateUnsupportedScript && hasUnsupported) {
    return replaced
      ? `${replaced} [Telugu/non-Latin omitted - use Web/Print]`
      : '[Telugu/non-Latin omitted - use Web/Print]';
  }
  return replaced;
}

function escapePdfText(input: string): string {
  return sanitizePdfChars(input)
    .replaceAll('\\', '\\\\')
    .replaceAll('(', '\\(')
    .replaceAll(')', '\\)');
}

function findWidthSplitIndex(text: string, maxWidthPt: number): number {
  let units = 0;
  let lastSpace = -1;
  const maxUnits = (maxWidthPt * 1000) / PDF_FONT_SIZE_PT;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    const charUnits = code >= 32 && code <= 126 ? (HELVETICA_ASCII_WIDTHS[code - 32] ?? 556) : 556;
    if (units + charUnits > maxUnits) {
      if (lastSpace > 0) return lastSpace;
      return Math.max(1, i);
    }
    units += charUnits;
    if (text[i] === ' ') lastSpace = i;
  }
  return text.length;
}

function wrapPdfLine(
  text: string,
  maxWidthPt = PDF_PRINTABLE_WIDTH_PT,
  indicateUnsupportedScript = false,
): string[] {
  const clean = normalizePdfText(text, indicateUnsupportedScript);
  if (!clean) return [];
  const lines: string[] = [];
  let remaining = clean;
  while (remaining.length > 0) {
    if (measureHelveticaWidthPt(remaining) <= maxWidthPt) {
      lines.push(remaining);
      break;
    }
    const split = findWidthSplitIndex(remaining, maxWidthPt);
    lines.push(remaining.slice(0, split).trimEnd());
    remaining = remaining.slice(split).trimStart();
  }
  return lines;
}

function buildCompanyLines(company: CompanyProfile | null): string[] {
  const contactParts = [company?.contactEmail, company?.contactPhone].filter(Boolean).join(' ');
  const lines = [`${company?.companyName || SMARTQUOTE_BRAND.fullTitle} - OFFICIAL QUOTATION`];
  if (company?.tradingName) lines.push(...wrapPdfLine(company.tradingName));
  if (company?.registeredAddress) {
    lines.push(...wrapPdfLine(company.registeredAddress.slice(0, 240)));
  }
  if (company?.gstin) lines.push(`GSTIN: ${company.gstin}`);
  if (contactParts) lines.push(...wrapPdfLine(`Contact: ${contactParts}`));
  if (company?.websiteUrl) lines.push(...wrapPdfLine(`Web: ${company.websiteUrl}`));
  return lines;
}

function buildQuotationPdfLines(q: AdminQuotationDetail): string[] {
  const company = (q.companySnapshot ?? null) as CompanyProfile | null;
  const divider = '------------------------------------------------------------------------';
  const revLabel = q.revisionNumber > 0 ? `   Rev: #${q.revisionNumber}` : '';
  const hasAwaited = q.items.some((i) => i.pricingStatus === 'price_awaited');
  const rawAddressLines = formatCustomerAddress(q.customerAddress)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const addressLines =
    rawAddressLines.length > 0
      ? [
          ...wrapPdfLine(
            `Quotation / Site Address: ${normalizePdfText(rawAddressLines[0] ?? '', true)}`,
          ),
          ...rawAddressLines
            .slice(1)
            .flatMap((line) => wrapPdfLine(`  ${normalizePdfText(line, true)}`))
            .map((line) => (line.startsWith('  ') ? line : `  ${line}`)),
        ]
      : [];
  const lines: string[] = [
    ...buildCompanyLines(company),
    divider,
    `Reference: ${q.referenceNumber}   Status: ${q.status.toUpperCase()}${revLabel}`,
    `Date: ${new Date(q.updatedAt || q.createdAt).toISOString().slice(0, 10)}`,
    ...(hasAwaited && q.expectedResponseText
      ? wrapPdfLine(`Expected Response for Pending Items: ${q.expectedResponseText}`)
      : []),
    ...wrapPdfLine(`Customer: ${normalizePdfText(q.customerName, true)}`, PDF_PRINTABLE_WIDTH_PT),
    ...(q.customerEmail ? [`Email: ${q.customerEmail}`] : []),
    ...(q.customerPhone ? [`Phone: ${q.customerPhone}`] : []),
    ...addressLines,
    divider,
    'Items:',
  ];

  q.items.forEach((item, idx) => {
    const variant = item.variantModel ? ` (${item.variantModel})` : '';
    const unlistedTag = item.itemType === 'unlisted' ? ' [Unlisted]' : '';
    const priceCol =
      item.pricingStatus === 'price_awaited'
        ? 'Price Awaited'
        : item.pricingStatus === 'not_available'
          ? 'Not Available (Excluded)'
          : `Unit: ${formatMoney(item.finalUnitPricePaise)} | Total: ${formatMoney(item.lineTotalPaise)}`;
    lines.push(
      ...wrapPdfLine(
        `${idx + 1}. ${normalizePdfText(item.productName, true)}${variant}${unlistedTag} | Qty: ${item.quantity} ${item.unit} | ${priceCol}`,
      ),
    );
  });

  lines.push(divider, `Subtotal: ${formatMoney(q.subtotalPaise)}`);
  if (q.discountTotalPaise > 0) lines.push(`Savings: -${formatMoney(q.discountTotalPaise)}`);
  lines.push(`Grand Total: ${formatMoney(q.grandTotalPaise)}`);
  if (company?.quotationTerms) {
    lines.push(divider, ...wrapPdfLine(`Terms: ${company.quotationTerms.slice(0, 320)}`));
  }
  if (company?.bankDetails) {
    lines.push(...wrapPdfLine(`Bank: ${company.bankDetails.slice(0, 240)}`));
  }
  return lines;
}

function chunkLines(lines: string[], perPage: number): string[][] {
  const pages: string[][] = [];
  for (let i = 0; i < lines.length; i += perPage) {
    pages.push(lines.slice(i, i + perPage));
  }
  return pages.length > 0 ? pages : [[]];
}

export function renderQuotationPdf(quotation: AdminQuotationDetail): Buffer {
  const pageChunks = chunkLines(buildQuotationPdfLines(quotation), 48);
  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    `2 0 obj\n<< /Type /Pages /Kids [${pageChunks.map((_, idx) => `${4 + idx * 2} 0 R`).join(' ')}] /Count ${pageChunks.length} >>\nendobj\n`,
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  pageChunks.forEach((lines, idx) => {
    const pageObjId = 4 + idx * 2;
    const contentObjId = pageObjId + 1;
    const contentOps = [
      'BT',
      '/F1 10 Tf',
      '40 790 Td',
      '14 TL',
      ...lines.map((line, i) =>
        i === 0 ? `(${escapePdfText(line)}) Tj` : `T* (${escapePdfText(line)}) Tj`,
      ),
      'ET',
    ].join('\n');
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${contentObjId} 0 R /Resources << /Font << /F1 3 0 R >> >> >>\nendobj\n`,
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${Buffer.byteLength(contentOps, 'utf8')} >>\nstream\n${contentOps}\nendstream\nendobj\n`,
    );
  });

  let body = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(body, 'utf8'));
    body += obj;
  }

  const xrefStart = Buffer.byteLength(body, 'utf8');
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(body + xref + trailer, 'utf8');
}
