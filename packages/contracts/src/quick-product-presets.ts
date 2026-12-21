import { z } from 'zod';

export const ProductGroupIdSchema = z.enum([
  'cctv-cameras',
  'cctv-accessories',
  'it-mobile',
  'network-other',
]);
export type ProductGroupId = z.infer<typeof ProductGroupIdSchema>;

export const ProductGroupSchema = z
  .object({
    id: ProductGroupIdSchema,
    label: z.string().min(1),
  })
  .strict();
export type ProductGroupDefinition = z.infer<typeof ProductGroupSchema>;

export const QuickProductPresetSchema = z
  .object({
    id: z.string().min(1),
    group: ProductGroupIdSchema,
    label: z.string().min(1),
    categorySlugs: z.array(z.string().min(1)).min(1),
    specDefaults: z.record(z.string(), z.unknown()),
  })
  .strict();
export type QuickProductPreset = z.infer<typeof QuickProductPresetSchema>;

export const PRODUCT_GROUPS: readonly ProductGroupDefinition[] = [
  { id: 'cctv-cameras', label: 'CCTV Cameras & Recorders' },
  { id: 'cctv-accessories', label: 'CCTV Accessories & Power' },
  { id: 'it-mobile', label: 'Computers, Mobiles & Printers' },
  { id: 'network-other', label: 'Networking, Storage & Other' },
];

const preset = (
  id: string,
  group: ProductGroupId,
  label: string,
  categorySlugs: string[],
  specDefaults: Record<string, unknown> = {},
): QuickProductPreset => ({ id, group, label, categorySlugs, specDefaults });

export const QUICK_PRODUCT_PRESETS: readonly QuickProductPreset[] = [
  preset('dome-camera', 'cctv-cameras', 'Dome Camera', ['dome-cameras', 'cctv-cameras'], {
    'camera-shape': 'dome',
    'camera-connectivity': ['bnc'],
    'recorder-compatibility': 'dvr-xvr',
    'weatherproof-rating': 'indoor',
  }),
  preset('bullet-camera', 'cctv-cameras', 'Bullet Camera', ['bullet-cameras', 'cctv-cameras'], {
    'camera-shape': 'bullet',
    'camera-connectivity': ['bnc'],
    'recorder-compatibility': 'dvr-xvr',
    'weatherproof-rating': 'outdoor',
  }),
  preset('ptz-camera', 'cctv-cameras', 'PTZ Camera', ['ptz-wifi-4g-cameras', 'cctv-cameras'], {
    'camera-movement': 'pan-tilt-zoom-ptz',
  }),
  preset(
    'wifi-pt-camera',
    'cctv-cameras',
    'Wi-Fi / 4G Camera',
    ['ptz-wifi-4g-cameras', 'cctv-cameras'],
    { 'camera-connectivity': ['wi-fi'], 'recorder-compatibility': 'standalone-app' },
  ),
  preset('dvr', 'cctv-cameras', 'DVR / XVR', ['dvr-recorders', 'dvr-nvr-xvr'], {
    'recorder-type': 'dvr',
  }),
  preset('nvr', 'cctv-cameras', 'NVR', ['nvr-recorders', 'dvr-nvr-xvr'], {
    'recorder-type': 'nvr',
  }),
  preset('cctv-poe-switch', 'cctv-accessories', 'PoE Switch', ['networking-equipment'], {
    'network-device-type': 'switch',
    'port-speed': '100m',
  }),
  preset(
    'smps',
    'cctv-accessories',
    'SMPS Power',
    ['smps-power-supplies', 'cctv-accessories-power-connectors'],
    { 'cctv-accessory-type': 'smps', 'output-voltage': 12 },
  ),
  preset(
    'dc-adapter',
    'cctv-accessories',
    'DC Adapter',
    ['smps-power-supplies', 'cctv-accessories-power-connectors'],
    { 'cctv-accessory-type': 'dc-adapter', 'output-voltage': 12 },
  ),
  preset(
    'bnc-connector',
    'cctv-accessories',
    'BNC Connector',
    ['bnc-dc-connectors', 'cctv-accessories-power-connectors'],
    { 'cctv-accessory-type': 'bnc-connector' },
  ),
  preset(
    'dc-pin',
    'cctv-accessories',
    'DC Pin',
    ['bnc-dc-connectors', 'cctv-accessories-power-connectors'],
    { 'cctv-accessory-type': 'dc-pin' },
  ),
  preset(
    'coaxial-cable',
    'cctv-accessories',
    '3+1 CCTV Cable',
    ['cctv-network-cables', 'cctv-accessories-power-connectors'],
    { 'cctv-accessory-type': 'coaxial-cable' },
  ),
  preset(
    'cctv-cable',
    'cctv-accessories',
    'Network / Cat6 Cable',
    ['cctv-network-cables', 'cctv-accessories-power-connectors'],
    { 'cctv-accessory-type': 'cat6-cable' },
  ),
  preset(
    'hdmi-cable',
    'cctv-accessories',
    'HDMI Cable',
    ['cctv-network-cables', 'cctv-accessories-power-connectors'],
    { 'cctv-accessory-type': 'hdmi-cable' },
  ),
  preset('pvc-box', 'cctv-accessories', 'PVC Box', ['cctv-accessories-power-connectors'], {
    'cctv-accessory-type': 'pvc-box',
  }),
  preset(
    'cctv-rack',
    'cctv-accessories',
    'DVR / Network Rack',
    ['cctv-accessories-power-connectors'],
    { 'cctv-accessory-type': 'rack' },
  ),
  preset('wall-mount', 'cctv-accessories', 'Wall Mount', ['cctv-accessories-power-connectors'], {
    'cctv-accessory-type': 'wall-mount',
  }),
  preset(
    'video-balun',
    'cctv-accessories',
    'Video Balun',
    ['bnc-dc-connectors', 'cctv-accessories-power-connectors'],
    { 'cctv-accessory-type': 'balun' },
  ),
  preset('cctv-monitor', 'cctv-accessories', 'Monitor', ['other-custom-products'], {
    'product-subtype': 'CCTV Monitor',
  }),
  preset(
    'cctv-storage',
    'cctv-accessories',
    'Surveillance HDD / SD',
    ['surveillance-hdd', 'storage-hdd-ssd-microsd', 'storage-memory', 'other-custom-products'],
    { 'endurance-rating': 'surveillance-24x7' },
  ),
  preset('laptop-desktop', 'it-mobile', 'Laptop / Desktop', ['laptops-desktops'], {
    'system-type': 'laptop',
  }),
  preset('laptop-spare', 'it-mobile', 'Laptop Spare Part', ['laptop-spare-parts']),
  preset('mobile-spare', 'it-mobile', 'Mobile / Spare Part', ['mobiles-mobile-spare-parts']),
  preset('printer', 'it-mobile', 'Printer / Spare Part', ['printers-printer-spare-parts']),
  preset('router-switch', 'network-other', 'Router / Switch', ['networking-equipment']),
  preset(
    'lan-cable',
    'network-other',
    'Network Cable (Cat6)',
    ['cctv-network-cables', 'cctv-accessories-power-connectors'],
    { 'cctv-accessory-type': 'cat6-cable' },
  ),
  preset('storage', 'network-other', 'Storage (HDD / SSD / SD)', [
    'storage-memory',
    'storage-hdd-ssd-microsd',
    'other-custom-products',
  ]),
  preset('other', 'network-other', 'Other Item', ['other-custom-products']),
];
