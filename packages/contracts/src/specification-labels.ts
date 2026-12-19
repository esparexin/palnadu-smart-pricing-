export interface FormattedSpecRow {
  key: string;
  label: string;
  value: string;
}

const DEPRECATED_CAMERA_SPEC_KEYS = new Set([
  'power-supply',
  'camera-movement',
  'bnc-signal-format',
  'lens-size',
]);

const SPEC_KEY_LABELS: Readonly<Record<string, string>> = {
  'camera-shape': 'Camera Type',
  'camera-connectivity': 'Connection Type',
  'recorder-compatibility': 'DVR / NVR Support',
  'weatherproof-rating': 'Indoor / Outdoor',
  resolution: 'Resolution',
  'wifi-band': 'Wi-Fi Band',
  'cellular-network': 'Cellular / SIM Support',
  'optical-zoom': 'Optical Zoom',
  'night-vision-mode': 'Night Vision Mode',
  'audio-support': 'Audio Support',
  warranty: 'Warranty',
  'recorder-type': 'Recorder Type',
  channels: 'Channels',
  'max-resolution-supported': 'Max Resolution Supported',
  'sata-hdd-bays': 'SATA HDD Bays',
  'poe-ports': 'PoE Ports',
  'video-compression': 'Video Compression',
  'display-output': 'HDMI / VGA Output',
  'cctv-accessory-type': 'Accessory Type',
  'output-voltage': 'Output Voltage',
  'current-rating': 'Current Rating',
  'output-channels': 'Output Channels',
  'cable-length': 'Cable Length',
  'material-enclosure': 'Material / Enclosure',
  'network-device-type': 'Device Type',
  'port-speed': 'Port Speed',
  'port-count': 'Port Count',
  'switch-management': 'Switch Management',
  'poe-budget-watts': 'PoE Budget',
  'wifi-standard': 'Wi-Fi Standard',
  'rack-mountable': 'Rack Mountable',
  'system-type': 'System Type',
  processor: 'Processor',
  'ram-capacity': 'RAM Capacity',
  'storage-type': 'Storage Type',
  'storage-capacity': 'Storage Capacity',
  'screen-size': 'Screen Size',
  'psu-wattage': 'PSU Wattage',
  'graphics-gpu': 'Graphics / GPU',
  'operating-system': 'Operating System',
  'laptop-part-type': 'Laptop Part Type',
  'mobile-item-kind': 'Mobile Item Kind',
  'mobile-part-type': 'Mobile Part Type',
  'mobile-network': 'Network Support',
  'printer-item-kind': 'Printer Item Kind',
  'print-technology': 'Print Technology',
  'printer-part-type': 'Printer Part Type',
  'printer-functions': 'Printer Functions',
  'printer-connectivity': 'Printer Connectivity',
  'product-subtype': 'Product Type',
  'key-specification': 'Key Specification',
  'dimensions-size': 'Dimensions / Size',
};

