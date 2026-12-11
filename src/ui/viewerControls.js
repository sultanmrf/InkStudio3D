export function createViewerControls({ mount, onView, onZoom, onToggleDebug }) {
  mount.innerHTML = `
    <p class="viewer-hint">برای چرخش بکشید · برای بزرگنمایی چرخ ماوس یا دو انگشت · برای انتخاب ناحیه ضربه بزنید</p>
    <div class="viewer-toolbar" role="group" aria-label="ابزارهای نمای سهبعدی">
      <button class="control-button" type="button" data-view="front" aria-label="نمای جلو" disabled>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 3.5c4.6 0 8.1 3.6 9.5 8.5-1.4 4.9-4.9 8.5-9.5 8.5S3.9 16.9 2.5 12C3.9 7.1 7.4 3.5 12 3.5Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <span>جلو</span>
      </button>
      <button class="control-button" type="button" data-view="back" aria-label="نمای پشت" disabled>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4.5 8.5a8 8 0 1 1-1 6" />
          <path d="M3 4.5v4.5h4.5" />
        </svg>
        <span>پشت</span>
      </button>
      <button class="control-button" type="button" data-view="reset" aria-label="بازنشانی دوربین" disabled>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 11a8 8 0 1 1 2.3 6" />
          <path d="M4 6v5h5" />
        </svg>
        <span>بازنشانی</span>
      </button>
      <span class="toolbar-divider" aria-hidden="true"></span>
      <button class="control-button icon-only" type="button" data-zoom="in" aria-label="بزرگنمایی" disabled>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </svg>
      </button>
      <button class="control-button icon-only" type="button" data-zoom="out" aria-label="کوچکنمایی" disabled>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <path d="M5 12h14" />
        </svg>
      </button>
      <span class="toolbar-divider" aria-hidden="true"></span>
      <button class="control-button icon-only debug-button" type="button" data-debug="regions" aria-label="نمایش جعبههای انتخاب" aria-pressed="false" title="نمایش جعبههای انتخاب (D)" disabled>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
          <path d="m4 7.5 8 4.5 8-4.5" />
          <path d="M12 12v9" />
        </svg>
      </button>
    </div>
  `;

  const buttons = [...mount.querySelectorAll('[data-view], [data-zoom], [data-debug]')];
  const debugButton = mount.querySelector('[data-debug="regions"]');
  const hint = mount.querySelector('.viewer-hint');
  const defaultHint = hint.textContent;
  let enabled = false;

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      if (button.dataset.view) onView?.(button.dataset.view);
      if (button.dataset.zoom) onZoom?.(button.dataset.zoom);
      if (button.dataset.debug) onToggleDebug?.();
    });
  });

  return {
    setEnabled(value) {
      enabled = value;
      buttons.forEach((button) => {
        button.disabled = !enabled;
      });
    },
    setPreviewMode(active) {
      mount.classList.toggle('is-preview', active);
      hint.textContent = active
        ? 'پیشنمایش نهایی · برای چرخش مدل بکشید · برای بزرگنمایی چرخ ماوس یا دو انگشت'
        : defaultHint;
      debugButton.disabled = !enabled || active;
    },
    setDebugActive(active) {
      debugButton.classList.toggle('is-active', active);
      debugButton.setAttribute('aria-pressed', String(active));
    },
  };
}
