/* =========================================================
   Hurricane XCS — Landing Page scripts
   ========================================================= */

/* ---------- KONFIGURASI: ubah di sini ---------- */
const CONFIG = {
  // Nomor WhatsApp CS, format internasional tanpa "+" / spasi. Contoh: 6281234567890
  // Tiap pengunjung diarahkan acak ke satu CS, lalu tetap ke CS yang sama.
  // weight = porsi chat (2 = dua kali lebih banyak dari 1)
  waAgents: [
    { name: 'Aldi', number: '6285973271664', weight: 1 },
    { name: 'Rizal', number: '6281229215911', weight: 1 },
    { name: 'Bintang', number: '6282113866989', weight: 1 },
  ],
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
function pickAgent(agents) {
  const KEY = 'hurricane-wa-cs';
  // localStorage bisa diblokir browser (mode privat); rotasi tetap jalan tanpa itu
  try {
    const saved = agents.find((a) => a.number === localStorage.getItem(KEY));
    if (saved) return saved;
  } catch (e) { /* abaikan */ }

  let r = Math.random() * agents.reduce((sum, a) => sum + a.weight, 0);
  const agent = agents.find((a) => (r -= a.weight) < 0) || agents[0];
  try { localStorage.setItem(KEY, agent.number); } catch (e) { /* abaikan */ }
  return agent;
}
const waAgent = pickAgent(CONFIG.waAgents);

document.querySelectorAll('[data-wa]').forEach((el) => {
  const msg = CONFIG.waMessages[el.dataset.wa] || CONFIG.waMessages.chat;
  el.href = `https://wa.me/${waAgent.number}?text=${encodeURIComponent(msg)}`;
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
   - data-sound="true" : tombol nyala/mati suara untuk video loop di dalam slider
   - tanpa data-src : tampil placeholder dengan caption                                  */
const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';

const SOUND_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/>
  <path class="on" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>`;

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
   - Slide berisi video loop: mulai tanpa suara (aturan browser), diputar otomatis saat slider terlihat,
     lalu pindah ke slide berikutnya ketika videonya selesai. Pilihan suara berlaku untuk semua slide.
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
  const isLoop = (slide) => !!slide.querySelector('.media.is-loop');
  let index = 0;
  let timer = null;
  let inView = false;
  let soundOn = false;

  // Putar hanya video loop di slide aktif saat slider terlihat; jeda sisanya
  function syncVideos() {
    slides.forEach((s, n) => {
      const v = videoOf(s);
      if (!v) return;
      if (!isLoop(s)) { if (n !== index) v.pause(); return; }
      v.muted = !(soundOn && n === index);
      if (n === index && inView) {
        v.play().catch((err) => {
          if (err.name === 'AbortError') return; // dijeda sebelum sempat mulai, bukan diblokir
          if (soundOn) setSound(false); // browser menolak suara: lanjut tanpa suara
          else fallbackTimer();
        });
      } else {
        v.pause();
      }
    });
  }

  // Tombol suara di bawah video, supaya angka hasil uji di dalam video tidak tertutup
  let soundBtn = null;
  if (root.querySelector('.media.is-loop[data-sound="true"]')) {
    soundBtn = document.createElement('button');
    soundBtn.type = 'button';
    soundBtn.className = 'slider__sound';
    soundBtn.innerHTML = `${SOUND_ICON}<span></span>`;
    soundBtn.addEventListener('click', () => setSound(!soundOn));
    root.classList.add('has-sound');
    root.appendChild(soundBtn);
  }

  function setSound(on) {
    soundOn = on;
    soundBtn.classList.toggle('is-on', on);
    soundBtn.querySelector('span').textContent = on ? 'Matikan suara' : 'Nyalakan suara';
    if (on) document.querySelectorAll('.media video').forEach((o) => { if (!root.contains(o) && !o.muted) o.pause(); });
    syncVideos();
  }

  // Video bersuara lain mulai diputar: matikan suara slider, gambarnya tetap jalan
  if (soundBtn) {
    document.addEventListener('play', (e) => {
      if (soundOn && !e.target.muted && !root.contains(e.target)) setSound(false);
    }, true);
  }

  slides.forEach((s, n) => {
    const v = videoOf(s);
    if (v && isLoop(s)) {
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
    if (v && isLoop(slide) && index !== prev) v.currentTime = 0;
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
  if (soundBtn) setSound(false);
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