const SPEC_VALUE_LABELS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'camera-shape': {
    dome: 'Dome',
    bullet: 'Bullet',
    ptz: 'PTZ',
    turret: 'Turret / Eyeball',
    cube: 'Cube',
    box: 'Box',
    'fish-eye': 'Fish-Eye',
    pinhole: 'Pinhole',
  },
  'camera-connectivity': {
    bnc: 'Wired (BNC)',
    'ethernet-ip': 'Wired Network (IP / LAN)',
    'wi-fi': 'Wireless (Wi-Fi)',
    'wi-fi-lan': 'Wireless with LAN (Wi-Fi + Ethernet)',
    'sim-4g-5g': '4G / 5G SIM',
    'wi-fi-sim': 'Wi-Fi + 4G/5G SIM',
  },
  'recorder-compatibility': {
    'dvr-xvr': 'DVR / XVR',
    'nvr-ip': 'NVR (IP / ONVIF)',
    'dvr-nvr-hybrid': 'DVR / NVR (Hybrid)',
    'standalone-app': 'App-Based Only',
  },
  'weatherproof-rating': {
    indoor: 'Indoor',
    outdoor: 'Outdoor',
    'indoor-outdoor': 'Outdoor',
    ip65: 'Outdoor',
    ip66: 'Outdoor',
    ip67: 'Outdoor',
    ip68: 'Outdoor',
  },
  resolution: {
    '2mp': '2MP (1080p)',
    '2-4mp': '2.4MP',
    '3mp': '3MP',
    '3-2mp': '3.2MP',
    '4mp': '4MP',
    '5mp': '5MP',
    '6mp': '6MP',
    '8mp-4k': '8MP (4K)',
    '12mp': '12MP',
  },
  'max-resolution-supported': {
    '1080p': '1080p (2MP)',
    '2-4mp': '2.4MP',
    '4mp': '4MP',
    '5mp': '5MP',
    '8mp-4k': '8MP (4K)',
    '12mp': '12MP',
  },
  'night-vision-mode': {
    'ir-bw': 'IR Black & White',
    'full-color': 'Full-Time Color',
    'dual-light': 'Smart Dual Light',
  },
  'audio-support': {
    none: 'None',
    'built-in-mic': 'Built-in Mic',
    'two-way-audio': 'Two-Way Audio',
  },
  'wifi-band': {
    '2-4-ghz': '2.4 GHz',
    'dual-band': 'Dual-Band (2.4 / 5 GHz)',
    'tri-band': 'Tri-Band',
  },
  'cellular-network': {
    '4g-lte': '4G LTE',
    '5g': '5G',
    'dual-sim-4g': 'Dual SIM 4G',
  },
  'recorder-type': { dvr: 'DVR', nvr: 'NVR', xvr: 'XVR (Hybrid)' },
  channels: {
    '4-ch': '4 Channel',
    '8-ch': '8 Channel',
    '16-ch': '16 Channel',
    '32-ch': '32 Channel',
    '64-ch': '64 Channel',
  },
  'video-compression': { 'h265-plus': 'H.265+', h265: 'H.265', h264: 'H.264' },
  'network-device-type': {
    router: 'Wi-Fi Router',
    switch: 'Network Switch',
    'access-point': 'Access Point',
    'ont-modem': 'ONT / Fiber Modem',
    'media-converter': 'Media Converter',
    'patch-panel': 'Patch Panel',
  },
  'port-speed': {
    '100m': 'Fast Ethernet (10/100M)',
    '1g': 'Gigabit (1G)',
    '2-5g': '2.5G Multi-Gig',
    '10g': '10G SFP+',
  },
  'switch-management': {
    unmanaged: 'Unmanaged',
    'smart-managed': 'Smart Managed',
    'l2-l3-managed': 'L2/L3 Managed',
  },
  'cctv-accessory-type': {
    smps: 'SMPS Power Supply',
    'dc-adapter': 'DC Power Adapter',
    'bnc-connector': 'BNC Connector',
    'dc-pin': 'DC Pin',
    'coaxial-cable': 'Coaxial Cable (3+1 / RG6)',
    'cat6-cable': 'Network / Cat6 / LAN Cable',
    'hdmi-cable': 'HDMI / Display Cable',
    'pvc-box': 'PVC Box',
    rack: 'DVR / Network Rack',
    'wall-mount': 'Wall Mount / Bracket',
    balun: 'Video Balun',
  },
};

const SPEC_UNIT_SUFFIX: Readonly<Record<string, string>> = {
  'output-voltage': 'V',
  'current-rating': 'A',
  'cable-length': 'm',
  'poe-budget-watts': 'W',
  wattage: 'W',
  'psu-wattage': 'W',
  'screen-size': 'in',
  'battery-capacity-mah': 'mAh',
};

function titleCaseSlug(raw: string): string {
  return raw
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function formatSingleSpecValue(key: string, val: unknown): string {
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  const str = String(val).trim();
  if (!str) return '';
  const mapped = SPEC_VALUE_LABELS[key]?.[str];
  if (mapped) return mapped;
  const suffix = SPEC_UNIT_SUFFIX[key];
  if (suffix && typeof val === 'number') return `${str} ${suffix}`;
  if (/^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(str)) return titleCaseSlug(str);
  return str;
}

/** Formats stored specification key/value pairs into clean customer-facing labels. */
export function formatProductSpecifications(
  specifications: Record<string, unknown> | undefined | null,
): FormattedSpecRow[] {
  if (!specifications) return [];
  const isCamera = Boolean(specifications['camera-shape']);
  const rows: FormattedSpecRow[] = [];

  for (const [key, raw] of Object.entries(specifications)) {
    if (isCamera && DEPRECATED_CAMERA_SPEC_KEYS.has(key)) continue;
    if (raw === undefined || raw === null) continue;
    const formattedValue = Array.isArray(raw)
      ? raw
          .map((item) => formatSingleSpecValue(key, item))
          .filter(Boolean)
          .join(', ')
      : formatSingleSpecValue(key, raw);
    if (!formattedValue) continue;
    rows.push({
      key,
      label: SPEC_KEY_LABELS[key] ?? titleCaseSlug(key),
      value: formattedValue,
    });
  }
  return rows;
}
