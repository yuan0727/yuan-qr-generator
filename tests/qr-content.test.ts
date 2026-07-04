import { describe, expect, it } from 'vitest';
import { buildQrContent, defaultFormData, suggestedFileName, validateQrContent } from '../src/lib/core/qr-content';

describe('qr content core', () => {
  it('normalizes urls without a protocol', () => {
    expect(buildQrContent('url', { url: 'yuantools.com/tools' })).toBe('https://yuantools.com/tools');
  });

  it('builds wifi payloads with escaped reserved characters', () => {
    expect(
      buildQrContent('wifi', {
        ssid: 'Yuan;Home',
        password: 'a:b,c',
        encryption: 'WPA',
        hidden: true
      })
    ).toBe('WIFI:T:WPA;S:Yuan\\;Home;P:a\\:b\\,c;H:true;;');
  });

  it('builds vCard payloads from contact fields', () => {
    const content = buildQrContent('vcard', {
      name: 'Yuan',
      phone: '13800000000',
      email: 'yuan@example.com',
      organization: 'Yuan Tools',
      title: 'Developer',
      website: 'yuantools.com',
      address: ''
    });

    expect(content).toContain('BEGIN:VCARD');
    expect(content).toContain('FN:Yuan');
    expect(content).toContain('URL:https://yuantools.com');
  });

  it('validates required fields and coordinate ranges', () => {
    expect(validateQrContent('wifi', defaultFormData('wifi'))).toBe('请先填写必要内容');
    expect(validateQrContent('geo', { latitude: '91', longitude: '120' })).toBe('纬度需要在 -90 到 90 之间');
    expect(validateQrContent('geo', { latitude: '34.34', longitude: '108.93' })).toBeNull();
  });

  it('creates safe export file names', () => {
    expect(suggestedFileName('url', { url: 'https://www.yuantools.com/tools/qr-generator' }, 'png')).toBe(
      'www-yuantools-com-tools-qr-generator.png'
    );
  });
});
