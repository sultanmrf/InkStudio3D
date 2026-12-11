export function createHeader({ mount }) {
  mount.innerHTML = `
    <div class="header-inner">
      <a class="brand" href="#studio-home" aria-label="بازگشت به خانه">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M16 3.5 27 9.75v12.5L16 28.5 5 22.25V9.75L16 3.5Z" />
            <path d="M16 9.5v13" />
            <path d="m11.5 13 4.5-3.5 4.5 3.5" />
            <path d="m11.5 19 4.5 3.5 4.5-3.5" />
          </svg>
        </span>
        <span class="brand-copy">
          <span class="brand-name">آتلیه تتو سایه</span>
          <span class="brand-subtitle">طراحی تتو به شیوه شخصی</span>
        </span>
      </a>

      <nav class="primary-nav" aria-label="ناوبری اصلی">
        <a class="nav-link is-active" href="#studio-home">خانه</a>
        <a class="nav-link" href="#tattoo-gallery">گالری تتو</a>
        <a class="nav-link" href="#studio-about">درباره ما</a>
      </nav>

      <div class="header-actions">
        <a class="consult-button" href="#consultation">
          <span class="consult-long">دریافت مشاوره</span>
          <span class="consult-short">مشاوره</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M19 12H5" />
            <path d="m11 6-6 6 6 6" />
          </svg>
        </a>
        <button class="menu-button" type="button" data-menu-toggle aria-label="باز کردن منو" aria-expanded="false" aria-controls="mobile-navigation">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
            <path d="M4 7h16" />
            <path d="M4 12h16" />
            <path d="M4 17h16" />
          </svg>
        </button>
      </div>
    </div>

    <nav id="mobile-navigation" class="mobile-nav hidden" data-mobile-nav aria-label="ناوبری موبایل">
      <a href="#studio-home">خانه</a>
      <a href="#tattoo-gallery">گالری تتو</a>
      <a href="#studio-about">درباره ما</a>
      <a class="consult-button" href="#consultation">
        <span>دریافت مشاوره</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M19 12H5" />
          <path d="m11 6-6 6 6 6" />
        </svg>
      </a>
    </nav>
  `;

  const menuButton = mount.querySelector('[data-menu-toggle]');
  const mobileNav = mount.querySelector('[data-mobile-nav]');

  function closeMenu() {
    mobileNav.classList.add('hidden');
    menuButton.setAttribute('aria-expanded', 'false');
  }

  menuButton.addEventListener('click', () => {
    const isHidden = mobileNav.classList.toggle('hidden');
    menuButton.setAttribute('aria-expanded', String(!isHidden));
    menuButton.setAttribute('aria-label', isHidden ? 'باز کردن منو' : 'بستن منو');
  });

  mobileNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth >= 768) closeMenu();
  });

  return { closeMenu };
}
