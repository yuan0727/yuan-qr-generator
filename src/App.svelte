<script lang="ts">
  import QRCode from 'qrcode';
  import {
    CalendarDays,
    CheckCircle2,
    Copy,
    Download,
    Globe2,
    Mail,
    MapPin,
    MessageSquareText,
    Palette,
    Phone,
    QrCode,
    RefreshCw,
    Share2,
    Smartphone,
    UserRound,
    Wifi
  } from 'lucide-svelte';
  import { tick } from 'svelte';
  import {
    buildQrContent,
    defaultFormData,
    QR_TEMPLATES,
    suggestedFileName,
    validateQrContent,
    type ErrorCorrectionLevel,
    type QrFormData,
    type QrType
  } from './lib/core/qr-content';

  const icons = {
    text: MessageSquareText,
    url: Globe2,
    email: Mail,
    phone: Phone,
    sms: Smartphone,
    wifi: Wifi,
    vcard: UserRound,
    geo: MapPin,
    event: CalendarDays,
    link: Share2,
    raw: QrCode
  };

  let activeType: QrType = 'url';
  let form: QrFormData = defaultFormData(activeType);
  let size = 720;
  let margin = 2;
  let foreground = '#111827';
  let background = '#ffffff';
  let errorLevel: ErrorCorrectionLevel = 'M';
  let pngDataUrl = '';
  let svgText = '';
  let status = '正在准备二维码';
  let isGenerating = false;
  let generationId = 0;

  $: template = QR_TEMPLATES.find((item) => item.id === activeType) ?? QR_TEMPLATES[0];
  $: validation = validateQrContent(activeType, form);
  $: content = validation ? '' : buildQrContent(activeType, form);
  $: contentPreview = content || template.placeholder;
  $: scheduleGenerate(content, size, margin, foreground, background, errorLevel, validation);

  function changeType(type: QrType) {
    activeType = type;
    form = defaultFormData(type);
    status = '已切换模板';
  }

  function updateField(key: string, value: string | boolean) {
    form = { ...form, [key]: value };
  }

  async function scheduleGenerate(
    nextContent: string,
    nextSize: number,
    nextMargin: number,
    nextForeground: string,
    nextBackground: string,
    nextErrorLevel: ErrorCorrectionLevel,
    nextValidation: string | null
  ) {
    const id = ++generationId;
    await tick();
    if (id !== generationId) return;
    await generate(nextContent, nextSize, nextMargin, nextForeground, nextBackground, nextErrorLevel, nextValidation, id);
  }

  async function generate(
    nextContent: string,
    nextSize: number,
    nextMargin: number,
    nextForeground: string,
    nextBackground: string,
    nextErrorLevel: ErrorCorrectionLevel,
    nextValidation: string | null,
    id: number
  ) {
    if (!nextContent) {
      pngDataUrl = '';
      svgText = '';
      status = nextValidation || '请填写内容';
      return;
    }

    isGenerating = true;
    try {
      const options = {
        width: Number(nextSize),
        margin: Number(nextMargin),
        errorCorrectionLevel: nextErrorLevel,
        color: {
          dark: nextForeground,
          light: nextBackground
        }
      };
      const nextPng = await QRCode.toDataURL(nextContent, options);
      const nextSvg = await QRCode.toString(nextContent, { ...options, type: 'svg' });
      if (id !== generationId) return;
      pngDataUrl = nextPng;
      svgText = nextSvg;
      status = '二维码已实时生成';
    } catch {
      if (id !== generationId) return;
      pngDataUrl = '';
      svgText = '';
      status = '内容过长或格式无法生成二维码';
    } finally {
      if (id === generationId) isGenerating = false;
    }
  }

  function downloadPng() {
    if (!pngDataUrl) return;
    const anchor = document.createElement('a');
    anchor.href = pngDataUrl;
    anchor.download = suggestedFileName(activeType, form, 'png');
    anchor.click();
    status = '已触发 PNG 下载，保存位置由浏览器或系统下载设置决定';
  }

  function downloadSvg() {
    if (!svgText) return;
    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = suggestedFileName(activeType, form, 'svg');
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status = '已触发 SVG 下载，保存位置由浏览器或系统下载设置决定';
  }

  async function copyContent() {
    if (!content) return;
    await navigator.clipboard?.writeText(content);
    status = '已复制二维码原始内容';
  }

  function resetStyle() {
    size = 720;
    margin = 2;
    foreground = '#111827';
    background = '#ffffff';
    errorLevel = 'M';
    status = '样式已恢复默认';
  }
