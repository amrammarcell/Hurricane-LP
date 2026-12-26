/* =========================================================
   Hurricane XCS — Landing Page scripts
   ========================================================= */

/* ---------- KONFIGURASI: ubah di sini ---------- */
const CONFIG = {
  // Nomor WhatsApp CS, format internasional tanpa "+" / spasi. Contoh: 6281234567890
  waNumber: '62XXXXXXXXXX',
  // Pesan otomatis per tombol (atribut data-wa di HTML)
  waMessages: {
    voucher: 'Halo, saya mau klaim E-Voucher Free Test Drive Hurricane XCS.',
    trial: 'Halo, saya mau coba dahulu Hurricane XCS di mobil saya (Free Test Drive).',
    chat: 'Halo, saya mau tanya tentang Hurricane XCS.',
  },
  sliderInterval: 6000, // ms, autoplay slider video uji BBM
};

document.documentElement.classList.remove('no-js');

/* ---------- WhatsApp links ---------- */
document.querySelectorAll('[data-wa]').forEach((el) => {
  const msg = CONFIG.waMessages[el.dataset.wa] || CONFIG.waMessages.chat;
  el.href = `https://wa.me/${CONFIG.waNumber}?text=${encodeURIComponent(msg)}`;
  el.target = '_blank';
  el.rel = 'noopener';
});

/* ---------- Mobile menu ---------- */
const toggle = document.getElementById('navToggle');
const links = document.getElementById('navLinks');
if (toggle && links) {
  const setOpen = (open) => {
    links.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setOpen(!links.classList.contains('is-open')));
  links.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
}

/* ---------- Media slots (video / placeholder) ----------
   <div class="media" data-src="video.mp4" data-mode="loop|play" data-poster="img.jpg" data-caption="...">
   - loop : autoplay, muted, loop (video pendek tanpa suara) — diputar saat terlihat di layar
   - play : tampil poster + tombol play, diputar dengan suara saat diklik
   - tanpa data-src : tampil placeholder dengan caption                                  */
const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';

const loopVideos = [];

document.querySelectorAll('.media').forEach((slot) => {
  const { src, mode = 'play', poster, caption = '' } = slot.dataset;

  if (!src) {
    slot.insertAdjacentHTML('beforeend',
      `<span class="media__play" aria-hidden="true">${PLAY_ICON}</span>
       <span class="media__label"><b>VIDEO</b><span>${caption}</span></span>`);
    return;
  }

  const video = document.createElement('video');
  video.src = src;
  video.playsInline = true;
  video.preload = mode === 'loop' ? 'metadata' : 'none';
  if (poster) video.poster = poster;
  slot.appendChild(video);

  if (mode === 'loop') {
    video.muted = true;
    video.setAttribute('muted', '');
    slot.classList.add('is-loop');
    // Di dalam slider, video diputar sampai habis lalu slider pindah ke video berikutnya
    if (slot.closest('.slider')) return;
    video.loop = true;
    loopVideos.push(video);
    return;
  }

  const btn = document.createElement('button');
  btn.className = 'media__play';
  btn.setAttribute('aria-label', `Putar video: ${caption}`);
  btn.innerHTML = PLAY_ICON;
  slot.appendChild(btn);

  btn.addEventListener('click', () => {
    video.controls = true;
    slot.classList.add('is-playing');
    video.play();
  });
  video.addEventListener('ended', () => {
    video.controls = false;
    slot.classList.remove('is-playing');
  });
});

// Putar video loop hanya saat terlihat (hemat kuota & baterai)
if ('IntersectionObserver' in window && loopVideos.length) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) target.play().catch(() => {});
      else target.pause();
    });
  }, { threshold: 0.35 });
  loopVideos.forEach((v) => io.observe(v));
}

// Jeda video bersuara lain saat satu video diputar
document.addEventListener('play', (e) => {
  const v = e.target;
  if (v.muted) return;
  document.querySelectorAll('.media video').forEach((o) => { if (o !== v && !o.muted) o.pause(); });
}, true);

