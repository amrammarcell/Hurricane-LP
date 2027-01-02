# Hurricane-LP

Landing page Hurricane XCS: HTML, CSS dan JavaScript murni, tanpa build step. Tampilan responsif untuk mobile (<768px), tablet (768–1199px) dan desktop (≥1200px).

Desain Figma: https://www.figma.com/design/FWFKOq0GwMsY2EEdWWhwC9

## Struktur

```
index.html            halaman utama (Hero, Section 1–3, footer)
css/style.css         semua style (mobile-first)
js/main.js            konfigurasi WhatsApp, slider, video, animasi
assets/video/         video versi web (terkompres)
assets/img/           gambar & poster video
design/               preview desain dari Figma
```

## Yang perlu diisi

1. **Nomor WhatsApp CS.** Di `js/main.js`, daftar CS ada di `CONFIG.waAgents`. Pengunjung diarahkan acak ke satu CS lalu tetap ke CS yang sama; `weight` mengatur porsinya. Pesan otomatis per tombol bisa diubah di `CONFIG.waMessages`.
2. **Video.** Setiap kotak video adalah `<div class="media" data-src="...">` di `index.html`. Isi `data-src` dengan path video:
   - `data-mode="loop"`: autoplay tanpa suara, berulang. Untuk video masalah dan uji hemat BBM.
   - `data-sound="true"`: tombol nyala/mati suara, untuk video `loop` di dalam slider (video harus punya audio).
   - `data-mode="play"`: tampil poster dan tombol play, diputar dengan suara. Untuk testimoni dan Fitra Eri.
   - `data-poster`: gambar sampul (opsional).
   - Kalau `data-src` kosong, yang tampil adalah placeholder bergaya dengan caption.
3. **Foto produk (opsional).** Hero sekarang berisi video Gerhard Lukita. Kalau mau diganti foto, ganti seluruh `<div class="media reveal" data-src="assets/video/gerhard-lukita.mp4" ...></div>` dengan `<img src="assets/img/produk.png" alt="Hurricane XCS">`.

## Kompres video baru (disarankan sebelum upload)

```
ffmpeg -i input.mp4 -vf "scale=1280:-2,fps=30" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 128k assets/video/nama.mp4
```

Untuk video loop tanpa suara, tambahkan `-an` dan potong ke 6–10 detik.

## Menjalankan lokal

```
npx http-server -p 5173
```

Lalu buka http://localhost:5173.
