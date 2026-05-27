import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';
import mermaid from 'mermaid';
import 'highlight.js/styles/github-dark.css';

const sample = `# Markdown/Mermaid Quick Viewer

复制任意 Markdown 或 Mermaid 文本后：

- 点击悬浮窗的“渲染”
- 或按 Ctrl+Shift+M

\`\`\`mermaid
flowchart TD
    A[复制 Markdown 或 Mermaid] --> B[点击渲染]
    B --> C[全屏半透明遮罩]
    C --> D[查看渲染内容]
\`\`\`
`;

const mermaidDiagramTypes =
  '(flowchart|graph|sequenceDiagram|classDiagram|stateDiagram|stateDiagram-v2|erDiagram|gantt|pie|mindmap|timeline|journey|gitGraph|quadrantChart|requirementDiagram|C4Context|C4Container|C4Component|C4Dynamic|sankey-beta|xychart-beta|block-beta|packet-beta|architecture-beta)';
const mermaidStartPattern = new RegExp(`^${mermaidDiagramTypes}\\b`);
const looseMermaidStartPattern = new RegExp(`^\\s*${mermaidDiagramTypes}\\b`);
const markdownBoundaryPattern = /^\s{0,3}(#{1,6}\s|[-*+]\s|\d+\.\s|>\s|```)/;

const uiOpacityLevels = [1, 0.9, 0.8, 0.65, 0.5] as const;

function readStoredOverlayOpacity() {
  try {
    const stored = Number(window.localStorage.getItem('quick-viewer-ui-opacity'));
    return uiOpacityLevels.find((value) => Math.abs(value - stored) < 0.01) || 0.9;
  } catch {
    return 0.9;
  }
}

function looksLikePureMermaid(value: string) {
  const trimmed = value.trim();
  return !trimmed.includes('```') && mermaidStartPattern.test(trimmed);
}

function stripSharedIndent(lines: string[]) {
  const indents = lines
    .filter((line) => line.trim())
    .map((line) => line.match(/^\s*/)?.[0].length || 0);
  const sharedIndent = indents.length ? Math.min(...indents) : 0;

  return sharedIndent > 0 ? lines.map((line) => line.slice(Math.min(sharedIndent, line.length))) : lines;
}

function fenceLooseMermaidBlocks(value: string) {
  const lines = value.replace(/\r\n?/g, '\n').split('\n');
  const output: string[] = [];
  let inFence = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      output.push(line);
      continue;
    }

    if (inFence || !looseMermaidStartPattern.test(line)) {
      output.push(line);
      continue;
    }

    let end = i;
    while (end < lines.length) {
      const current = lines[end];
      if (end > i && current.trim() && markdownBoundaryPattern.test(current)) {
        break;
      }
      end++;
    }

    const mermaidLines = stripSharedIndent(lines.slice(i, end));
    while (mermaidLines.length && !mermaidLines[mermaidLines.length - 1].trim()) {
      mermaidLines.pop();
    }
    output.push('```mermaid', ...mermaidLines, '```');
    i = end - 1;
  }

  return output.join('\n');
}

function normalizeInput(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return sample;
  }

  if (looksLikePureMermaid(trimmed)) {
    return `\`\`\`mermaid\n${trimmed}\n\`\`\``;
  }

  return fenceLooseMermaidBlocks(value);
}

function createMarkdownRenderer() {
  return new MarkdownIt({
    html: false,
    linkify: true,
    typographer: true,
    highlight(code, lang) {
      if (lang && hljs.getLanguage(lang) && lang !== 'mermaid') {
        try {
          return `<pre class="hljs"><code>${hljs.highlight(code, { language: lang }).value}</code></pre>`;
        } catch {
          return '';
        }
      }

      return '';
    },
  });
}

