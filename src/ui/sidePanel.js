import { BODY_REGIONS, REGION_VIEW_LABELS } from '../data/bodyRegions.js';
import { createTattooEditor } from './tattooEditor.js';
import { createTattooGallery } from './tattooGallery.js';

export function createSidePanel({
  mount,
  onSelectRegion,
  onFullBody,
  onChangeRegion,
  onSelectDesign,
  onTogglePreview,
  editorCallbacks = {},
}) {
  mount.innerHTML = `
    <div class="panel-heading">
      <div class="panel-heading-top">
        <div>
          <p class="panel-eyebrow">استودیو طراحی تتو</p>
          <h1 class="panel-title">طراحی تتوی من</h1>
        </div>
        <button class="preview-button" type="button" data-preview-toggle>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <span data-preview-label>پیشنمایش نهایی</span>
        </button>
      </div>
      <p class="panel-intro" data-panel-intro>
        مدل سهبعدی را بچرخانید، ناحیهای از بدن انتخاب کنید و طرح موردنظر را از گالری روی آن نصب کنید.
      </p>
    </div>

    <section id="body-area-selection" class="section-card selection-card" data-edit-only aria-labelledby="body-area-title">
      <div class="section-head">
        <h2 id="body-area-title" class="section-title">
          <span class="section-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="5" r="2" />
              <path d="M12 7v8" />
              <path d="m7.5 10 4.5-2 4.5 2" />
              <path d="m8 15 4 2 4-2" />
              <path d="M12 15v6" />
            </svg>
          </span>
          انتخاب ناحیه بدن
        </h2>
        <span class="active-badge" data-selection-badge>فعال</span>
      </div>

      <p class="section-copy">روی مدل ضربه بزنید یا از فهرست زیر ناحیهای را انتخاب کنید.</p>

      <div class="selection-summary" data-selection-summary aria-live="polite">
        <span class="selection-caption">ناحیه انتخابشده</span>
        <strong class="selection-name" data-selection-name>هنوز ناحیهای انتخاب نشده است</strong>
        <div class="selection-meta">
          <span class="selection-hint" data-selection-hint>برای شروع، روی بخشی از مدل ضربه بزنید.</span>
          <span class="selection-view" data-selection-view></span>
        </div>
      </div>

      <div class="selection-actions">
        <button class="ghost-button" type="button" data-side-action="full-body" disabled>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 11a8 8 0 1 1 2.3 6" />
            <path d="M4 6v5h5" />
          </svg>
          نمای کامل بدن
        </button>
        <button class="ghost-button" type="button" data-side-action="change-region" disabled>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 8h13" />
            <path d="m14 5 3 3-3 3" />
            <path d="M20 16H7" />
            <path d="m10 13-3 3 3 3" />
          </svg>
          تغییر ناحیه
        </button>
      </div>

      <button class="list-toggle" type="button" data-region-list-toggle aria-expanded="false" disabled>انتخاب از فهرست</button>
      <div class="region-list hidden" data-region-list></div>
    </section>

    <section id="tattoo-gallery" class="section-card" data-edit-only aria-labelledby="gallery-title">
      <div class="section-head">
        <h2 id="gallery-title" class="section-title">
          <span class="section-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
              <circle cx="9" cy="10" r="1.5" />
              <path d="m4.5 17 4.5-4 3.5 3 2.5-2 4.5 3" />
            </svg>
          </span>
          گالری تتو
        </h2>
        <span class="coming-badge">نمونه طرحها</span>
      </div>
      <div data-gallery-mount></div>
    </section>

    <section id="tattoo-editor" class="section-card" data-edit-only aria-labelledby="editor-title">
      <div data-editor-mount></div>
    </section>

    <section id="consultation" class="section-card compact" aria-labelledby="consultation-title">
      <div class="section-head">
        <h2 id="consultation-title" class="section-title">
          <span class="section-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 5.5h16v11H9l-5 3.5z" />
              <path d="M8 10h8" />
              <path d="M8 13h5" />
            </svg>
          </span>
          مشاوره طراحی
        </h2>
        <span class="coming-badge">به زودی</span>
      </div>
      <p class="section-copy">رزرو مشاوره و ثبت درخواست طراحی در فازهای آینده در دسترس خواهد بود.</p>
    </section>

    <footer id="studio-about" class="panel-footer">
      <span>آتلیه تتو سایه</span>
      <span>پیشنمایش سهبعدی · فاز چهارم</span>
    </footer>
  `;

  const regionList = mount.querySelector('[data-region-list]');
  regionList.innerHTML = BODY_REGIONS.map((region) => `
    <button class="region-option" type="button" data-region-id="${region.id}">${region.label}</button>
  `).join('');

  const gallery = createTattooGallery({
    mount: mount.querySelector('[data-gallery-mount]'),
    onSelectDesign,
  });

  const editor = createTattooEditor({
    mount: mount.querySelector('[data-editor-mount]'),
    ...editorCallbacks,
  });

  const summary = mount.querySelector('[data-selection-summary]');
  const name = mount.querySelector('[data-selection-name]');
  const hint = mount.querySelector('[data-selection-hint]');
  const view = mount.querySelector('[data-selection-view]');
  const badge = mount.querySelector('[data-selection-badge]');
  const listToggle = mount.querySelector('[data-region-list-toggle]');
  const regionButtons = [...mount.querySelectorAll('[data-region-id]')];
  const actionButtons = [...mount.querySelectorAll('[data-side-action]')];
  const previewButton = mount.querySelector('[data-preview-toggle]');
  const previewLabel = mount.querySelector('[data-preview-label]');
  const intro = mount.querySelector('[data-panel-intro]');

  let previewMode = false;

  function setListOpen(open) {
    regionList.classList.toggle('hidden', !open);
    listToggle.setAttribute('aria-expanded', String(open));
    listToggle.textContent = open ? 'بستن فهرست ناحیهها' : 'انتخاب از فهرست';
  }

  listToggle.addEventListener('click', () => {
    setListOpen(regionList.classList.contains('hidden'));
  });

  regionButtons.forEach((button) => {
    button.addEventListener('click', () => {
      onSelectRegion?.(button.dataset.regionId);
    });
  });

  mount.querySelector('[data-side-action="full-body"]').addEventListener('click', () => {
    onFullBody?.();
  });

  mount.querySelector('[data-side-action="change-region"]').addEventListener('click', () => {
    setListOpen(true);
    onChangeRegion?.();
  });

  previewButton.addEventListener('click', () => {
    onTogglePreview?.();
  });

  return {
    gallery,
    editor,
    setEnabled(enabled) {
      [...actionButtons, ...regionButtons, listToggle, previewButton].forEach((button) => {
        button.disabled = !enabled;
      });
      gallery.setEnabled(enabled);
      editor.setEnabled(enabled);
    },
    setPreviewMode(active) {
      previewMode = active;
      mount.classList.toggle('is-preview', active);
      previewLabel.textContent = active ? 'بازگشت به ویرایش' : 'پیشنمایش نهایی';
      intro.textContent = active
        ? 'پیشنمایش نهایی: تمام تتوهای نصبشده روی بدن قابل مشاهدهاند. برای چرخش مدل، آن را بکشید.'
        : 'مدل سهبعدی را بچرخانید، ناحیهای از بدن انتخاب کنید و طرح موردنظر را از گالری روی آن نصب کنید.';
      gallery.setPreviewMode(active);
      editor.setPreviewMode(active);
      [...actionButtons, ...regionButtons, listToggle].forEach((button) => {
        button.disabled = active;
      });
    },
    isPreviewMode() {
      return previewMode;
    },
    setSelectedRegion(region) {
      summary.classList.add('is-selected');
      badge.textContent = 'انتخاب شد';
      badge.classList.add('is-selected');
      name.textContent = region.label;
      hint.textContent = 'دوربین روی این ناحیه متمرکز شد.';
      view.textContent = REGION_VIEW_LABELS[region.view] || '';
      regionButtons.forEach((button) => {
        button.classList.toggle('is-selected', button.dataset.regionId === region.id);
      });
    },
    clearSelection() {
      summary.classList.remove('is-selected');
      badge.textContent = 'فعال';
      badge.classList.remove('is-selected');
      name.textContent = 'هنوز ناحیهای انتخاب نشده است';
      hint.textContent = 'برای شروع، روی بخشی از مدل ضربه بزنید.';
      view.textContent = '';
      regionButtons.forEach((button) => {
        button.classList.remove('is-selected');
      });
    },
    setListOpen,
  };
}
