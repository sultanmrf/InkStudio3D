export function createViewerStatus({ mount }) {
  mount.innerHTML = '<div class="viewer-status" data-variant="info" role="status" aria-live="polite"></div>';

  const element = mount.querySelector('.viewer-status');
  let ready = false;
  let temporaryTimer = null;

  function set(message, variant) {
    ready = variant === 'ready';
    element.textContent = message;
    element.dataset.variant = variant;
    element.setAttribute('role', variant === 'error' ? 'alert' : 'status');
    element.classList.remove('hidden');
  }

  return {
    setLoading(percent) {
      const suffix = Number.isFinite(percent) ? ` ${Math.round(percent)}٪` : '';
      set(`در حال بارگذاری مدل بدن…${suffix}`, 'info');
    },
    setReady() {
      set('مدل بدن آماده است.', 'ready');
    },
    setError() {
      set('بارگذاری مدل بدن ناموفق بود. لطفاً وجود فایل public/models/body.glb را بررسی کنید.', 'error');
    },
    showTemporary(message, variant = 'info', duration = 2600) {
      window.clearTimeout(temporaryTimer);
      set(message, variant);
      if (variant !== 'error') {
        temporaryTimer = window.setTimeout(() => {
          if (ready) element.classList.add('hidden');
        }, duration);
      }
    },
    hideIfReady() {
      if (ready) element.classList.add('hidden');
    },
  };
}
