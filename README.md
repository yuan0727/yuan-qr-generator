# 二维码生成器 - 项目说明

## 基本信息

- 中文名称：二维码生成器
- 项目目录：`yuan-qr-generator`
- 项目位置：`D:\dev\yuan-tools\yuan-qr-generator`
- 当前版本：`0.1.0`

## 项目定位

二维码生成器用于把常见分享内容快速转换为二维码，适合个人主页、文章链接、Wi-Fi、联系方式、日历活动、地理位置、文件链接、支付或加群链接等场景。

这个工具同时提供 Web 在线版和 Windows 桌面版。核心生成过程在本地浏览器或桌面 WebView 中完成，不需要上传用户输入内容。

## 技术栈

- Svelte + TypeScript + Vite：共享 Web UI 和交互逻辑
- qrcode：成熟二维码编码与 PNG/SVG 输出
- Tauri v2 + Rust：Windows 桌面应用外壳
- Vitest：核心内容生成规则测试

## 核心功能

- 支持 11 类二维码模板：纯文本、网址、邮箱、电话、短信、Wi-Fi、联系人 vCard、地理位置、日历事件、分享链接、原始内容。
- 输入内容后实时生成二维码预览。
- 支持 PNG 和 SVG 两种格式导出。
- 支持复制二维码原始内容，方便检查或二次使用。
- 支持尺寸、边距、前景色、背景色、纠错等级调整。
- Web 版可作为静态页面部署，并能嵌入博客子路径。
- Windows EXE 按 GUI 应用方式运行，release 构建不显示终端窗口。

## 目录结构

```text
yuan-qr-generator/
  src/
    App.svelte
    app.css
    lib/core/qr-content.ts
  src-tauri/
    Cargo.toml
    tauri.conf.json
    src/
  tests/
    qr-content.test.ts
  scripts/
    copy-web.ps1
    copy-win.ps1
  release/
    html/
    win/
  README.md
  工具使用说明.md
```

## 开发命令

```powershell
npm install
npm run dev
npm run test
npm run build
npm run release:web
npm run release:win
```

## 发布产物

- Web 静态版：`release/html`
- Windows 桌面版：`release/win`
- 用户说明文档会复制到 `release/html` 和 `release/win`
- `README.md` 只保留在项目根目录，不进入 release

## 隐私与离线行为

工具不会主动把用户输入的文本、链接、Wi-Fi 密码或联系人信息上传到服务器。Web 版依赖浏览器本地能力生成二维码；桌面版依赖本机 WebView 生成二维码。

需要注意：用户如果把生成的二维码分享出去，二维码中包含的信息也会随之公开。

## 已知限制

- v0.1.0 不包含二维码 Logo 嵌入和圆点风格美化。
- v0.1.0 不提供批量生成能力。
- 日历事件使用标准 VEVENT 文本，不同日历应用的识别效果可能略有差异。
- 下载保存位置由浏览器、桌面 WebView 或系统下载设置决定。

## 后续改进方向

- 增加批量生成。
- 增加 Logo 嵌入、圆角点、定位点样式。
- 增加二维码扫描校验提示。
- 增加最近使用模板和本地历史记录。