function App() {
  const [source, setSource] = useState(sample);
  const [mode, setMode] = useState<QuickViewerMode>('bubble');
  const [overlayOpacity, setOverlayOpacity] = useState(readStoredOverlayOpacity);
  const [previewZoom, setPreviewZoom] = useState(1);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const renderRunRef = useRef(0);
  const sourceRef = useRef(source);
  const markdownRenderer = useMemo(createMarkdownRenderer, []);
  const overlayPercent = Math.round(overlayOpacity * 100);
  const previewZoomPercent = Math.round(previewZoom * 100);

  useEffect(() => {
    sourceRef.current = source;
  }, [source]);

  const renderPreview = useCallback(
    async (nextSource = sourceRef.current) => {
      if (!previewRef.current) {
        return;
      }

      const renderRun = ++renderRunRef.current;
      const normalized = normalizeInput(nextSource);
      previewRef.current.innerHTML = markdownRenderer.render(normalized);

      const blocks = Array.from(previewRef.current.querySelectorAll('pre code.language-mermaid'));
      let index = 0;
      for (const block of blocks) {
        const code = block.textContent || '';
        const shell = document.createElement('div');
        shell.className = 'mermaid-shell';

        try {
          const id = `mermaid-${renderRun}-${Date.now()}-${index++}`;
          const result = await mermaid.render(id, code);
          if (renderRun !== renderRunRef.current) {
            return;
          }
          shell.innerHTML = result.svg;

          const svg = shell.querySelector('svg');
          if (svg) {
            svg.removeAttribute('height');
            svg.removeAttribute('width');
            svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
          }
        } catch (error) {
          shell.classList.add('mermaid-error');
          shell.textContent = error instanceof Error ? error.message : String(error);
        }

        block.closest('pre')?.replaceWith(shell);
      }
    },
    [markdownRenderer],
  );

  const openOverlayWithClipboard = useCallback(async () => {
    const text = await window.quickViewer?.readClipboard();
    const nextSource = text && text.trim() ? text : sourceRef.current;

    setSource(nextSource);

    const nextMode = await window.quickViewer?.setViewMode('panel');
    setMode(nextMode || 'panel');

    requestAnimationFrame(() => {
      void renderPreview(nextSource);
    });
  }, [renderPreview]);

  const closeOverlay = useCallback(async () => {
    const nextMode = await window.quickViewer?.setViewMode('bubble');
    setMode(nextMode || 'bubble');
  }, []);

  const quitApp = useCallback(async () => {
    await window.quickViewer?.quitApp();
  }, []);

  const hideToTray = useCallback(async () => {
    await window.quickViewer?.hideWindow();
  }, []);

  const cycleOverlayOpacity = useCallback(() => {
    setOverlayOpacity((current) => {
      const index = uiOpacityLevels.findIndex((value) => Math.abs(value - current) < 0.01);
      return uiOpacityLevels[(index + 1) % uiOpacityLevels.length] || uiOpacityLevels[0];
    });
  }, []);

  const changePreviewZoom = useCallback((delta: number) => {
    setPreviewZoom((current) => Math.max(0.35, Math.min(3, Math.round((current + delta) * 20) / 20)));
  }, []);

  const resetPreviewZoom = useCallback(() => {
    setPreviewZoom(1);
  }, []);

  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'dark',
    });
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('quick-viewer-ui-opacity', String(overlayOpacity));
    } catch {
      // ignore storage failures
    }
  }, [overlayOpacity]);

  useEffect(() => {
    void window.quickViewer?.getViewMode().then((nextMode) => setMode(nextMode || 'bubble'));

    const removeModeListener = window.quickViewer?.onViewMode((nextMode) => {
      setMode(nextMode);
      if (nextMode === 'panel') {
        requestAnimationFrame(() => {
          void renderPreview();
        });
      }
    });

    const removeClipboardListener = window.quickViewer?.onClipboardPreview((text) => {
      const nextSource = text && text.trim() ? text : sourceRef.current;
      setSource(nextSource);

      requestAnimationFrame(() => {
        void renderPreview(nextSource);
      });
    });

    return () => {
      removeModeListener?.();
      removeClipboardListener?.();
    };
  }, [renderPreview]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && mode === 'panel') {
        event.preventDefault();
        void closeOverlay();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeOverlay, mode]);

  if (mode === 'bubble') {
    return (
      <div className="floating-bar" style={{ opacity: overlayOpacity }}>
        <span className="product-mark" aria-hidden="true">
          <svg viewBox="0 0 32 32">
            <path d="M8 10v12" />
            <path d="M8 10l8 8 8-8" />
            <path d="M24 10v12" />
          </svg>
        </span>
        <div className="command-actions">
          <button className="render-button" type="button" onClick={() => void openOverlayWithClipboard()}>
            预览
          </button>
          <button
            className="opacity-button"
            type="button"
            title={`当前透明度 ${overlayPercent}%`}
            onClick={() => cycleOverlayOpacity()}
          >
            透 {overlayPercent}%
          </button>
          <button
            className="hide-button"
            type="button"
            title="隐藏到桌面状态栏"
            aria-label="隐藏到桌面状态栏"
            onClick={() => void hideToTray()}
          >
            <svg className="hide-icon" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M11.5 4.5 7 9l4.5 4.5" />
              <path d="M14 3.8v10.4" />
            </svg>
          </button>
          <button className="quiet-button" type="button" onClick={() => void quitApp()}>
            退出
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="overlay"
      style={{
        background: `radial-gradient(circle at top, rgba(191, 255, 245, ${
          overlayOpacity * 0.18
        }), transparent 36%), rgba(0, 0, 0, ${overlayOpacity * 0.72})`,
      }}
      onMouseDown={() => void closeOverlay()}
    >
      <button
        className="close-overlay-button"
        type="button"
        onMouseDown={(event) => event.stopPropagation()}
        onClick={() => void closeOverlay()}
      >
        关闭
      </button>
      <button
        className="opacity-overlay-button"
        type="button"
        onMouseDown={(event) => event.stopPropagation()}
        onClick={() => cycleOverlayOpacity()}
      >
        透明度 {overlayPercent}%
      </button>
      <div className="zoom-controls" onMouseDown={(event) => event.stopPropagation()}>
        <button type="button" onClick={() => changePreviewZoom(-0.1)} aria-label="缩小预览">
          -
        </button>
        <button type="button" onClick={() => resetPreviewZoom()} title="重置缩放">
          {previewZoomPercent}%
        </button>
        <button type="button" onClick={() => changePreviewZoom(0.1)} aria-label="放大预览">
          +
        </button>
      </div>
      <div
        className="viewer"
        style={{ background: `rgba(13, 17, 23, ${Math.min(0.94, 0.62 + overlayOpacity * 0.28)})` }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <main
          className="viewer-body"
          onWheel={(event) => {
            if (!event.ctrlKey) {
              return;
            }
            event.preventDefault();
            changePreviewZoom(event.deltaY > 0 ? -0.1 : 0.1);
          }}
        >
          <article
            ref={previewRef}
            className="markdown-body preview"
            style={{ zoom: previewZoom } as CSSProperties}
          />
        </main>
        <div className="resize-hint" aria-hidden="true">
          拖右下角调整大小
        </div>
      </div>
    </div>
  );
}

export default App;
