export type QrType =
  | 'text'
  | 'url'
  | 'email'
  | 'phone'
  | 'sms'
  | 'wifi'
  | 'vcard'
  | 'geo'
  | 'event'
  | 'link'
  | 'raw';

export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export type WifiEncryption = 'WPA' | 'WEP' | 'nopass';

export type QrFormData = Record<string, string | boolean>;

export type QrTemplate = {
  id: QrType;
  label: string;
  description: string;
  placeholder: string;
};

export const QR_TEMPLATES: QrTemplate[] = [
  { id: 'text', label: '纯文本', description: '一句话、备注、口令或任意短文本', placeholder: '输入要分享的文字' },
  { id: 'url', label: '网址', description: '网页、文章、个人主页或在线工具链接', placeholder: 'https://www.yuantools.com' },
  { id: 'email', label: '邮箱', description: '收件人、主题和正文草稿', placeholder: 'name@example.com' },
  { id: 'phone', label: '电话', description: '扫码后直接拨号', placeholder: '+8613800000000' },
  { id: 'sms', label: '短信', description: '手机号和短信内容', placeholder: '+8613800000000' },
  { id: 'wifi', label: 'Wi-Fi', description: '扫码连接无线网络', placeholder: '网络名称' },
  { id: 'vcard', label: '联系人', description: '姓名、电话、邮箱、公司和网站', placeholder: '姓名' },
  { id: 'geo', label: '地理位置', description: '经纬度位置或地图定位', placeholder: '34.3416,108.9398' },
  { id: 'event', label: '日历事件', description: '活动标题、时间、地点和说明', placeholder: '活动标题' },
  { id: 'link', label: '分享链接', description: '社交主页、文件、支付、应用或加群链接', placeholder: 'https://...' },
  { id: 'raw', label: '原始内容', description: '完整自定义二维码内容，适合高级格式', placeholder: '输入原始二维码内容' }
];

export function defaultFormData(type: QrType): QrFormData {
  const defaults: Record<QrType, QrFormData> = {
    text: { text: '欢迎使用 Yuan Tools 二维码生成器' },
    url: { url: 'https://www.yuantools.com' },
    email: { email: '', subject: '', body: '' },
    phone: { phone: '' },
    sms: { phone: '', message: '' },
    wifi: { ssid: '', password: '', encryption: 'WPA', hidden: false },
    vcard: { name: '', phone: '', email: '', organization: '', title: '', website: '', address: '' },
    geo: { latitude: '', longitude: '', label: '' },
    event: { title: '', start: '', end: '', location: '', description: '' },
    link: { category: '社交主页', url: '' },
    raw: { raw: '' }
  };

  return { ...defaults[type] };
}

export function buildQrContent(type: QrType, data: QrFormData): string {
  switch (type) {
    case 'text':
      return clean(data.text);
    case 'url':
      return normalizeUrl(clean(data.url));
    case 'email':
      return buildEmail(data);
    case 'phone':
      return `tel:${clean(data.phone)}`;
    case 'sms':
      return buildSms(data);
    case 'wifi':
      return buildWifi(data);
    case 'vcard':
      return buildVCard(data);
    case 'geo':
      return buildGeo(data);
    case 'event':
      return buildEvent(data);
    case 'link':
      return normalizeUrl(clean(data.url));
    case 'raw':
      return clean(data.raw);
  }
}

export function validateQrContent(type: QrType, data: QrFormData): string | null {
  const required: Record<QrType, string[]> = {
    text: ['text'],
    url: ['url'],
    email: ['email'],
    phone: ['phone'],
    sms: ['phone'],
    wifi: ['ssid'],
    vcard: ['name'],
    geo: ['latitude', 'longitude'],
    event: ['title', 'start'],
    link: ['url'],
    raw: ['raw']
  };

  for (const key of required[type]) {
    if (!clean(data[key])) return '请先填写必要内容';
  }

  if ((type === 'url' || type === 'link') && !looksLikeUrl(clean(data.url))) {
    return '链接需要包含域名，例如 yuantools.com 或 https://yuantools.com';
  }

  if (type === 'email' && !clean(data.email).includes('@')) {
    return '请输入有效邮箱地址';
  }

  if (type === 'geo') {
    const lat = Number(clean(data.latitude));
    const lng = Number(clean(data.longitude));
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) return '纬度需要在 -90 到 90 之间';
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) return '经度需要在 -180 到 180 之间';
  }

  if (type === 'event' && clean(data.end) && clean(data.end) < clean(data.start)) {
    return '结束时间不能早于开始时间';
  }

  return null;
}