</script>

<main class="shell">
  <aside class="sidebar" aria-label="二维码类型">
    <div class="brand">
      <div class="brand-mark"><QrCode size={22} /></div>
      <div>
        <h1>二维码生成器</h1>
        <p>11 类模板 · 本地生成 · PNG/SVG 导出</p>
      </div>
    </div>

    <div class="type-list">
      {#each QR_TEMPLATES as item}
        {@const Icon = icons[item.id]}
        <button
          class:active={item.id === activeType}
          class="type-button"
          type="button"
          on:click={() => changeType(item.id)}
        >
          <Icon size={18} />
          <span>
            <strong>{item.label}</strong>
            <small>{item.description}</small>
          </span>
        </button>
      {/each}
    </div>
  </aside>

  <section class="editor" aria-label="二维码内容编辑">
    <header class="toolbar">
      <div>
        <span class="eyebrow">QR Template</span>
        <h2>{template.label}</h2>
      </div>
      <span class:ready={!validation && !!pngDataUrl} class="state-pill">
        {#if !validation && pngDataUrl}<CheckCircle2 size={15} />{:else}<RefreshCw size={15} />{/if}
        {isGenerating ? '生成中' : status}
      </span>
    </header>

    <div class="form-panel">
      {#if activeType === 'text'}
        <label>文本内容<textarea rows="8" value={form.text as string} on:input={(event) => updateField('text', event.currentTarget.value)}></textarea></label>
      {:else if activeType === 'url'}
        <label>网址<input value={form.url as string} placeholder="https://www.yuantools.com" on:input={(event) => updateField('url', event.currentTarget.value)} /></label>
      {:else if activeType === 'email'}
        <label>邮箱地址<input value={form.email as string} placeholder="name@example.com" on:input={(event) => updateField('email', event.currentTarget.value)} /></label>
        <label>主题<input value={form.subject as string} on:input={(event) => updateField('subject', event.currentTarget.value)} /></label>
        <label>正文<textarea rows="5" value={form.body as string} on:input={(event) => updateField('body', event.currentTarget.value)}></textarea></label>
      {:else if activeType === 'phone'}
        <label>电话号码<input value={form.phone as string} placeholder="+8613800000000" on:input={(event) => updateField('phone', event.currentTarget.value)} /></label>
      {:else if activeType === 'sms'}
        <label>手机号码<input value={form.phone as string} placeholder="+8613800000000" on:input={(event) => updateField('phone', event.currentTarget.value)} /></label>
        <label>短信内容<textarea rows="5" value={form.message as string} on:input={(event) => updateField('message', event.currentTarget.value)}></textarea></label>
      {:else if activeType === 'wifi'}
        <label>网络名称 SSID<input value={form.ssid as string} on:input={(event) => updateField('ssid', event.currentTarget.value)} /></label>
        <label>密码<input value={form.password as string} on:input={(event) => updateField('password', event.currentTarget.value)} /></label>
        <div class="inline-grid">
          <label>加密方式<select value={form.encryption as string} on:change={(event) => updateField('encryption', event.currentTarget.value)}><option>WPA</option><option>WEP</option><option value="nopass">无密码</option></select></label>
          <label class="check-row"><input type="checkbox" checked={!!form.hidden} on:change={(event) => updateField('hidden', event.currentTarget.checked)} />隐藏网络</label>
        </div>
      {:else if activeType === 'vcard'}
        <div class="inline-grid">
          <label>姓名<input value={form.name as string} on:input={(event) => updateField('name', event.currentTarget.value)} /></label>
          <label>职位<input value={form.title as string} on:input={(event) => updateField('title', event.currentTarget.value)} /></label>
        </div>
        <div class="inline-grid">
          <label>电话<input value={form.phone as string} on:input={(event) => updateField('phone', event.currentTarget.value)} /></label>
          <label>邮箱<input value={form.email as string} on:input={(event) => updateField('email', event.currentTarget.value)} /></label>
        </div>
        <label>公司<input value={form.organization as string} on:input={(event) => updateField('organization', event.currentTarget.value)} /></label>
        <label>网站<input value={form.website as string} on:input={(event) => updateField('website', event.currentTarget.value)} /></label>
        <label>地址<textarea rows="3" value={form.address as string} on:input={(event) => updateField('address', event.currentTarget.value)}></textarea></label>
      {:else if activeType === 'geo'}
        <div class="inline-grid">
          <label>纬度<input value={form.latitude as string} placeholder="34.3416" on:input={(event) => updateField('latitude', event.currentTarget.value)} /></label>
          <label>经度<input value={form.longitude as string} placeholder="108.9398" on:input={(event) => updateField('longitude', event.currentTarget.value)} /></label>
        </div>
        <label>位置名称<input value={form.label as string} placeholder="西安" on:input={(event) => updateField('label', event.currentTarget.value)} /></label>
      {:else if activeType === 'event'}
        <label>活动标题<input value={form.title as string} on:input={(event) => updateField('title', event.currentTarget.value)} /></label>
        <div class="inline-grid">
          <label>开始时间<input type="datetime-local" value={form.start as string} on:input={(event) => updateField('start', event.currentTarget.value)} /></label>
          <label>结束时间<input type="datetime-local" value={form.end as string} on:input={(event) => updateField('end', event.currentTarget.value)} /></label>
        </div>
        <label>地点<input value={form.location as string} on:input={(event) => updateField('location', event.currentTarget.value)} /></label>
        <label>说明<textarea rows="4" value={form.description as string} on:input={(event) => updateField('description', event.currentTarget.value)}></textarea></label>
      {:else if activeType === 'link'}
        <label>链接类型<select value={form.category as string} on:change={(event) => updateField('category', event.currentTarget.value)}><option>社交主页</option><option>文件下载</option><option>支付收款</option><option>应用下载</option><option>加群邀请</option><option>作品集</option></select></label>
        <label>链接<input value={form.url as string} placeholder="https://..." on:input={(event) => updateField('url', event.currentTarget.value)} /></label>
      {:else}
        <label>原始内容<textarea rows="10" value={form.raw as string} on:input={(event) => updateField('raw', event.currentTarget.value)}></textarea></label>
      {/if}
    </div>

    <section class="style-panel" aria-label="二维码样式">
      <div class="panel-heading">
        <Palette size={17} />
        <strong>样式</strong>
        <button type="button" on:click={resetStyle}>重置</button>
      </div>
      <div class="style-grid">
        <label>尺寸 <input type="range" min="256" max="1200" step="8" bind:value={size} /><span>{size}px</span></label>
        <label>边距 <input type="range" min="0" max="8" step="1" bind:value={margin} /><span>{margin}</span></label>
        <label>前景色<input type="color" bind:value={foreground} /></label>
        <label>背景色<input type="color" bind:value={background} /></label>
        <label>纠错等级<select bind:value={errorLevel}><option value="L">L 低</option><option value="M">M 标准</option><option value="Q">Q 高</option><option value="H">H 最高</option></select></label>
      </div>
    </section>
  </section>

  <aside class="preview" aria-label="二维码预览和导出">
    <div class="preview-card">
      {#if pngDataUrl}
        <img src={pngDataUrl} alt="二维码预览" />
      {:else}
        <div class="qr-empty"><QrCode size={64} /><span>{validation || '等待内容'}</span></div>
      {/if}
    </div>

    <div class="actions">
      <button class="primary-button" type="button" disabled={!pngDataUrl} on:click={downloadPng}><Download size={17} />PNG</button>
      <button class="ghost-button" type="button" disabled={!svgText} on:click={downloadSvg}><Download size={17} />SVG</button>
      <button class="ghost-button" type="button" disabled={!content} on:click={copyContent}><Copy size={17} />复制内容</button>
    </div>

    <div class="content-box">
      <strong>二维码内容</strong>
      <pre>{contentPreview}</pre>
    </div>
  </aside>
</main>
