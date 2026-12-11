import { TATTOOS, TATTOO_CATEGORIES } from '../data/tattoos.js';

export function createTattooGallery({ mount, onSelectDesign }) {
  mount.innerHTML = `
    <p class="section-copy">طرح موردنظر را انتخاب کنید تا روی ناحیه بدن نصب شود.</p>
    <div class="tattoo-gallery" data-gallery></div>
    <p class="gallery-note" data-gallery-note>برای نصب، ابتدا یک ناحیه بدن انتخاب کنید.</p>
  `;

  const gallery = mount.querySelector('[data-gallery]');
  const note = mount.querySelector('[data-gallery-note]');

  gallery.innerHTML = TATTOO_CATEGORIES.map((category) => {
    const designs = TATTOOS.filter((design) => design.category === category.id);
    if (designs.length === 0) return '';

    return `
      <div class="tattoo-category">
        <h3 class="tattoo-category-title">${category.label}</h3>
        <div class="tattoo-grid">
          ${designs.map((design) => `
            <button class="tattoo-design" type="button" data-design-id="${design.id}" aria-pressed="false" title="${design.name}">
              <img src="${design.thumbnail}" alt="${design.name}" loading="lazy" />
              <span class="tattoo-design-name">${design.name}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');

  const designButtons = [...gallery.querySelectorAll('[data-design-id]')];

  designButtons.forEach((button) => {
    button.addEventListener('click', () => onSelectDesign?.(button.dataset.designId));
  });

  let enabled = false;
  let previewMode = false;

  function applyEnabled() {
    designButtons.forEach((button) => {
      button.disabled = !enabled || previewMode;
    });
  }

  return {
    setEnabled(value) {
      enabled = value;
      applyEnabled();
    },
    setSelectedDesign(id) {
      designButtons.forEach((button) => {
        const selected = button.dataset.designId === id;
        button.classList.toggle('is-selected', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
    },
    setBusy(busy) {
      gallery.classList.toggle('is-busy', busy);
      applyEnabled();
      if (busy) designButtons.forEach((button) => { button.disabled = true; });
    },
    setPreviewMode(active) {
      previewMode = active;
      applyEnabled();
    },
    setNote(message) {
      note.textContent = message;
    },
  };
}
