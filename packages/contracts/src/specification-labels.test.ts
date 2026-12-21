import { describe, expect, it } from 'vitest';
import { formatProductSpecifications } from './specification-labels.js';

describe('formatProductSpecifications', () => {
  it('formats camera specifications cleanly and drops deprecated legacy camera keys', () => {
    const rows = formatProductSpecifications({
      'camera-shape': 'dome',
      'weatherproof-rating': 'ip66',
      'camera-connectivity': ['bnc'],
      'recorder-compatibility': 'dvr-xvr',
      resolution: '2-4mp',
      'power-supply': ['12v-dc'],
      'camera-movement': 'fixed',
      'bnc-signal-format': 'hd-cvi',
      'lens-size': '3-6mm',
    });

    expect(rows).toEqual([
      { key: 'camera-shape', label: 'Camera Type', value: 'Dome' },
      { key: 'weatherproof-rating', label: 'Indoor / Outdoor', value: 'Outdoor' },
      { key: 'camera-connectivity', label: 'Connection Type', value: 'Wired (BNC)' },
      { key: 'recorder-compatibility', label: 'DVR / NVR Support', value: 'DVR / XVR' },
      { key: 'resolution', label: 'Resolution', value: '2.4MP' },
    ]);
  });

  it('preserves custom resolution strings and formats unit/boolean specs', () => {
    const rows = formatProductSpecifications({
      resolution: '3.2MP Ultra',
      'rack-mountable': true,
      'poe-budget-watts': 120,
    });

    expect(rows).toEqual([
      { key: 'resolution', label: 'Resolution', value: '3.2MP Ultra' },
      { key: 'rack-mountable', label: 'Rack Mountable', value: 'Yes' },
      { key: 'poe-budget-watts', label: 'PoE Budget', value: '120 W' },
    ]);
  });

  it('formats split PVC Box and Rack accessory types cleanly', () => {
    expect(
      formatProductSpecifications({
        'cctv-accessory-type': 'pvc-box',
      }),
    ).toEqual([{ key: 'cctv-accessory-type', label: 'Accessory Type', value: 'PVC Box' }]);
    expect(
      formatProductSpecifications({
        'cctv-accessory-type': 'rack',
      }),
    ).toEqual([
      { key: 'cctv-accessory-type', label: 'Accessory Type', value: 'DVR / Network Rack' },
    ]);
  });

  it('normalizes verified warranty duration strings and omits unitless numbers or stray punctuation', () => {
    expect(
      formatProductSpecifications({
        warranty: '1',
        resolution: '`',
      }),
    ).toEqual([]);

    expect(
      formatProductSpecifications({
        warranty: '1Year',
      }),
    ).toEqual([{ key: 'warranty', label: 'Warranty', value: '1 Year' }]);

    expect(
      formatProductSpecifications({
        warranty: '24months',
      }),
    ).toEqual([{ key: 'warranty', label: 'Warranty', value: '24 Months' }]);
  });
});
