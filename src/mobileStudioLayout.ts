import './mobileStudio.css';

export function initMobileStudioLayout(): void {
  if (typeof window === 'undefined') return;

  const applyMobileClasses = () => {
    const root = document.getElementById('root');
    if (!root) return;

    // 1. Tag Top Navbar
    const navCandidates = root.querySelectorAll<HTMLElement>('header, nav, div');
    for (const el of Array.from(navCandidates)) {
      const txt = el.textContent || '';
      const rect = el.getBoundingClientRect();
      if (
        rect.height > 36 &&
        rect.height < 110 &&
        rect.top < 40 &&
        txt.includes('MarkSecure') &&
        txt.includes('Studio')
      ) {
        el.classList.add('ms-navbar');
        break;
      }
    }

    // 2. Locate Studio Split Panes (WatermarkCanvas + ControlPanel)
    let studioRow: HTMLElement | null = null;
    let canvasCol: HTMLElement | null = null;
    let inspectorCol: HTMLElement | null = null;

    const allElements = root.querySelectorAll<HTMLElement>('div, aside, section, main');
    for (const el of Array.from(allElements)) {
      const buttons = Array.from(el.querySelectorAll(':scope > button, :scope > div > button'));
      const labels = buttons.map((b) => (b.textContent || '').trim());
      const hasInspectorTabs =
        labels.some((l) => l.includes('Text')) &&
        labels.some((l) => l.includes('Logo')) &&
        labels.some((l) => l.includes('Layout')) &&
        labels.some((l) => l.includes('Forensics'));

      if (hasInspectorTabs) {
        el.classList.add('ms-inspector-tabs');
        let curr: HTMLElement | null = el;
        while (curr && curr.parentElement && curr.parentElement !== root) {
          const parent: HTMLElement = curr.parentElement;
          const paneChildren = Array.from(parent.children).filter(
            (c) =>
              c instanceof HTMLElement &&
              c.id !== 'ms-android-dock' &&
              !(c.textContent || '').trim().startsWith('Feedback')
          ) as HTMLElement[];

          if (paneChildren.length >= 2 && paneChildren.includes(curr)) {
            const firstPane = paneChildren[0];
            if (firstPane !== curr) {
              studioRow = parent;
              canvasCol = firstPane;
              inspectorCol = curr;
              break;
            }
          }
          curr = parent;
        }
        if (studioRow) break;
      }
    }

    const dock = document.getElementById('ms-android-dock');

    if (studioRow && canvasCol && inspectorCol) {
      studioRow.classList.add('ms-studio-row');
      canvasCol.classList.add('ms-canvas-col');
      inspectorCol.classList.add('ms-inspector-col');

      let anc: HTMLElement | null = studioRow.parentElement;
      while (anc && anc !== document.body) {
        anc.classList.add('ms-app-shell');
        anc = anc.parentElement;
      }
      dock?.classList.remove('ms-hidden');
    } else {
      dock?.classList.add('ms-hidden');
    }

    // 3. Move Floating Feedback Button Out of the Way
    const allButtons = root.querySelectorAll<HTMLElement>('button');
    for (const btn of Array.from(allButtons)) {
      if ((btn.textContent || '').trim() === 'Feedback') {
        const target =
          window.getComputedStyle(btn).position === 'fixed' ? btn : btn.parentElement;
        target?.classList.add('ms-feedback-btn');
      }
    }
  };

  const mountDock = () => {
    if (document.getElementById('ms-android-dock')) return;
    if (!document.body.getAttribute('data-ms-mode')) {
      document.body.setAttribute('data-ms-mode', 'split');
    }

    const dock = document.createElement('div');
    dock.id = 'ms-android-dock';
    dock.innerHTML = `
      <button type="button" data-mode="canvas">🖼️ Canvas</button>
      <button type="button" data-mode="split" class="active">⚡ Split</button>
      <button type="button" data-mode="inspector">🎛️ Controls</button>
    `;

    dock.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest('button[data-mode]');
      if (!btn) return;
      const mode = btn.getAttribute('data-mode') || 'split';
      document.body.setAttribute('data-ms-mode', mode);
      dock.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      applyMobileClasses();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.body.appendChild(dock);
  };

  const start = () => {
    mountDock();
    applyMobileClasses();
    new MutationObserver(applyMobileClasses).observe(document.body, {
      childList: true,
      subtree: true,
    });
    window.addEventListener('resize', applyMobileClasses);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
}