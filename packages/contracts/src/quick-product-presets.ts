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

export const QUICK_PRODUCT_PRESETS: readonly QuickProductPreset[] = [
  {
    id: 'dome-camera',
    group: 'cctv-cameras',
    label: 'Dome Camera',
    categorySlugs: ['dome-cameras', 'cctv-cameras'],
    specDefaults: {
      'camera-shape': 'dome',
      'camera-connectivity': 'bnc',
      'recorder-compatibility': 'dvr-xvr',
      'weatherproof-rating': 'indoor',
    },
  },
  {
    id: 'bullet-camera',
    group: 'cctv-cameras',
    label: 'Bullet Camera',
    categorySlugs: ['bullet-cameras', 'cctv-cameras'],
    specDefaults: {
      'camera-shape': 'bullet',
      'camera-connectivity': 'bnc',
      'recorder-compatibility': 'dvr-xvr',
      'weatherproof-rating': 'outdoor',
    },
  },
  {
    id: 'ptz-camera',
    group: 'cctv-cameras',
    label: 'PTZ Camera',
    categorySlugs: ['ptz-wifi-4g-cameras', 'cctv-cameras'],
    specDefaults: { 'camera-shape': 'ptz' },
  },
  {
    id: 'wifi-pt-camera',
    group: 'cctv-cameras',
    label: 'Wi-Fi / 4G Camera',
    categorySlugs: ['ptz-wifi-4g-cameras', 'cctv-cameras'],
    specDefaults: {
      'camera-connectivity': 'wi-fi',
      'recorder-compatibility': 'standalone-app',
    },
  },
  {
    id: 'dvr',
    group: 'cctv-cameras',
    label: 'DVR / XVR',
    categorySlugs: ['dvr-recorders', 'dvr-nvr-xvr'],
    specDefaults: { 'recorder-type': 'dvr' },
  },
  {
    id: 'nvr',
    group: 'cctv-cameras',
    label: 'NVR',
    categorySlugs: ['nvr-recorders', 'dvr-nvr-xvr'],
    specDefaults: { 'recorder-type': 'nvr' },
  },
  {
    id: 'cctv-poe-switch',
    group: 'cctv-accessories',
    label: 'PoE Switch',
    categorySlugs: ['networking-equipment'],
    specDefaults: { 'network-device-type': 'switch', 'port-speed': '100m' },
  },
  {
    id: 'smps',
    group: 'cctv-accessories',
    label: 'SMPS Power',
    categorySlugs: ['smps-power-supplies', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'smps', 'output-voltage': 12 },
  },
  {
    id: 'dc-adapter',
    group: 'cctv-accessories',
    label: 'DC Adapter',
    categorySlugs: ['smps-power-supplies', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'dc-adapter', 'output-voltage': 12 },
  },
  {
    id: 'bnc-connector',
    group: 'cctv-accessories',
    label: 'BNC Connector',
    categorySlugs: ['bnc-dc-connectors', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'bnc-connector' },
  },
  {
    id: 'dc-pin',
    group: 'cctv-accessories',
    label: 'DC Pin',
    categorySlugs: ['bnc-dc-connectors', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'dc-pin' },
  },
  {
    id: 'coaxial-cable',
    group: 'cctv-accessories',
    label: '3+1 CCTV Cable',
    categorySlugs: ['cctv-network-cables', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'coaxial-cable' },
  },
  {
    id: 'cctv-cable',
    group: 'cctv-accessories',
    label: 'Network / Cat6 Cable',
    categorySlugs: ['cctv-network-cables', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'cat6-cable' },
  },
  {
    id: 'hdmi-cable',
    group: 'cctv-accessories',
    label: 'HDMI Cable',
    categorySlugs: ['cctv-network-cables', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'hdmi-cable' },
  },
  {
    id: 'pvc-box',
    group: 'cctv-accessories',
    label: 'PVC Box',
    categorySlugs: ['cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'pvc-box' },
  },
  {
    id: 'cctv-rack',
    group: 'cctv-accessories',
    label: 'DVR / Network Rack',
    categorySlugs: ['cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'rack' },
  },
  {
    id: 'wall-mount',
    group: 'cctv-accessories',
    label: 'Wall Mount',
    categorySlugs: ['cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'wall-mount' },
  },
  {
    id: 'video-balun',
    group: 'cctv-accessories',
    label: 'Video Balun',
    categorySlugs: ['bnc-dc-connectors', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'balun' },
  },
  {
    id: 'cctv-monitor',
    group: 'cctv-accessories',
    label: 'Monitor',
    categorySlugs: ['other-custom-products'],
    specDefaults: { 'product-subtype': 'CCTV Monitor' },
  },
  {
    id: 'cctv-storage',
    group: 'cctv-accessories',
    label: 'Surveillance HDD / SD',
    categorySlugs: ['storage-hdd-ssd-microsd', 'other-custom-products'],
    specDefaults: { 'product-subtype': 'Surveillance HDD / MicroSD' },
  },
  {
    id: 'laptop-desktop',
    group: 'it-mobile',
    label: 'Laptop / Desktop',
    categorySlugs: ['laptops-desktops'],
    specDefaults: { 'system-type': 'laptop' },
  },
  {
    id: 'laptop-spare',
    group: 'it-mobile',
    label: 'Laptop Spare Part',
    categorySlugs: ['laptop-spare-parts'],
    specDefaults: {},
  },
  {
    id: 'mobile-spare',
    group: 'it-mobile',
    label: 'Mobile / Spare Part',
    categorySlugs: ['mobiles-mobile-spare-parts'],
    specDefaults: {},
  },
  {
    id: 'printer',
    group: 'it-mobile',
    label: 'Printer / Spare Part',
    categorySlugs: ['printers-printer-spare-parts'],
    specDefaults: {},
  },
  {
    id: 'router-switch',
    group: 'network-other',
    label: 'Router / Switch',
    categorySlugs: ['networking-equipment'],
    specDefaults: {},
  },
  {
    id: 'lan-cable',
    group: 'network-other',
    label: 'Network Cable (Cat6)',
    categorySlugs: ['cctv-network-cables', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'cat6-cable' },
  },
  {
    id: 'storage',
    group: 'network-other',
    label: 'Storage (HDD / SSD / SD)',
    categorySlugs: ['storage-hdd-ssd-microsd', 'other-custom-products'],
    specDefaults: { 'product-subtype': 'Surveillance HDD / SSD / MicroSD' },
  },
  {
    id: 'other',
    group: 'network-other',
    label: 'Other Item',
    categorySlugs: ['other-custom-products'],
    specDefaults: {},
  },
];