/* ---------- Slider video ----------
   - Slide berisi video loop (tanpa suara): diputar otomatis saat slider terlihat,
     lalu pindah ke slide berikutnya ketika videonya selesai.
   - Slide berisi video bersuara (mode play): tidak pindah otomatis; video dijeda saat slide diganti.
   - data-autoplay="false" pada .slider mematikan perpindahan otomatis.                    */
function initSlider(root) {
  const track = root.querySelector('.slider__track');
  const slides = [...root.querySelectorAll('.slider__slide')];
  const dotsWrap = root.querySelector('.slider__dots');
  if (!track || slides.length < 2) return;

  const autoplay = root.dataset.autoplay !== 'false';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const videoOf = (slide) => slide.querySelector('video');
  let index = 0;
  let timer = null;
  let inView = false;

  // Putar hanya video loop di slide aktif saat slider terlihat; jeda sisanya
  function syncVideos() {
    slides.forEach((s, n) => {
      const v = videoOf(s);
      if (!v) return;
      if (!v.muted) { if (n !== index) v.pause(); return; }
      if (n === index && inView) {
        v.play().catch(() => fallbackTimer());
      } else {
        v.pause();
      }
    });
  }

  slides.forEach((s, n) => {
    const v = videoOf(s);
    if (v && v.muted) {
      v.addEventListener('ended', () => { if (n === index && autoplay && slides.length > 1) go(index + 1); else if (n === index) { v.currentTime = 0; v.play().catch(() => {}); } });
    }
  });

  function fallbackTimer() {
    clearInterval(timer);
    if (autoplay && !reduceMotion) timer = setInterval(() => go(index + 1), CONFIG.sliderInterval);
  }

  const dots = slides.map((_, i) => {
    const d = document.createElement('button');
    d.setAttribute('role', 'tab');
    d.setAttribute('aria-label', `Slide ${i + 1}`);
    d.addEventListener('click', () => { go(i); restart(); });
    dotsWrap.appendChild(d);
    return d;
  });

  function go(i) {
    const prev = index;
    index = (i + slides.length) % slides.length;
    const slide = slides[index];
    const v = videoOf(slide);
    if (v && v.muted && index !== prev) v.currentTime = 0;
    const offset = slide.offsetLeft - (root.clientWidth - slide.offsetWidth) / 2;
    track.style.transform = `translateX(${-offset}px)`;
    slides.forEach((s, n) => {
      s.classList.toggle('is-active', n === index);
      s.setAttribute('aria-hidden', String(n !== index));
    });
    dots.forEach((d, n) => d.setAttribute('aria-selected', String(n === index)));
    syncVideos();
  }

  // Timer hanya untuk slide tanpa video; slide video pindah saat videonya selesai
  const restart = () => {
    clearInterval(timer);
    if (autoplay && !reduceMotion && !videoOf(slides[index])) {
      timer = setInterval(() => go(index + 1), CONFIG.sliderInterval);
    }
  };

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => { inView = en.isIntersecting; syncVideos(); }, { threshold: 0.35 }).observe(root);
  } else {
    inView = true;
  }

  root.querySelector('.slider__arrow--prev').addEventListener('click', () => { go(index - 1); restart(); });
  root.querySelector('.slider__arrow--next').addEventListener('click', () => { go(index + 1); restart(); });
  slides.forEach((s, n) => s.addEventListener('click', () => { if (n !== index) { go(n); restart(); } }));

  // Swipe
  let startX = null;
  track.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) { go(index + (dx < 0 ? 1 : -1)); restart(); }
    startX = null;
  });

  root.addEventListener('mouseenter', () => clearInterval(timer));
  root.addEventListener('mouseleave', restart);
  window.addEventListener('resize', () => go(index));

  go(0);
  restart();
}
document.querySelectorAll('.slider').forEach(initSlider);

/* ---------- Reveal on scroll ---------- */
if ('IntersectionObserver' in window) {
  const ro = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-visible'); ro.unobserve(en.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach((el) => ro.observe(el));
} else {
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
}
