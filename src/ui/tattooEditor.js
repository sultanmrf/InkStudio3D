import { BODY_REGIONS } from '../data/bodyRegions.js';
import { getTattooCategoryLabel, getTattooDesign } from '../data/tattoos.js';

export function createTattooEditor({
  mount,
  onSelectTattoo,
  onMove,
  onResize,
  onRotate,
  onOpacity,
  onDelete,
}) {
  mount.innerHTML = `
    <div class="section-head">
      <h2 id="editor-title" class="section-title">
        <span class="section-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 20c2.5-6.5 9-13 15-16-1 6-5.5 13-12 16l-3 1Z" />
            <path d="M8 17c3-4.5 6-7.5 10-10" />
          </svg>
        </span>
        ویرایشگر تتو
      </h2>
      <span class="status-badge" data-editor-badge>غیرفعال</span>
    </div>
    <p class="section-copy">تتوی نصبشده را انتخاب کنید تا جای، اندازه، چرخش و شفافیت آن را تنظیم کنید.</p>

    <div class="editor-empty" data-editor-empty>
      <span class="editor-empty-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 3.5c4.6 0 8.1 3.6 9.5 8.5-1.4 4.9-4.9 8.5-9.5 8.5S3.9 16.9 2.5 12C3.9 7.1 7.4 3.5 12 3.5Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      </span>
      <span>هنوز تتویی نصب نشده است.</span>
    </div>

    <div class="editor-body hidden" data-editor-body>
      <div class="editor-summary" data-editor-summary>
        <img class="editor-thumbnail" data-editor-thumbnail alt="" />
        <div class="editor-summary-copy">
          <strong class="editor-design-name" data-editor-name></strong>
          <span class="editor-design-meta" data-editor-meta></span>
        </div>
      </div>

      <div class="placed-list-block">
        <span class="control-label">تتوهای نصبشده</span>
        <div class="placed-list" data-placed-list></div>
      </div>

      <div class="editor-controls">
        <div class="control-block">
          <span class="control-label">جابهجایی روی سطح</span>
          <div class="move-pad" role="group" aria-label="جابهجایی تتو">
            <button class="editor-button move-up" type="button" data-move="up" aria-label="بالا" title="بالا">↑</button>
            <button class="editor-button move-left" type="button" data-move="left" aria-label="چپ" title="چپ">←</button>
            <button class="editor-button move-right" type="button" data-move="right" aria-label="راست" title="راست">→</button>
            <button class="editor-button move-down" type="button" data-move="down" aria-label="پایین" title="پایین">↓</button>
          </div>
        </div>

        <div class="control-block">
          <span class="control-label">اندازه و چرخش</span>
          <div class="editor-button-row">
            <button class="editor-button" type="button" data-resize="out" aria-label="کوچکتر" title="کوچکتر">− اندازه</button>
            <button class="editor-button" type="button" data-resize="in" aria-label="بزرگتر" title="بزرگتر">+ اندازه</button>
            <button class="editor-button" type="button" data-rotate="left" aria-label="چرخش چپ" title="چرخش چپ">↺</button>
            <button class="editor-button" type="button" data-rotate="right" aria-label="چرخش راست" title="چرخش راست">↻</button>
          </div>
        </div>

        <label class="opacity-control">
          <span class="control-label">شفافیت <output data-opacity-output>۱۰۰٪</output></span>
          <input class="opacity-range" type="range" min="10" max="100" step="5" value="100" data-opacity />
        </label>

        <button class="danger-button" type="button" data-delete>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 7h16" />
            <path d="M9 7V4.5h6V7" />
            <path d="m6.5 7 1 13h9l1-13" />
          </svg>
          حذف این تتو
        </button>
      </div>
    </div>
  `;

  const empty = mount.querySelector('[data-editor-empty]');
  const body = mount.querySelector('[data-editor-body]');
  const badge = mount.querySelector('[data-editor-badge]');
  const thumbnail = mount.querySelector('[data-editor-thumbnail]');
  const name = mount.querySelector('[data-editor-name]');
  const meta = mount.querySelector('[data-editor-meta]');
  const placedList = mount.querySelector('[data-placed-list]');
  const opacityInput = mount.querySelector('[data-opacity]');
  const opacityOutput = mount.querySelector('[data-opacity-output]');
  const actionButtons = [
    ...mount.querySelectorAll('[data-move], [data-resize], [data-rotate], [data-delete]'),
  ];

  let enabled = false;
  let previewMode = false;
  let activeRecord = null;

  function applyEnabled() {
    const usable = enabled && !previewMode && Boolean(activeRecord);
    actionButtons.forEach((button) => { button.disabled = !usable; });
    opacityInput.disabled = !usable;
  }

  actionButtons.forEach((button) => {
    button.addEventListener('click', () => {
      if (!activeRecord) return;
      if (button.dataset.move) onMove?.(button.dataset.move);
      if ('resize' in button.dataset) onResize?.(button.dataset.resize);
      if ('rotate' in button.dataset) onRotate?.(button.dataset.rotate);
      if ('delete' in button.dataset) onDelete?.();
    });
  });

  opacityInput.addEventListener('input', () => {
    const percent = Number(opacityInput.value);
    opacityOutput.textContent = `${percent}٪`;
    if (activeRecord) onOpacity?.(percent / 100);
  });

  return {
    setEnabled(value) {
      enabled = value;
      applyEnabled();
    },
    setPreviewMode(active) {
      previewMode = active;
      applyEnabled();
    },
    showRecord(record) {
      activeRecord = record || null;
      empty.classList.toggle('hidden', Boolean(record));
      body.classList.toggle('hidden', !record);
      badge.textContent = record ? 'در حال ویرایش' : 'غیرفعال';
      badge.classList.toggle('is-selected', Boolean(record));

      if (!record) {
        thumbnail.removeAttribute('src');
        name.textContent = '';
        meta.textContent = '';
        opacityInput.value = '100';
        opacityOutput.textContent = '۱۰۰٪';
        applyEnabled();
        return;
      }

      const design = getTattooDesign(record.designId);
      const region = BODY_REGIONS.find((item) => item.id === record.regionId);
      thumbnail.src = design?.thumbnail || design?.image || '';
      thumbnail.alt = design?.name || '';
      name.textContent = design?.name || record.designId;
      meta.textContent = `${getTattooCategoryLabel(design?.category || '')} · ${region?.label || record.regionId}`;
      opacityInput.value = String(Math.round(record.opacity * 100));
      opacityOutput.textContent = `${Math.round(record.opacity * 100)}٪`;
      applyEnabled();
    },
    setPlacedList(records, selectedId) {
      placedList.innerHTML = records.length === 0
        ? '<span class="placed-list-empty">تتویی نصب نشده است.</span>'
        : records.map((record) => {
          const design = getTattooDesign(record.designId);
          const region = BODY_REGIONS.find((item) => item.id === record.regionId);
          const selected = record.id === selectedId;
          return `
            <button class="placed-tattoo${selected ? ' is-selected' : ''}" type="button" data-tattoo-id="${record.id}" aria-pressed="${selected}">
              <img src="${design?.thumbnail || design?.image || ''}" alt="" />
              <span>${design?.name || record.designId}</span>
              <small>${region?.label || record.regionId}</small>
            </button>
          `;
        }).join('');

      placedList.querySelectorAll('[data-tattoo-id]').forEach((button) => {
        button.addEventListener('click', () => onSelectTattoo?.(button.dataset.tattooId));
      });
    },
    clear() {
      this.showRecord(null);
    },
  };
}
