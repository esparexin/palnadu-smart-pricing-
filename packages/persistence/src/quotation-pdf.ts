import {
  formatCustomerAddress,
  formatPaiseDecimal,
  SMARTQUOTE_BRAND,
  type AdminQuotationDetail,
  type CompanyProfile,
} from '@palnadu/contracts';

function formatMoney(paise: number): string {
  return `INR ${formatPaiseDecimal(paise)}`;
}

function escapePdfText(input: string): string {
  return input
    .replaceAll('\\', '\\\\')
    .replaceAll('(', '\\(')
    .replaceAll(')', '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function buildCompanyLines(company: CompanyProfile | null): string[] {
  const contactParts = [company?.contactEmail, company?.contactPhone].filter(Boolean).join(' ');
  const lines = [`${company?.companyName || SMARTQUOTE_BRAND.fullTitle} - OFFICIAL QUOTATION`];
  if (company?.tradingName) lines.push(company.tradingName);
  if (company?.registeredAddress) {
    lines.push(company.registeredAddress.replace(/\s+/g, ' ').slice(0, 120));
  }
  if (company?.gstin) lines.push(`GSTIN: ${company.gstin}`);
  if (contactParts) lines.push(`Contact: ${contactParts}`);
  if (company?.websiteUrl) lines.push(`Web: ${company.websiteUrl}`);
  return lines;
}

function buildQuotationPdfLines(q: AdminQuotationDetail): string[] {
  const company = (q.companySnapshot ?? null) as CompanyProfile | null;
  const divider = '------------------------------------------------------------------------';
  const revLabel = q.revisionNumber > 0 ? `   Rev: #${q.revisionNumber}` : '';
  const hasAwaited = q.items.some((i) => i.pricingStatus === 'price_awaited');
  const addressLines = formatCustomerAddress(q.customerAddress)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const lines: string[] = [
    ...buildCompanyLines(company),
    divider,
    `Reference: ${q.referenceNumber}   Status: ${q.status.toUpperCase()}${revLabel}`,
    `Date: ${new Date(q.updatedAt || q.createdAt).toISOString().slice(0, 10)}`,
    ...(hasAwaited && q.expectedResponseText
      ? [`Expected Response for Pending Items: ${q.expectedResponseText}`]
      : []),
    `Customer: ${q.customerName}`,
    ...(q.customerEmail ? [`Email: ${q.customerEmail}`] : []),
    ...(q.customerPhone ? [`Phone: ${q.customerPhone}`] : []),
    ...(addressLines.length > 0
      ? [`Quotation / Site Address: ${addressLines[0]}`, ...addressLines.slice(1)]
      : []),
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
      `${idx + 1}. ${item.productName}${variant}${unlistedTag} | Qty: ${item.quantity} ${item.unit} | ${priceCol}`,
    );
  });

  lines.push(divider, `Subtotal: ${formatMoney(q.subtotalPaise)}`);
  if (q.discountTotalPaise > 0) lines.push(`Savings: -${formatMoney(q.discountTotalPaise)}`);
  lines.push(`Grand Total: ${formatMoney(q.grandTotalPaise)}`);
  if (company?.quotationTerms) {
    lines.push(divider, `Terms: ${company.quotationTerms.replace(/\s+/g, ' ').slice(0, 160)}`);
  }
  if (company?.bankDetails) {
    lines.push(`Bank: ${company.bankDetails.replace(/\s+/g, ' ').slice(0, 160)}`);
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