export function suggestedFileName(type: QrType, data: QrFormData, ext: 'png' | 'svg') {
  const base = {
    text: clean(data.text),
    url: clean(data.url),
    email: clean(data.email),
    phone: clean(data.phone),
    sms: clean(data.phone),
    wifi: clean(data.ssid),
    vcard: clean(data.name),
    geo: clean(data.label) || `${clean(data.latitude)}-${clean(data.longitude)}`,
    event: clean(data.title),
    link: clean(data.url),
    raw: 'custom'
  }[type];

  const safe = (base || QR_TEMPLATES.find((item) => item.id === type)?.label || 'qr')
    .replace(/^https?:\/\//, '')
    .replace(/[^a-zA-Z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  return `${safe || 'qr-code'}.${ext}`;
}

function buildEmail(data: QrFormData) {
  const params = new URLSearchParams();
  if (clean(data.subject)) params.set('subject', clean(data.subject));
  if (clean(data.body)) params.set('body', clean(data.body));
  const query = params.toString();
  return `mailto:${clean(data.email)}${query ? `?${query}` : ''}`;
}

function buildSms(data: QrFormData) {
  const message = clean(data.message);
  return `SMSTO:${clean(data.phone)}${message ? `:${message}` : ''}`;
}

function buildWifi(data: QrFormData) {
  const encryption = clean(data.encryption) || 'WPA';
  const hidden = data.hidden ? 'true' : 'false';
  return `WIFI:T:${encryption};S:${escapeWifi(clean(data.ssid))};P:${escapeWifi(clean(data.password))};H:${hidden};;`;
}

function buildVCard(data: QrFormData) {
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escapeVCard(clean(data.name))}`,
    clean(data.organization) ? `ORG:${escapeVCard(clean(data.organization))}` : '',
    clean(data.title) ? `TITLE:${escapeVCard(clean(data.title))}` : '',
    clean(data.phone) ? `TEL:${escapeVCard(clean(data.phone))}` : '',
    clean(data.email) ? `EMAIL:${escapeVCard(clean(data.email))}` : '',
    clean(data.website) ? `URL:${normalizeUrl(clean(data.website))}` : '',
    clean(data.address) ? `ADR:;;${escapeVCard(clean(data.address))}` : '',
    'END:VCARD'
  ];
  return lines.filter(Boolean).join('\n');
}

function buildGeo(data: QrFormData) {
  const lat = clean(data.latitude);
  const lng = clean(data.longitude);
  const label = clean(data.label);
  return `geo:${lat},${lng}${label ? `?q=${encodeURIComponent(`${lat},${lng}(${label})`)}` : ''}`;
}

function buildEvent(data: QrFormData) {
  const start = formatCalendarDate(clean(data.start));
  const end = formatCalendarDate(clean(data.end)) || start;
  const lines = [
    'BEGIN:VEVENT',
    `SUMMARY:${escapeVCard(clean(data.title))}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    clean(data.location) ? `LOCATION:${escapeVCard(clean(data.location))}` : '',
    clean(data.description) ? `DESCRIPTION:${escapeVCard(clean(data.description))}` : '',
    'END:VEVENT'
  ];
  return lines.filter(Boolean).join('\n');
}

function normalizeUrl(value: string) {
  if (!value) return '';
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

function looksLikeUrl(value: string) {
  return /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}/i.test(value);
}

function clean(value: unknown) {
  return String(value ?? '').trim();
}

function escapeWifi(value: string) {
  return value.replace(/([\\;,:"])/g, '\\$1');
}

function escapeVCard(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

function formatCalendarDate(value: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}
