window.__ModuleLoader__.load({ id: `dsh-vditor`, factory: (e) => {
  const t = { exports: {} }
  const n = t.exports
  const React = e('react')

  // react-dom 只用来把编辑面板挂到 body；拿不到时面板退回槽内渲染（位置略有差异，但能用）。
  let createPortal = null
  try {
    const reactDom = e('react-dom')
    if (reactDom !== null && reactDom !== undefined && typeof reactDom.createPortal === 'function') createPortal = reactDom.createPortal
  } catch (err) {
    createPortal = null
  }

  // ---- 插件设置（跟随本机同类插件的做法：settings.section + localStorage）----
  // v2：1.x 的 dock / toolbarExpanded / takeover 三个键随整卡接管一起下线。
  const SETTINGS_NS = 'dsh-vditor'
  const SETTINGS_KEY = 'dsh.vditor.settings.v2'
  const SETTINGS_SECTION_ORDER = 50
  const DEFAULT_SETTINGS = { preview: true, submitOnCtrlEnter: true }

  const normalizeSettings = (raw) => {
    const next = Object.assign({}, DEFAULT_SETTINGS)
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return next
    if (typeof raw.preview === 'boolean') next.preview = raw.preview
    if (typeof raw.submitOnCtrlEnter === 'boolean') next.submitOnCtrlEnter = raw.submitOnCtrlEnter
    return next
  }

  const createSettingsStore = () => {
    let current = DEFAULT_SETTINGS
    let loaded = false
    const listeners = new Set()
    const emit = () => { listeners.forEach((fn) => { try { fn() } catch (err) { /* 忽略 */ } }) }
    const read = () => {
      let parsed = null
      try {
        const raw = window.localStorage.getItem(SETTINGS_KEY)
        parsed = raw === null ? null : JSON.parse(raw)
      } catch (err) {
        parsed = null
      }
      current = normalizeSettings(parsed)
      loaded = true
      return current
    }
    return {
      // useSyncExternalStore 要求快照引用稳定：只有真正变化时才换对象。
      getSnapshot: () => (loaded ? current : read()),
      subscribe: (fn) => { listeners.add(fn); return () => { listeners.delete(fn) } },
      update: (patch) => {
        const previous = loaded ? current : read()
        current = normalizeSettings(Object.assign({}, previous, patch))
        loaded = true
        let saved = true
        try { window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(current)) } catch (err) { saved = false }
        emit()
        return saved
      },
      reload: () => { read(); emit(); return current },
    }
  }

  // 面板开关是跨槽共享的一份状态：工具栏按钮在 conversation.input.left，面板本体在
  // conversation.input.overlay，两个槽彼此不可见，只能靠这一层 store 交流。
  const createPanelStore = () => {
    let state = { open: false, sessionId: null }
    const listeners = new Set()
    const emit = () => { listeners.forEach((fn) => { try { fn() } catch (err) { /* 忽略 */ } }) }
    const set = (next) => { state = next; emit() }
    return {
      subscribe: (fn) => { listeners.add(fn); return () => { listeners.delete(fn) } },
      getSnapshot: () => state,
      openPanel: (sessionId) => { set({ open: true, sessionId: sessionId === undefined ? null : String(sessionId) }) },
      closePanel: () => { if (!state.open) return; set({ open: false, sessionId: null }) },
      togglePanel: (sessionId) => {
        const id = sessionId === undefined ? null : String(sessionId)
        if (state.open && state.sessionId === id) set({ open: false, sessionId: null })
        else set({ open: true, sessionId: id })
      },
      closeIfSession: (sessionId) => {
        const id = sessionId === undefined ? null : String(sessionId)
        if (state.open && state.sessionId === id) set({ open: false, sessionId: null })
      },
    }
  }

  const LOCALE_ZH = {
    nav: 'Vditor Markdown',
    title: 'Vditor Markdown',
    intro: '输入框保持 DSH 原生；本插件只加两样东西：输入框下方的 Markdown 即时预览，和一个按需打开的 Vditor 编辑面板。',
    previewLabel: '输入框下方显示 Markdown 预览',
    previewHint: '用 Vditor 的即时渲染把当前草稿渲染出来（只读，不接管输入）。这一条自己也有个关闭按钮。',
    submitLabel: '面板里 Ctrl+Enter 直接发送',
    submitHint: '关闭时 Ctrl+Enter 只保存并关掉面板，发送仍由输入框的按钮负责。',
    buttonTitle: 'Markdown 编辑（Vditor）',
    panelTitle: 'Markdown 编辑',
    panelHint: 'Ctrl+Enter 发送 · Esc 关闭',
    panelPlaceholder: '在这里写 Markdown：公式、代码块、表格都会即时渲染',
    panelDone: '完成',
    panelSend: '发送',
    panelAttach: '插入文件路径',
    panelClose: '关闭面板',
    previewTitle: '预览',
    previewClose: '关闭预览',
    atEmpty: '没有匹配的文件',
    atLoading: '正在搜索工作区文件…',
    saveFailed: '保存失败：浏览器不允许写入本地存储',
    vditorFailed: 'Vditor 加载失败：需要能访问 unpkg.com',
    pickFailed: '选择文件失败',
    pickWorking: '正在打开文件选择器…',
    uploadFailed: '保存粘贴图片失败',
  }

  const LOCALE_EN = {
    nav: 'Vditor Markdown',
    title: 'Vditor Markdown',
    intro: 'The composer stays native. This plugin adds two things: a live Markdown preview under the composer and an on-demand Vditor editing panel.',
    previewLabel: 'Show a Markdown preview under the composer',
    previewHint: 'Renders the current draft with Vditor\'s live renderer (read only; the composer is untouched). The strip has its own close button.',
    submitLabel: 'Ctrl+Enter sends from the panel',
    submitHint: 'Off keeps Ctrl+Enter as save-and-close; sending stays with the composer button.',
    buttonTitle: 'Markdown editing (Vditor)',
    panelTitle: 'Markdown editing',
    panelHint: 'Ctrl+Enter sends · Esc closes',
    panelPlaceholder: 'Write Markdown here: math, code blocks and tables render as you type',
    panelDone: 'Done',
    panelSend: 'Send',
    panelAttach: 'Insert file paths',
    panelClose: 'Close panel',
    previewTitle: 'Preview',
    previewClose: 'Hide preview',
    atEmpty: 'No matching files',
    atLoading: 'Searching workspace files…',
    saveFailed: 'Not saved: the browser refused local storage',
    vditorFailed: 'Vditor failed to load: unpkg.com must be reachable',
    pickFailed: 'Could not open the file picker',
    pickWorking: 'Opening the file picker…',
    uploadFailed: 'Could not save the pasted image',
  }

  const NOOP_SUBSCRIBE = () => () => {}
  const getDefaultSettings = () => DEFAULT_SETTINGS

  const VditorSettingsIcon = () => React.createElement('svg', {
    viewBox: '0 0 16 16',
    width: 16,
    height: 16,
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    'aria-hidden': true,
  }, React.createElement('path', {
    d: 'M1.6 12.4V3.6l3.15 4.1L8 3.6l3.25 4.1L14.4 3.6v8.8',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinejoin: 'round',
    strokeLinecap: 'round',
  }))

  const MarkdownMark = () => React.createElement('svg', {
    viewBox: '0 0 16 16',
    width: 16,
    height: 16,
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    'aria-hidden': true,
  }, React.createElement('path', {
    d: 'M1.6 12.4V3.6l3.15 4.1L8 3.6l3.25 4.1L14.4 3.6v8.8',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinejoin: 'round',
    strokeLinecap: 'round',
  }))

  // 设置页：只留两条与"增强"有关的选项。
  const VditorSettings = (props) => {
    const store = props.settings
    const t = typeof props.t === 'function' ? props.t : (key) => (LOCALE_ZH[key] !== undefined ? LOCALE_ZH[key] : key)
    const usable = store !== undefined && store !== null
    const current = React.useSyncExternalStore(
      usable ? store.subscribe : NOOP_SUBSCRIBE,
      usable ? store.getSnapshot : getDefaultSettings,
    )
    const [saveFailed, setSaveFailed] = React.useState(false)

    const toggle = (key, value) => {
      if (!usable) return
      const saved = store.update({ [key]: value })
      setSaveFailed(saved === false)
    }

    const hintStyle = { color: 'var(--dsw-alias-label-secondary)', fontSize: '12px', lineHeight: '18px', marginTop: '2px' }
    const rowStyle = {
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: '24px',
      padding: '16px 0',
      borderBottom: '0.5px solid var(--dsw-alias-border-l2)',
    }
    const switchButton = (key, on, label) => React.createElement('button', {
      type: 'button',
      role: 'switch',
      'aria-checked': on ? 'true' : 'false',
      'aria-label': label,
      title: label,
      'data-dsh-vditor-switch': key,
      onClick: () => toggle(key, !on),
      style: {
        flex: 'none',
        width: '36px',
        height: '20px',
        marginTop: '2px',
        borderRadius: '999px',
        border: 'none',
        padding: '2px',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: on ? 'flex-end' : 'flex-start',
        background: on ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-border-l2)',
        transition: 'background 120ms ease',
      },
    }, React.createElement('span', {
      style: { width: '16px', height: '16px', borderRadius: '50%', background: 'var(--dsw-alias-bg-overlay)' },
    }))

    const row = (key, title, hint) => React.createElement('div', { style: rowStyle, key: key, 'data-dsh-vditor-row': key },
      React.createElement('div', { style: { minWidth: 0 } },
        React.createElement('div', { style: { color: 'var(--dsw-alias-label-primary)', fontSize: '14px', lineHeight: '20px' } }, title),
        React.createElement('div', { style: hintStyle }, hint),
      ),
      switchButton(key, current[key] === true, title),
    )

    return React.createElement('div', {
      'data-dsh-vditor': 'settings',
      style: { display: 'flex', flexDirection: 'column', maxWidth: '760px', padding: '4px 0 8px' },
    },
      React.createElement('div', { style: { color: 'var(--dsw-alias-label-primary)', fontSize: '18px', fontWeight: 600, lineHeight: '26px' } }, t('title')),
      React.createElement('div', { style: { ...hintStyle, marginTop: '4px' } }, t('intro')),
      row('preview', t('previewLabel'), t('previewHint')),
      row('submitOnCtrlEnter', t('submitLabel'), t('submitHint')),
      saveFailed
        ? React.createElement('div', { role: 'alert', style: { color: 'var(--dsw-alias-state-error-primary)', fontSize: '12px', marginTop: '12px' } }, t('saveFailed'))
        : null,
    )
  }

  const apply = (ctx) => {
    const slots = ctx.get('slots')
    if (slots === undefined) return

    const settingsStore = createSettingsStore()
    const locale = ctx.get('locale')
    const translate = (key) => {
      if (locale === undefined || typeof locale.bind !== 'function') return LOCALE_ZH[key] !== undefined ? LOCALE_ZH[key] : key
      try {
        const bound = locale.bind(SETTINGS_NS)(key)
        return bound === undefined || bound === null || bound === '' ? key : bound
      } catch (err) {
        return LOCALE_ZH[key] !== undefined ? LOCALE_ZH[key] : key
      }
    }
    if (locale !== undefined && typeof locale.register === 'function') {
      ctx.effect(() => locale.register(SETTINGS_NS, { zh: LOCALE_ZH, en: LOCALE_EN }), 'dsh-vditor: dictionaries')
    }
    // 多窗口/多标签：别的文档改了同一份偏好时同步过来（storage 事件只会在其它文档触发）。
    ctx.effect(() => {
      const onStorage = (event) => {
        if (event === undefined || event === null || event.key !== SETTINGS_KEY) return
        settingsStore.reload()
      }
      window.addEventListener('storage', onStorage)
      return () => window.removeEventListener('storage', onStorage)
    }, 'dsh-vditor: settings sync')

    const STYLE_TAG = 'dsh-vditor-style'
    const ensureStyles = () => {
      if (document.getElementById(STYLE_TAG)) return
      const styleEl = document.createElement('style')
      styleEl.id = STYLE_TAG
      styleEl.textContent = `
/* ---- 用户消息 Markdown 渲染 ---- */
.dyn-vditor-user-row {
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  min-width: 0;
  display: flex;
}
.dyn-vditor-user-images {
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  max-width: min(525px, 82%);
  display: flex;
}
.dyn-vditor-user-img {
  max-width: 240px;
  max-height: 240px;
  border-radius: 12px;
  object-fit: contain;
  background: var(--dsw-alias-bg-layer-2, transparent);
}
.dyn-vditor-user-bubble {
  background: var(--dsw-specific-bubble);
  max-width: min(525px, 82%);
  min-width: 0;
  color: var(--dsw-alias-label-primary);
  border-radius: 22px;
  padding: 10px 16px;
  font-size: 16px;
  line-height: 24px;
}
.dyn-vditor-user-bubble .vditor-reset {
  color: inherit;
  background: transparent;
  font-size: inherit;
  line-height: inherit;
  overflow-wrap: anywhere;
}
.dyn-vditor-user-bubble .vditor-reset > :first-child { margin-top: 0; }
.dyn-vditor-user-bubble .vditor-reset > :last-child { margin-bottom: 0; }
.dyn-vditor-user-bubble .vditor-reset a { color: var(--dsw-alias-state-business-primary); }
.dyn-vditor-user-bubble .vditor-reset :not(pre) > code {
  border-radius: 6px;
  background: var(--dsw-alias-markdown-inline-code);
  padding: 0 5px;
  font-family: var(--ds-font-family-code, monospace);
  font-size: 0.875em;
  color: inherit;
}
.dyn-vditor-user-bubble .vditor-reset img {
  max-width: 100%;
  border-radius: 8px;
}
.dyn-vditor-user-bubble .vditor-reset pre { position: relative; }
.dyn-vditor-user-bubble .vditor-reset pre > div.vditor-math,
.dyn-vditor-user-bubble .vditor-reset svg[id^='mermaid'] { max-width: 100%; }
.dyn-vditor-user-bubble .vditor-reset pre[data-dyn-lang]::after {
  content: attr(data-dyn-lang);
  position: absolute;
  bottom: 6px;
  right: 8px;
  z-index: 5;
  font-size: 11px;
  line-height: 18px;
  padding: 0 6px;
  border-radius: 6px;
  background: rgba(20, 20, 26, 0.95);
  color: rgba(255, 255, 255, 0.95);
  font-family: var(--ds-font-family-code, monospace);
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.12s;
}
.dyn-vditor-user-bubble .vditor-reset pre[data-dyn-lang]:hover::after {
  opacity: 1;
}
.dyn-vditor-md-code-copy {
  position: absolute;
  top: 6px;
  right: 8px;
  z-index: 5;
  border: none;
  border-radius: 6px;
  padding: 1px 8px;
  background: rgba(20, 20, 26, 0.95);
  color: rgba(255, 255, 255, 0.95);
  font-size: 11px;
  line-height: 18px;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.12s;
  pointer-events: none;
}
.dyn-vditor-user-bubble .vditor-reset pre:hover .dyn-vditor-md-code-copy {
  opacity: 1;
  pointer-events: auto;
}
.dyn-vditor-md-code-copy:hover { background: rgba(60, 60, 68, 0.95); }
.dyn-vditor-md-image-alt {
  color: var(--dsw-alias-label-tertiary);
  font-style: italic;
}
.dyn-vditor-user-fallback { white-space: pre-wrap; word-break: break-word; }
.dyn-vditor-user-actions {
  flex-direction: row;
  align-items: center;
  gap: 8px;
  opacity: 0;
  transition: opacity 0.12s;
  display: flex;
}
.dyn-vditor-user-row:hover .dyn-vditor-user-actions { opacity: 1; }
.dyn-vditor-user-copy {
  background: transparent;
  border: none;
  border-radius: 6px;
  padding: 2px 6px;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  font-size: 12px;
  line-height: 16px;
  cursor: pointer;
}
.dyn-vditor-user-copy:hover { background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2)); color: var(--dsw-alias-label-primary); }
.dyn-vditor-user-time {
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-tertiary));
  font-size: 12px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}
/* ---- 工具行入口按钮（贴着宿主的胶囊语言） ---- */
.dyn-vditor-panel-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 8px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  cursor: pointer;
}
.dyn-vditor-panel-btn:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); color: var(--dsw-alias-label-primary); }
.dyn-vditor-panel-btn:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.dyn-vditor-panel-btn--active { background: var(--dsw-alias-button-ghost-active-fill, rgba(127, 127, 127, 0.16)); color: var(--dsw-alias-label-primary); }
.dyn-vditor-panel-btn-label { font-variant-numeric: tabular-nums; }
/* ---- 输入框下方的 Markdown 即时预览 ---- */
.dyn-vditor-preview {
  width: 100%;
  max-width: var(--dsh-chat-content-width, 748px);
  margin: 8px auto 0;
  box-sizing: border-box;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1, transparent);
  padding: 6px 12px 8px;
  text-align: left;
}
.dyn-vditor-preview-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.dyn-vditor-preview-title {
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  font-size: 11px;
  line-height: 18px;
  letter-spacing: 0.04em;
}
.dyn-vditor-preview-close {
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  font-size: 14px;
  line-height: 16px;
  padding: 2px 6px;
  border-radius: 6px;
  cursor: pointer;
}
.dyn-vditor-preview-close:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); color: var(--dsw-alias-label-primary); }
.dyn-vditor-preview-body {
  max-height: 200px;
  overflow: auto;
  font-size: 13px;
  line-height: 20px;
}
.dyn-vditor-preview-body .vditor-reset {
  color: var(--dsw-alias-label-primary);
  background: transparent;
  font-size: 13px;
  line-height: 20px;
  overflow-wrap: anywhere;
}
/* Vditor.preview 把 vditor-reset 加在预览元素自己身上，所以下面用元素自身 + 子代选择器。 */
.dyn-vditor-preview-body.vditor-reset {
  color: var(--dsw-alias-label-primary);
  background: transparent;
  font-size: 13px;
  line-height: 20px;
  overflow-wrap: anywhere;
}
.dyn-vditor-preview-body > :first-child { margin-top: 0; }
.dyn-vditor-preview-body > :last-child { margin-bottom: 0; }
.dyn-vditor-preview-body pre { position: relative; }
.dyn-vditor-preview-body pre[data-dyn-lang]::after {
  content: attr(data-dyn-lang);
  position: absolute;
  bottom: 6px;
  right: 8px;
  z-index: 5;
  font-size: 11px;
  line-height: 18px;
  padding: 0 6px;
  border-radius: 6px;
  background: rgba(20, 20, 26, 0.95);
  color: rgba(255, 255, 255, 0.95);
  font-family: var(--ds-font-family-code, monospace);
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.12s;
}
.dyn-vditor-preview-body pre[data-dyn-lang]:hover::after { opacity: 1; }
.dyn-vditor-preview-body pre:hover .dyn-vditor-md-code-copy { opacity: 1; pointer-events: auto; }
/* ---- 按需打开的编辑面板 ---- */
.dyn-vditor-panel {
  position: fixed;
  z-index: 60;
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-sizing: border-box;
  padding: 10px 12px 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 14px;
  background: var(--dsw-alias-bg-layer-1, var(--dsw-specific-input-major));
  box-shadow: var(--dsw-shadow-lv2, 0 12px 32px rgba(0, 0, 0, 0.18));
  overflow: hidden;
}
.dyn-vditor-panel-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex: none;
}
.dyn-vditor-panel-title {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
  flex: none;
}
.dyn-vditor-panel-hint {
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  font-size: 11px;
  line-height: 18px;
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.dyn-vditor-panel-x {
  flex: none;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 16px;
  line-height: 20px;
  padding: 0 6px;
  border-radius: 6px;
  cursor: pointer;
}
.dyn-vditor-panel-x:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); color: var(--dsw-alias-label-primary); }
.dyn-vditor-panel-body {
  flex: 1 1 auto;
  min-height: 180px;
  overflow: auto;
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2, transparent);
}
.dyn-vditor-panel-body .vditor { border: none; background: transparent; }
.dyn-vditor-panel-body .vditor-toolbar { background: transparent; }
.dyn-vditor-panel-body .vditor-content { background: transparent; }
.dyn-vditor-panel-body .vditor-reset { color: var(--dsw-alias-label-primary); }
.dyn-vditor-panel-at {
  flex: none;
  max-height: 168px;
  overflow: auto;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-1));
}
.dyn-vditor-panel-at-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  text-align: left;
  padding: 5px 10px;
  cursor: pointer;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.dyn-vditor-panel-at-item:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); }
.dyn-vditor-panel-at-desc { color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); margin-left: 6px; }
.dyn-vditor-panel-at-empty { color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); font-size: 12px; padding: 6px 10px; }
.dyn-vditor-panel-foot {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
}
.dyn-vditor-panel-tip {
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  font-size: 11px;
  line-height: 18px;
  max-width: 260px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.dyn-vditor-panel-spacer { flex: 1 1 auto; }
.dyn-vditor-panel-ghost {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}
.dyn-vditor-panel-ghost:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12)); }
.dyn-vditor-panel-primary {
  height: 26px;
  padding: 0 14px;
  border: none;
  border-radius: 8px;
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  color: var(--dsw-alias-label-on-brand, #fff);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  cursor: pointer;
}
.dyn-vditor-panel-primary:disabled { opacity: 0.5; cursor: default; }
`
      document.head.appendChild(styleEl)
    }
    ensureStyles()
    ctx.effect(() => () => {
      const el = document.getElementById(STYLE_TAG)
      if (el) el.remove()
    })
    ctx.effect(() => () => {
      document.querySelectorAll('[data-dyn-vditor]').forEach((el) => el.remove())
    })

    const CDN = 'https://unpkg.com/vditor@3.11.3/dist'
    let libPromise = null

    const loadVditor = () => {
      if (libPromise) return libPromise
      libPromise = new Promise((resolve, reject) => {
        try {
          const link = document.createElement('link')
          link.rel = 'stylesheet'
          link.href = CDN + '/index.css'
          link.dataset.dynVditor = 'css'
          document.head.appendChild(link)
          const script = document.createElement('script')
          script.src = CDN + '/index.min.js'
          script.async = true
          script.dataset.dynVditor = 'js'
          script.onload = () => {
            if (typeof window.Vditor === 'function') resolve(true)
            else reject(new Error('Vditor 全局对象缺失'))
          }
          script.onerror = () => reject(new Error('Vditor 脚本加载失败（需要访问 unpkg.com）'))
          document.head.appendChild(script)
        } catch (err) {
          reject(err)
        }
      })
      return libPromise
    }

    const apiFetch = async (path, body) => {
      const res = await fetch('/plugins/vditor' + path, body === undefined ? undefined : {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error('HTTP ' + res.status)
      return res.json()
    }

    const P = {
      paperclip: 'M5.5498 9.75V5H6.9502V9.75C6.9502 10.3299 7.4201 10.7998 8 10.7998C8.5799 10.7998 9.0498 10.3299 9.0498 9.75V4.5C9.0498 2.9536 7.7964 1.7002 6.25 1.7002C4.7036 1.7002 3.4502 2.9536 3.4502 4.5V9.75C3.4502 12.2629 5.4871 14.2998 8 14.2998C10.5129 14.2998 12.5498 12.2629 12.5498 9.75V4H13.9502V9.75C13.9502 13.0361 11.2861 15.7002 8 15.7002C4.71391 15.7002 2.0498 13.0361 2.0498 9.75V4.5C2.04981 2.1804 3.9304 0.299806 6.25 0.299805C8.5696 0.299805 10.4502 2.1804 10.4502 4.5V9.75C10.4502 11.1031 9.3531 12.2002 8 12.2002C6.6469 12.2002 5.5498 11.1031 5.5498 9.75Z',
      fileGlyph: 'M4.75 1.75C4.19772 1.75 3.75 2.19772 3.75 2.75V13.25C3.75 13.8023 4.19772 14.25 4.75 14.25H11.25C11.8023 14.25 12.25 13.8023 12.25 13.25V5.75L8.25 1.75H4.75ZM7.25 2.75V6.5H11V13.25C11 13.3881 10.8881 13.5 10.75 13.5H5.25C5.11193 13.5 5 13.3881 5 13.25V2.75C5 2.61193 5.11193 2.5 5.25 2.5H7.25Z',
      folderGlyph: 'M2.75 3.25C2.19772 3.25 1.75 3.69772 1.75 4.25V11.75C1.75 12.3023 2.19772 12.75 2.75 12.75H13.25C13.8023 12.75 14.25 12.3023 14.25 11.75V5.75C14.25 5.19772 13.8023 4.75 13.25 4.75H8.75L7.75 3.25H2.75Z',
    }
    const iconPath = (d, size, vb) => React.createElement('svg', {
      width: size,
      height: size,
      viewBox: '0 0 ' + (vb === undefined ? size : vb) + ' ' + (vb === undefined ? size : vb),
      fill: 'none',
      xmlns: 'http://www.w3.org/2000/svg',
      'aria-hidden': true,
    }, React.createElement('path', { d, fill: 'currentColor' }))

    // 会话工作区路径：@ 文件搜索要用它。拿不到就是空串，搜索会提示"没有匹配"。
    const sessionCwdOf = (sessionId) => {
      if (sessionId === undefined || sessionId === null) return ''
      try {
        const sessions = ctx.get('sessions')
        if (sessions === undefined || sessions === null || typeof sessions.binding !== 'function') return ''
        const binding = sessions.binding(sessionId)
        const session = binding === undefined || binding === null ? undefined : binding.session
        if (session === undefined || session === null) return ''
        const snap = typeof session.getSnapshot === 'function' ? session.getSnapshot() : session
        return snap !== undefined && snap !== null && typeof snap.cwd === 'string' ? snap.cwd : ''
      } catch (err) {
        return ''
      }
    }

        const SPECIAL_LANGS = ['mermaid', 'echarts', 'mindmap', 'math', 'graphviz', 'abc', 'plantuml', 'wavedrom', 'markmap', 'flowchart', 'smiles']

    const detectDark = () => {
      try {
        const value = getComputedStyle(document.body).getPropertyValue('--dsw-alias-bg-base').trim()
        if (value !== '') {
          const m = /(?:rgba?\(\s*)?(\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(value)
          if (m !== null) {
            return 0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3]) < 140
          }
        }
      } catch (err) { /* 忽略 */ }
      try { if (document.body.hasAttribute('data-ds-dark-theme')) return true } catch (err) { /* 忽略 */ }
      try { return window.matchMedia('(prefers-color-scheme: dark)').matches } catch (err) { return false }
    }
    const useDshIsDark = () => {
      const [dark, setDark] = React.useState(detectDark)
      React.useEffect(() => {
        let tid = null
        const schedule = () => {
          if (tid !== null) return
          tid = window.setTimeout(() => {
            tid = null
            setDark(detectDark())
          }, 80)
        }
        try {
          const observer = new MutationObserver(schedule)
          observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'style'] })
          observer.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'style'] })
          return () => {
            if (tid !== null) { window.clearTimeout(tid); tid = null }
            observer.disconnect()
          }
        } catch (err) {
          return undefined
        }
      }, [])
      return dark
    }

    const sanitizeAndEnhance = (root) => {
      if (!root) return
      try {
        root.querySelectorAll('a').forEach((a) => {
          const href = a.getAttribute('href') || ''
          let safe = null
          try {
            const p = new URL(href).protocol
            if (p === 'http:' || p === 'https:' || p === 'mailto:') safe = href
          } catch (err) { /* 忽略 */ }
          if (safe === null) a.removeAttribute('href')
          else {
            a.setAttribute('target', '_blank')
            a.setAttribute('rel', 'noopener noreferrer')
          }
        })
      } catch (err) { /* 忽略 */ }
      try {
        root.querySelectorAll('img').forEach((img) => {
          const src = img.getAttribute('src') || ''
          let ok = false
          try {
            const p = new URL(src).protocol
            ok = p === 'http:' || p === 'https:'
          } catch (err) { /* 忽略 */ }
          if (!ok) {
            const span = document.createElement('span')
            span.className = 'dyn-vditor-md-image-alt'
            span.textContent = img.getAttribute('alt') || '图片'
            img.replaceWith(span)
          } else {
            img.setAttribute('referrerPolicy', 'no-referrer')
            img.setAttribute('loading', 'lazy')
          }
        })
      } catch (err) { /* 忽略 */ }
      try {
        root.querySelectorAll('pre > code').forEach((code) => {
          const pre = code.parentElement
          if (pre === null || pre.dataset.dynMdCode === '1') return
          const m = /language-([\w+-]+)/.exec(code.className || '')
          if (m !== null && SPECIAL_LANGS.includes(m[1])) return
          pre.dataset.dynMdCode = '1'
          pre.style.position = 'relative'
          if (m !== null) {
            pre.setAttribute('data-dyn-lang', m[1])
          }
          const btn = document.createElement('button')
          btn.type = 'button'
          btn.className = 'dyn-vditor-md-code-copy'
          btn.textContent = '复制'
          btn.addEventListener('click', () => {
            const text = code.textContent || ''
            try {
              if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                navigator.clipboard.writeText(text).then(() => {
                  btn.textContent = '已复制'
                  window.setTimeout(() => { btn.textContent = '复制' }, 1500)
                }).catch(() => {})
              }
            } catch (err) { /* 忽略 */ }
          })
          pre.appendChild(btn)
        })
      } catch (err) { /* 忽略 */ }
    }

    const UserMarkdownNodeView = (props) => {
      const { node, renderMessageImages } = props
      const data = node && node.data ? node.data : null
      const content = data && Array.isArray(data.content) ? data.content : []
      const texts = []
      const images = []
      content.forEach((block) => {
        if (block && block.type === 'text' && typeof block.text === 'string') texts.push(block.text)
        else if (block && block.type === 'image' && block.attachment !== undefined) images.push({ attachment: block.attachment })
      })
      const text = texts.join('')
      const elRef = React.useRef(null)
      const isDark = useDshIsDark()
      const [renderState, setRenderState] = React.useState('pending')
      const [copied, setCopied] = React.useState(false)

      React.useEffect(() => {
        if (elRef.current === null || text === '') { setRenderState(text === '' ? 'ready' : 'pending'); return }
        let cancelled = false
        setRenderState('pending')
        const options = {
          mode: isDark ? 'dark' : 'light',
          hljs: { enable: true, style: 'monokai' },
          markdown: { codeBlockPreview: true, mathBlockPreview: true },
          math: { engine: 'KaTeX', inlineDigit: false, macros: {} },
          after: () => {
            if (cancelled || elRef.current === null) return
            sanitizeAndEnhance(elRef.current)
            setRenderState('ready')
          },
        }
        loadVditor().then(() => {
          if (cancelled || elRef.current === null) return
          try {
            window.Vditor.preview(elRef.current, text, options)
          } catch (err) {
            console.error('[dsh-vditor]', err)
            setRenderState('failed')
          }
        }).catch(() => {
          if (!cancelled) setRenderState('failed')
        })
        return () => { cancelled = true }
      }, [text, isDark])

      React.useEffect(() => {
        if (renderState !== 'ready') return
        const el = elRef.current
        if (el === null) return
        const tid = window.setTimeout(() => {
          sanitizeAndEnhance(el)
        }, 900)
        return () => window.clearTimeout(tid)
      }, [renderState, text])

      React.useEffect(() => {
        if (!copied) return
        const tid = window.setTimeout(() => setCopied(false), 1500)
        return () => window.clearTimeout(tid)
      }, [copied])

      const copyText = () => {
        try {
          if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(text).then(() => setCopied(true)).catch(() => {})
          } else {
            setCopied(true)
          }
        } catch (err) { /* 忽略 */ }
      }

      let time = ''
      try {
        if (data && data.time) time = new Date(data.time).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
      } catch (err) { /* 忽略 */ }

      return React.createElement('div', { className: 'dyn-vditor-user-row', 'data-time-hover-root': true },
        images.length > 0 && typeof renderMessageImages === 'function' && renderMessageImages({ images, align: 'end' }),
        text !== '' && React.createElement('div', { className: 'dyn-vditor-user-bubble' },
          React.createElement('div', { className: 'dyn-vditor-user-md', ref: elRef },
            renderState === 'failed' && React.createElement('span', { className: 'dyn-vditor-user-fallback' }, text),
          ),
        ),
        text !== '' && React.createElement('div', { className: 'dyn-vditor-user-actions' },
          React.createElement('button', { type: 'button', className: 'dyn-vditor-user-copy', title: '复制消息', onClick: copyText }, copied ? '已复制' : '复制'),
          time !== '' && React.createElement('span', { className: 'dyn-vditor-user-time' }, time),
        ),
      )
    }

    const panelStore = createPanelStore()
    const asSessionId = (value) => (value === undefined || value === null ? null : String(value))

    // 工具栏入口：只负责开关面板，不读写草稿。
    const MarkdownButton = (props) => {
      const panel = props.panel
      const sessionId = asSessionId(props.sessionId)
      const state = React.useSyncExternalStore(panel.subscribe, panel.getSnapshot)
      const open = state.open === true && (sessionId === null || state.sessionId === sessionId)
      const t = typeof props.t === 'function' ? props.t : translate
      const label = t('buttonTitle')
      return React.createElement('button', {
        type: 'button',
        className: 'dyn-vditor-panel-btn' + (open ? ' dyn-vditor-panel-btn--active' : ''),
        'aria-pressed': open ? 'true' : 'false',
        'aria-label': label,
        title: label,
        'data-dsh-vditor': 'panel-button',
        onClick: () => panel.togglePanel(sessionId),
      },
        React.createElement(MarkdownMark),
        React.createElement('span', { className: 'dyn-vditor-panel-btn-label' }, 'MD'))
    }

    // 按需打开的编辑面板：宿主输入框仍在，草稿通过 InputActions 双向同步。
    const MarkdownPanel = (props) => {
      const panel = props.panel
      const sessionId = asSessionId(props.sessionId)
      const settings = React.useSyncExternalStore(settingsStore.subscribe, settingsStore.getSnapshot)
      const state = React.useSyncExternalStore(panel.subscribe, panel.getSnapshot)
      const open = state.open === true && (sessionId === null || state.sessionId === sessionId)
      const useInput = props.useInput
      const inputActions = props.inputActions
      const draft = useInput !== undefined ? useInput((snapshot) => snapshot.draft) || '' : ''
      const t = typeof props.t === 'function' ? props.t : translate
      const tRef = React.useRef(t)
      tRef.current = t
      const isDark = useDshIsDark()
      const darkRef = React.useRef(isDark)
      darkRef.current = isDark
      const draftRef = React.useRef(draft)
      draftRef.current = draft
      const actionsRef = React.useRef(inputActions)
      actionsRef.current = inputActions
      // 工作区路径优先取会话列表的实时值（切工作区能跟上），注入值只当兜底。
      const useSessions = props.useSessions
      const injectedCwd = props.cwd === undefined ? '' : props.cwd
      let liveCwd
      if (useSessions !== undefined && sessionId !== null && typeof useSessions === 'function') {
        liveCwd = useSessions((snapshot) => {
          if (snapshot === undefined || snapshot === null || snapshot.byId === undefined) return undefined
          const row = snapshot.byId[sessionId]
          return row === undefined || row === null ? undefined : row.cwd
        })
      }
      const workspace = typeof liveCwd === 'string' && liveCwd !== '' ? liveCwd : injectedCwd
      const cwdRef = React.useRef(workspace)
      cwdRef.current = workspace
      const markerRef = React.useRef(null)
      const bodyRef = React.useRef(null)
      const vditorRef = React.useRef(null)
      const atSeqRef = React.useRef(0)
      const [rect, setRect] = React.useState(null)
      const [atState, setAtState] = React.useState({ loading: false, items: [], dismissed: false })
      const [tip, setTip] = React.useState(null)

      // 位置：贴着输入卡片上沿、与卡片同宽，因此不会盖住左侧工作区。
      React.useLayoutEffect(() => {
        if (!open) return undefined
        const compute = () => {
          const marker = markerRef.current
          const card = marker !== null && typeof marker.closest === 'function' ? marker.closest('[data-composer-card]') : null
          if (card === null) { setRect(null); return }
          const r = card.getBoundingClientRect()
          if (r.width <= 0) { setRect(null); return }
          const maxHeight = Math.max(240, Math.min(560, r.top - 16))
          setRect({
            left: Math.round(r.left),
            width: Math.round(r.width),
            bottom: Math.round(window.innerHeight - r.top + 8),
            maxHeight: Math.round(maxHeight),
          })
        }
        compute()
        window.addEventListener('resize', compute)
        window.addEventListener('scroll', compute, true)
        return () => {
          window.removeEventListener('resize', compute)
          window.removeEventListener('scroll', compute, true)
        }
      }, [open])

      // 面板卸载（换会话、被宿主收回）时顺手关掉，避免下次打开时状态错位。
      React.useEffect(() => () => { panel.closeIfSession(sessionId) }, [panel, sessionId])

      const applyDraft = (next) => {
        if (actionsRef.current !== undefined && actionsRef.current !== null) actionsRef.current.setDraft(next)
        const vditor = vditorRef.current
        if (vditor !== null && typeof vditor.setValue === 'function') vditor.setValue(next)
      }

      const insertMarkdown = (chunk) => {
        const vditor = vditorRef.current
        if (vditor !== null && typeof vditor.insertValue === 'function') {
          vditor.insertValue(chunk)
          return
        }
        const base = String(draftRef.current || '').replace(/\n+$/, '')
        applyDraft(base === '' ? chunk : base + '\n' + chunk)
      }

      const readAsDataURL = (file) => new Promise((resolve, reject) => {
        try {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result)
          reader.onerror = () => reject(new Error('读取文件失败'))
          reader.readAsDataURL(file)
        } catch (err) {
          reject(err)
        }
      })

      const uploadFiles = async (files) => {
        const list = Array.prototype.slice.call(files || [])
        if (list.length === 0) return
        const workspace = cwdRef.current
        if (workspace === '') { setTip(tRef.current('uploadFailed') + '：未找到工作区路径'); return }
        setTip('…')
        let failed = 0
        for (let i = 0; i < list.length; i += 1) {
          try {
            const dataUrl = await readAsDataURL(list[i])
            const m = /^data:([^;]*);base64,(.*)$/.exec(String(dataUrl || ''))
            if (!m) throw new Error('无法读取文件内容')
            const dot = list[i].name.lastIndexOf('.')
            const extRaw = dot > 0 ? list[i].name.slice(dot + 1) : ''
            const ext = /^[a-z0-9]{1,8}$/i.test(extRaw) ? extRaw.toLowerCase() : 'png'
            const name = 'img-' + Date.now() + '-' + i + '.' + ext
            const res = await apiFetch('/save-upload', { workspace, name, base64: m[2] })
            if (!res || res.ok !== true) throw new Error(res && res.error ? res.error : '保存失败')
            const absolute = res.absolute || String(res.relative || name)
            insertMarkdown('![](' + absolute + ')\n')
          } catch (err) {
            failed += 1
            console.error('[dsh-vditor]', err)
          }
        }
        setTip(failed === 0 ? '已插入图片' : tRef.current('uploadFailed'))
      }

      const pickFiles = async () => {
        setTip(tRef.current('pickWorking'))
        try {
          const res = await apiFetch('/pick-files', { workspace: cwdRef.current })
          if (!res || res.ok !== true) throw new Error(res && res.error ? res.error : tRef.current('pickFailed'))
          const files = Array.isArray(res.files) ? res.files.filter((p) => typeof p === 'string' && p !== '') : []
          if (files.length === 0) { setTip(null); return }
          files.forEach((p) => insertMarkdown('`' + p + '`\n'))
          setTip('已插入 ' + files.length + ' 个路径')
        } catch (err) {
          console.error('[dsh-vditor]', err)
          setTip(tRef.current('pickFailed'))
        }
      }

      // Vditor 实例的生命周期与面板开关一致：打开即建，关闭即毁。
      React.useEffect(() => {
        if (!open) return undefined
        let cancelled = false
        loadVditor().then(() => {
          if (cancelled || bodyRef.current === null) return
          try {
            const vditor = new window.Vditor(bodyRef.current, {
              mode: 'ir',
              // 主题在打开面板时确定；切换亮/暗色后重新打开即可（面板通常只开几秒）。
              theme: darkRef.current ? 'dark' : 'classic',
              cache: { enable: false },
              placeholder: tRef.current('panelPlaceholder'),
              toolbar: ['headings', 'bold', 'italic', 'strike', '|', 'list', 'ordered-list', 'check', '|', 'quote', 'code', 'inline-code', '|', 'link', 'table', '|', 'upload', '|', 'undo', 'redo'],
              counter: { enable: false },
              preview: {
                hljs: { enable: true, style: 'monokai' },
                markdown: { codeBlockPreview: true, mathBlockPreview: true },
                math: { engine: 'KaTeX', inlineDigit: false, macros: {} },
              },
              upload: { handler: (files) => { uploadFiles(files) } },
              input: (value) => {
                setAtState((prev) => (prev.dismissed ? { ...prev, dismissed: false } : prev))
                if (actionsRef.current !== undefined && actionsRef.current !== null) actionsRef.current.setDraft(value)
              },
            })
            vditorRef.current = vditor
            vditor.setValue(draftRef.current || '')
            try { vditor.focus() } catch (err) { /* 忽略 */ }
          } catch (err) {
            console.error('[dsh-vditor]', err)
            setTip(tRef.current('vditorFailed'))
          }
        }).catch((err) => {
          console.error('[dsh-vditor]', err)
          if (!cancelled) setTip(tRef.current('vditorFailed'))
        })
        return () => {
          cancelled = true
          if (vditorRef.current !== null) {
            try { vditorRef.current.destroy() } catch (err) { /* 忽略 */ }
            vditorRef.current = null
          }
        }
      }, [open])

      // 外部改了草稿（例如在原生输入框里打字、quill 采纳建议）时同步进面板。
      React.useEffect(() => {
        if (!open) return
        const vditor = vditorRef.current
        if (vditor === null || typeof vditor.getValue !== 'function') return
        const current = String(vditor.getValue() || '').replace(/\n+$/, '')
        const next = String(draftRef.current || '').replace(/\n+$/, '')
        if (current !== next) vditor.setValue(draftRef.current || '')
      }, [open, draft])

      const trimmedDraft = String(draft || '').replace(/\n+$/, '')
      const draftLines = trimmedDraft.split('\n')
      const lastLine = draftLines.length > 0 ? draftLines[draftLines.length - 1] : ''
      const atMatch = /@([^\s@]*)$/.exec(lastLine)
      const atActive = open && atMatch !== null && atState.dismissed !== true
      const atQuery = atMatch !== null ? atMatch[1] : ''

      React.useEffect(() => {
        if (!atActive) {
          setAtState((prev) => (prev.items.length === 0 && prev.loading === false ? prev : { ...prev, items: [], loading: false }))
          return undefined
        }
        const seq = atSeqRef.current + 1
        atSeqRef.current = seq
        setAtState((prev) => ({ ...prev, loading: true }))
        const tid = window.setTimeout(async () => {
          try {
            const res = await apiFetch('/atfile-search?query=' + encodeURIComponent(atQuery) + '&workspace=' + encodeURIComponent(cwdRef.current))
            if (seq !== atSeqRef.current) return
            const items = res && res.ok === true && Array.isArray(res.items) ? res.items.slice(0, 8) : []
            setAtState((prev) => ({ ...prev, loading: false, items }))
          } catch (err) {
            if (seq !== atSeqRef.current) return
            setAtState((prev) => ({ ...prev, loading: false, items: [] }))
          }
        }, 220)
        return () => window.clearTimeout(tid)
      }, [atActive, atQuery])

      const pickAtItem = (item) => {
        const next = trimmedDraft.replace(/@([^\s@]*)$/, '@' + String(item.path)) + '\n'
        applyDraft(next)
        setAtState((prev) => ({ ...prev, items: [], dismissed: true }))
      }

      const closePanel = () => { panel.closePanel() }

      const submitFromPanel = () => {
        if (actionsRef.current === undefined || actionsRef.current === null) { closePanel(); return }
        const text = String(draftRef.current || '').replace(/\n+$/, '')
        if (text.trim() === '') { closePanel(); return }
        actionsRef.current.setDraft(text)
        actionsRef.current.submit()
        closePanel()
      }

      const onKeyDownCapture = (event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          closePanel()
          return
        }
        if (event.key === 'Enter' && (event.ctrlKey === true || event.metaKey === true)) {
          event.preventDefault()
          event.stopPropagation()
          if (settings.submitOnCtrlEnter === true) submitFromPanel()
          else closePanel()
        }
      }

      if (!open) return null

      const head = React.createElement('div', { className: 'dyn-vditor-panel-head' },
        React.createElement('span', { className: 'dyn-vditor-panel-title' }, t('panelTitle')),
        React.createElement('span', { className: 'dyn-vditor-panel-hint' }, t('panelHint')),
        React.createElement('button', {
          type: 'button',
          className: 'dyn-vditor-panel-x',
          title: t('panelClose'),
          'aria-label': t('panelClose'),
          onClick: closePanel,
        }, '×'))

      const body = React.createElement('div', {
        className: 'dyn-vditor-panel-body',
        ref: bodyRef,
        'data-dsh-vditor': 'panel-editor',
      })

      const atMenu = atActive
        ? React.createElement('div', { className: 'dyn-vditor-panel-at', 'data-dsh-vditor': 'at-menu' },
          atState.loading
            ? React.createElement('div', { className: 'dyn-vditor-panel-at-empty' }, t('atLoading'))
            : atState.items.length === 0
              ? React.createElement('div', { className: 'dyn-vditor-panel-at-empty' }, t('atEmpty'))
              : atState.items.map((item, index) => React.createElement('button', {
                type: 'button',
                key: String(item.path) + '-' + index,
                className: 'dyn-vditor-panel-at-item',
                title: String(item.path),
                onClick: () => pickAtItem(item),
              },
                iconPath(item.kind === 'dir' ? P.folderGlyph : P.fileGlyph, 13, 16),
                React.createElement('span', null, String(item.name || item.path)),
                React.createElement('span', { className: 'dyn-vditor-panel-at-desc' }, String(item.relative || '')))))
        : null

      const foot = React.createElement('div', { className: 'dyn-vditor-panel-foot' },
        React.createElement('button', {
          type: 'button',
          className: 'dyn-vditor-panel-ghost',
          title: t('panelAttach'),
          onClick: pickFiles,
        }, iconPath(P.paperclip, 13, 16), React.createElement('span', null, t('panelAttach'))),
        tip !== null ? React.createElement('span', { className: 'dyn-vditor-panel-tip' }, tip) : null,
        React.createElement('span', { className: 'dyn-vditor-panel-spacer' }),
        React.createElement('button', { type: 'button', className: 'dyn-vditor-panel-ghost', onClick: closePanel }, t('panelDone')),
        React.createElement('button', {
          type: 'button',
          className: 'dyn-vditor-panel-primary',
          disabled: trimmedDraft.trim() === '',
          onClick: submitFromPanel,
        }, t('panelSend')))

      const style = rect === null
        ? { left: '50%', transform: 'translateX(-50%)', bottom: '96px', width: 'min(780px, calc(100vw - 48px))', maxHeight: '60vh' }
        : { left: rect.left + 'px', width: rect.width + 'px', bottom: rect.bottom + 'px', maxHeight: rect.maxHeight + 'px' }

      const panelNode = React.createElement('div', {
        className: 'dyn-vditor-panel',
        'data-dsh-vditor': 'panel',
        style: style,
        onKeyDownCapture: onKeyDownCapture,
      }, head, body, atMenu, foot)

      return React.createElement(React.Fragment, null,
        React.createElement('span', {
          ref: markerRef,
          style: { display: 'none' },
          'data-dsh-vditor': 'panel-anchor',
        }),
        createPortal !== null ? createPortal(panelNode, document.body) : panelNode)
    }

    // 输入框下方的即时预览：只读，用 Vditor 的 preview 渲染，不参与提交。
    const MarkdownPreview = (props) => {
      const settings = React.useSyncExternalStore(settingsStore.subscribe, settingsStore.getSnapshot)
      const useInput = props.useInput
      const draft = useInput !== undefined ? useInput((snapshot) => snapshot.draft) || '' : ''
      const text = String(draft).trim() === '' ? '' : String(draft)
      const t = typeof props.t === 'function' ? props.t : translate
      const isDark = useDshIsDark()
      const elRef = React.useRef(null)
      const [renderState, setRenderState] = React.useState('idle')
      const visible = settings.preview === true && text !== ''

      React.useEffect(() => {
        if (!visible) { setRenderState('idle'); return undefined }
        let cancelled = false
        setRenderState('pending')
        const tid = window.setTimeout(() => {
          if (cancelled || elRef.current === null) return
          loadVditor().then(() => {
            if (cancelled || elRef.current === null) return
            try {
              window.Vditor.preview(elRef.current, text, {
                mode: isDark ? 'dark' : 'light',
                hljs: { enable: true, style: 'monokai' },
                markdown: { codeBlockPreview: true, mathBlockPreview: true },
                math: { engine: 'KaTeX', inlineDigit: false, macros: {} },
                after: () => {
                  if (cancelled || elRef.current === null) return
                  sanitizeAndEnhance(elRef.current)
                  setRenderState('ready')
                },
              })
            } catch (err) {
              console.error('[dsh-vditor]', err)
              if (!cancelled) setRenderState('failed')
            }
          }).catch((err) => {
            console.error('[dsh-vditor]', err)
            if (!cancelled) setRenderState('failed')
          })
        }, 180)
        return () => { cancelled = true; window.clearTimeout(tid) }
      }, [visible, text, isDark])

      if (!visible) return null

      // Vditor.preview 每渲染一次都会往元素上挂一个 click 监听，同一元素反复渲染会累积；
      // 用内容指纹做 key，让每次重渲换一个新节点，旧节点连同监听一起被回收。
      let fingerprint = 0
      for (let i = 0; i < text.length; i += 1) fingerprint = (fingerprint * 31 + text.charCodeAt(i)) % 2147483647

      return React.createElement('div', {
        className: 'dyn-vditor-preview',
        'data-dsh-vditor': 'preview',
      },
        React.createElement('div', { className: 'dyn-vditor-preview-head' },
          React.createElement('span', { className: 'dyn-vditor-preview-title' }, t('previewTitle')),
          React.createElement('button', {
            type: 'button',
            className: 'dyn-vditor-preview-close',
            title: t('previewClose'),
            'aria-label': t('previewClose'),
            onClick: () => { settingsStore.update({ preview: false }) },
          }, '×')),
        React.createElement('div', {
          key: text.length + '-' + fingerprint,
          className: 'dyn-vditor-preview-body dyn-vditor-user-md',
          ref: elRef,
        },
          renderState === 'failed' && React.createElement('span', { className: 'dyn-vditor-user-fallback' }, text)),
      )
    }

    // 工具栏入口：宿主把 conversation.input.left 渲染在工具行左侧，紧邻权限/Plan。
    slots.inject('conversation.input.left', () => slots.register({
      name: 'conversation.input.left',
      id: 'dsh-vditor',
      order: 40,
      locale: SETTINGS_NS,
      inject: (sessionId) => ({ panel: panelStore, sessionId: asSessionId(sessionId) }),
    }, MarkdownButton))

    // 面板本体：浮层挂在输入卡片里，内容 portal 到 body，避免被卡片裁掉。
    slots.inject('conversation.input.overlay', () => slots.register({
      name: 'conversation.input.overlay',
      id: 'dsh-vditor',
      order: 40,
      locale: SETTINGS_NS,
      inject: (sessionId) => ({
        panel: panelStore,
        sessionId: asSessionId(sessionId),
        cwd: sessionCwdOf(sessionId),
      }),
    }, MarkdownPanel))

    // 输入框下方的预览条：宿主自带的状态胶囊也是这个槽，排在它们后面。
    slots.inject('conversation.composer.dock', () => slots.register({
      name: 'conversation.composer.dock',
      id: 'dsh-vditor-preview',
      order: 30,
      locale: SETTINGS_NS,
    }, MarkdownPreview))

    // 用户消息的 Markdown 渲染与输入框无关，保持原样。
    slots.inject('conversation.chat.node', function* () {
      yield slots.register({ name: 'conversation.chat.node', key: 'user', priority: -10 }, UserMarkdownNodeView)
      yield slots.register({ name: 'conversation.chat.node', key: 'steering', priority: -10 }, UserMarkdownNodeView)
    })

    // DSH 设置里的一栏。order 50：排在原生各栏与本机第三方各栏之后。
    slots.inject('settings.section', () => slots.register({
      name: 'settings.section',
      id: 'dsh-vditor',
      order: SETTINGS_SECTION_ORDER,
      label: () => translate('nav'),
      locale: SETTINGS_NS,
      inject: () => ({ settings: settingsStore }),
    }, VditorSettings))

    slots.inject('settings.section.icon', () => slots.register({
      name: 'settings.section.icon',
      id: 'dsh-vditor',
      order: SETTINGS_SECTION_ORDER,
      locale: SETTINGS_NS,
    }, VditorSettingsIcon))
  }

  n.apply = apply
  // locale 不放进必需注入：拿不到时用内置中文文案兜底。sessions 只用于 @ 搜索的 cwd，
  // 读不到就退化成"没有匹配"。
  n.inject = ['slots']
  n.__test = {
    DEFAULT_SETTINGS,
    SETTINGS_KEY,
    SETTINGS_SECTION_ORDER,
    normalizeSettings,
    createSettingsStore,
    createPanelStore,
    LOCALE_ZH,
    LOCALE_EN,
  }
  return t.exports
} });
