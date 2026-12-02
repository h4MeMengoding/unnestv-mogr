# utv-mograph — Rencana Desain

Status: draf untuk disetujui · 2 Desember 2026

## 1. Maksud dan alasan

Web publik untuk membuat motion graphic **caption berita** dan **name tag narasumber** dalam bentuk klip video transparan (**ProRes 4444 dengan alpha**), siap ditaruh di atas footage di Premiere, DaVinci Resolve, atau Final Cut.

Alur ini berasal dari pekerjaan nyata: caption untuk video Seminar Hari Guru FIPP UNNES dibuat dengan script Python (`render_caption.py`, Pillow + FFmpeg). Hasilnya bagus, tetapi teks dan waktunya hanya bisa diubah lewat kode. utv-mograph memindahkan alur itu ke web: pengguna mengisi form, melihat preview, lalu menekan render.

Prinsip utama:

- **Render di perangkat pengguna.** Server hanya menyajikan halaman. Tidak ada biaya server untuk render, dan tidak ada file pengguna yang dikirim ke server.
- **Untuk umum.** Tidak ada login dan bukan hanya untuk UNNES TV.

## 2. Tujuan, bukan tujuan, anti-tujuan

**Tujuan (v1)**

- Dua jenis preset: Caption Berita dan Name Tag.
- Pengguna bisa mengubah teks, label, durasi, warna aksen dan latar, font, posisi, dan ukuran.
- Preview animasi langsung di atas latar kotak-kotak atau gelap.
- Render satu klip `.mov` ProRes 4444 transparan per caption, 1920×1080, fps 25, 30, 50, atau 60.
- Pengaturan bisa disimpan sebagai "template saya" di browser, lalu dipakai lagi.

**Bukan tujuan (v1)**

- Login, akun, database, dan berbagi template antar pengguna.
- Thumbnail, bumper atau opening, dan jenis grafis lain.
- File panjang bertimeline berisi banyak caption sekaligus.
- Resolusi selain 1920×1080 (termasuk 4K dan vertikal).
- Editor bebas (drag-drop atau keyframe). Preset tetap ditulis di kode.
- Render di server, dan dukungan penuh render di HP.
- Preview di atas video atau gambar milik pengguna.

**Anti-tujuan** (gagal walau secara teknis jalan)

- Hasil render berbeda dari preview, misalnya font, posisi, atau timing tidak sama.
- File atau data pengguna dikirim ke server atau pihak ketiga.
- Animasi patah-patah atau tepi alpha kasar saat di-overlay di editor video.
- Dashboard keluar dari aturan desain UI-ref.

## 3. Batasan

- **Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4. Mengikuti `UI-ref/AGENTS.md`.
- **Desain dashboard:** kit `UI-ref` disalin apa adanya (`components/`, `lib/`, `layout.tsx`, `globals.css`) dan mengikuti `UI-ref/DESIGN.md`. Tidak boleh menambah warna, radius, atau font untuk UI. Font caption tidak terikat aturan ini, karena itu bagian dari hasil video, bukan UI.
- **Encoder:** `ffmpeg.wasm` versi multi-thread (`@ffmpeg/ffmpeg` + `@ffmpeg/core-mt`) dengan `prores_ks`. Encode berjalan **hanya di CPU**. WebCodecs tidak mendukung ProRes, dan wasm tidak bisa memakai GPU untuk encode. GPU hanya terpakai saat canvas menggambar.
- **Cross-origin isolation:** multi-thread butuh `SharedArrayBuffer`, jadi server harus mengirim:
  - `Cross-Origin-Opener-Policy: same-origin`
  - `Cross-Origin-Embedder-Policy: require-corp`

  Konsekuensinya, semua aset (core ffmpeg `.wasm`/`.js`, font) di-host sendiri dari origin yang sama, tanpa CDN.
- **Memori:** frame mentah 1080p berukuran 8 MB. Frame tidak boleh ditumpuk mentah di memori, harus dikompres ke PNG dulu (lihat §6.4).
- **Browser:** target Chrome dan Edge desktop. Safari, Firefox, dan HP tetap bisa membuka web, tetapi muncul peringatan sebelum render.
- **Font:** hanya font berlisensi bebas (OFL atau Apache), di-bundle lewat `@fontsource`.

## 4. Pendekatan yang dipertimbangkan

| Pendekatan | Kelebihan | Kekurangan |
|---|---|---|
| **A. Canvas 2D + ffmpeg.wasm** (dipilih) | Satu fungsi gambar untuk preview dan render, jadi hasil sama persis dengan preview. Tanpa lisensi pihak ketiga. Animasi lama bisa langsung di-port. | Animasi dan timeline ditulis sendiri. Encode lebih lambat daripada FFmpeg asli. |
| B. Remotion + ffmpeg.wasm | Animasi sebagai komponen React, player siap pakai. | Render di browser tetap tidak bisa ProRes, jadi jalur canvas+ffmpeg tetap harus dibuat. Lisensi berbayar untuk perusahaan lebih dari 3 orang. |
| C. Aplikasi desktop pendamping (Tauri + FFmpeg asli) | Encode jauh lebih cepat. | Pengguna harus memasang aplikasi, bertentangan dengan "cukup buka web". |

**Dipilih A**, oleh pemilik proyek. Alasannya: paling ringan, dan preview dijamin sama dengan hasil render.

## 5. Yang sudah diputuskan pemilik

- Untuk umum, tanpa login.
- Isi v1 hanya Caption Berita dan Name Tag.
- Template berupa preset gaya tetap. Pengguna hanya mengisi parameternya.
- Parameter yang bisa diubah: teks, label, durasi, warna aksen dan latar, font, posisi, ukuran.
- Satu render menghasilkan satu klip per caption, dengan durasi pilihan pengguna.
- 1920×1080, fps bisa dipilih (25, 30, 50, 60).
- Preview di atas latar kotak-kotak atau gelap.
- Browser yang tidak didukung hanya diberi peringatan, render tetap boleh dicoba.
- Pendekatan A: Canvas 2D + ffmpeg.wasm.
- Kode web boleh open source (GPL). Pakai paket standar `@ffmpeg/core-mt` dan `@ffmpeg/core`, cantumkan lisensi dan link source di halaman (misalnya di footer atau halaman Tentang). Pastikan `prores_ks` ada di build standar saat uji kelayakan.

## 6. Desain

### 6.1 Halaman

Navigasi pill di tengah header (pola `AppShell`), tanpa sidebar. Ada dua halaman.

**`/` Editor.** Grid dua kolom kira-kira `2fr / 1fr`. Di bawah 1024px kolom menumpuk, dengan form di bawah preview.

```
┌──────────────── Panel "Preview" ───────────────┐ ┌──── Panel "Pengaturan" ────┐
│ [Kotak-kotak | Gelap]              00:02.40/8.00│ │ Preset  (Caption | NameTag)│
│ ┌────────────────────────────────────────────┐ │ │ Label        [__________]  │
│ │                                            │ │ │ Baris 1      [__________]  │
│ │           canvas 16:9 (1920×1080)          │ │ │ Baris 2      [__________]  │
│ │  ▌LABEL                                    │ │ │ Durasi  ──●────  8.0 s     │
│ │  ▌Teks caption baris satu                  │ │ │ FPS  (25|30|50|60)         │
│ └────────────────────────────────────────────┘ │ │ Aksen ■  Latar ■           │
│ [▶]  ────────●──────────────────  [↻ ulang]    │ │ Font [Montserrat     ▾]    │
└────────────────────────────────────────────────┘ │ Posisi (Kiri|Tengah|Kanan) │
┌──────────── Panel "Render" ────────────────────┐ │ Ukuran ──●──  100%         │
│ Status · progress · estimasi · [Batal]         │ │ Jarak tepi ──●──           │
└────────────────────────────────────────────────┘ │ [Simpan template] [Render] │
                                                   └────────────────────────────┘
```

- Komponen dari UI-ref: `Panel`, `PillGroup` (preset, fps, posisi, latar preview), `Slider` (durasi, ukuran, jarak tepi), `inputClass`/`labelClass`, `selectClass` (font), `button.primary` (Render), `button.secondary` (Simpan template), `useToasts` (selesai/gagal), `Banner` (peringatan browser).
- Warna memakai `<input type="color">` berbalut `inputClass`.

**`/template` Template saya.** Daftar `ItemCard` berisi nama, jenis preset, dan tanggal simpan, dengan tombol **Buka** (memuat ke Editor), **Duplikat**, dan **Hapus** (`ConfirmDialog`). Kalau kosong, tampil `EmptyState`.

### 6.2 Model data

```ts
type PresetId = "caption-berita" | "name-tag";

interface CaptionParams {
  preset: PresetId;
  label: string;          // caption: "SEMINAR HARI GURU"; name tag: jabatan
  lines: string[];        // caption: 1–2 baris; name tag: [nama]
  duration: number;       // detik, termasuk animasi masuk & keluar
  fps: 25 | 30 | 50 | 60;
  accent: string;         // hex, mis. "#FAB400"
  background: string;     // hex, mis. "#000A1E"
  font: FontId;
  position: "left" | "center" | "right";
  scale: number;          // 0.6–1.6
  margin: number;         // px dari tepi kiri/kanan & bawah, pada kanvas 1920×1080
}

interface SavedTemplate {
  id: string;             // crypto.randomUUID()
  name: string;
  savedAt: string;        // ISO
  params: CaptionParams;
}
```

- Preset didefinisikan di kode: `{ id, nama, defaults: CaptionParams, draw(ctx, t, params) }`.
- Template disimpan di `localStorage` dengan key `utv-mograph:templates:v1`, berisi array `SavedTemplate`. Kalau data rusak atau versinya tidak cocok, tampilkan `Notice` dan abaikan data itu, jangan sampai crash.
- Isian Editor terakhir disimpan otomatis di `utv-mograph:draft:v1`.

### 6.3 Mesin animasi

Satu fungsi murni per preset: `draw(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, t: number, p: CaptionParams)`. Fungsi ini menggambar satu frame pada waktu `t` di kanvas 1920×1080 yang sudah dibersihkan (transparan). Tidak boleh ada state di antara frame.

- **Preview:** `requestAnimationFrame` memanggil `draw` di kanvas yang terlihat (diskalakan lewat CSS), dengan latar kotak-kotak atau gelap digambar **di bawah** kanvas, bukan di dalamnya.
- **Render:** fungsi `draw` yang sama dipanggil untuk tiap `t = n / fps`.

**Referensi** ada di folder `referensi/`:

- `render_caption.py`: sumber kebenaran untuk Caption Berita.
- `caption-berita-t20.png`: satu frame hasil render-nya, 1920×1080 dengan alpha.
- `name-tag-danang.png` dan `name-tag-martono.png`: frame name tag dari video seminar.

**Caption Berita** adalah port dari `render_caption.py` (desain C). Tata letak pada `scale` 1 dan `position: "left"`:

- Garis aksen di x=110, lebar 10 px, dasar di y=998, tinggi 141 px.
- Teks mulai di x=145.
- Label: Montserrat Bold 26 px, titik atas di y=857.
- Baris teks: SemiBold 44 px, titik atas di y=894 dan y=949.
- `margin` menggantikan angka 110 (jarak tepi kiri) dan 1080−998 (jarak dari bawah). Elemen lain ikut bergeser dan diskalakan relatif terhadap titik itu.

Ringkasan gaya dan animasinya:

- Gradasi latar dari y=700 sampai dasar kanvas, opasitas 0 sampai 220/255, warna `background`.
- Garis aksen 10 px. Label (Bold 26 px, warna `accent`). 1–2 baris teks (SemiBold 44 px, putih), jarak antarbaris 55 px.
- Masuk: gradasi pudar masuk 0,7 s, garis tumbuh dari bawah 0,55 s (`easeOutQuart`), tiap baris bergeser 60 px dari balik garis dengan jeda 0,09 s antarbaris.
- Keluar: 0,5 s, kebalikannya (`easeInOutCubic`), dengan pergeseran 30 px.
- Pergeseran sub-pixel, tanpa pembulatan ke piksel bulat, supaya tidak patah-patah.
- `position` menentukan sisi garis dan perataan teks. Untuk `right`, susunannya dicerminkan (garis di kanan, teks rata kanan). Untuk `center`, garis disembunyikan.

**Name Tag** meniru `referensi/name-tag-*.png` ("Danang Giri Sadewa / Konten Kreator"):

- **Kotak atas:** kotak putih rapat seukuran teks, berisi nama dalam Bold berwarna `background` (navy).
- **Kotak bawah:** tepat di bawahnya, rata kiri dengan kotak atas. Kotak lebih kecil berwarna `background`, berisi jabatan (`label`) dalam Bold putih yang lebih kecil.
- **Proporsi:** ambil dari frame referensi, yaitu tinggi kotak, padding, dan ukuran teks pada 1920×1080.
- **Posisi:** di frame referensi, name tag ada di kiri, sekitar sepertiga bawah. Name tag ini dibuat di Premiere, bukan oleh script kita, jadi rujukan animasi aslinya tidak ada.
- **Warna:** `accent` dipakai sebagai garis tipis 4–6 px di tepi kiri kotak atas. Ini tambahan kita, karena di referensi tidak ada aksen.
- **Animasi masuk:** kotak melebar dari kiri (wipe), lalu teks memudar dan bergeser. Keluar dengan urutan terbalik. Konstantanya mengikuti Caption Berita.

**Teks panjang.** Kalau teks melebihi lebar aman, ukurannya diperkecil otomatis sampai batas 70%. Setelah itu muncul peringatan di form; jangan memotong teks diam-diam.

### 6.4 Pipeline render

Semua berjalan di Web Worker supaya UI tetap responsif.

1. **Persiapan.** Worker memuat font terpilih (`FontFace` + `self.fonts.add`) dan ffmpeg core-mt dari `/ffmpeg/` (same-origin). Tunggu `document.fonts`/`self.fonts` siap sebelum frame pertama digambar.
2. **Gambar frame.** `OffscreenCanvas(1920, 1080)`. Untuk n = 0 … `round(duration × fps) − 1`, panggil `draw`, lalu `convertToBlob({type: "image/png"})`, lalu tulis ke FS ffmpeg sebagai `f00000.png` dan seterusnya. PNG frame caption sebagian besar transparan, jadi kecil (perkiraan 50–200 KB). Klip 15 s di 60 fps kira-kira 50–150 MB.
3. **Encode:**
   ```
   -framerate {fps} -i f%05d.png
   -c:v prores_ks -profile:v 4444 -pix_fmt yuva444p10le -alpha_bits 16 -vendor apl0
   -color_primaries bt709 -color_trc bt709 -colorspace bt709
   -vf scale=out_color_matrix=bt709:out_range=tv
   out.mov
   ```
   Parameter ini sama dengan `render_caption.py`, yang sudah terbukti bisa diimpor sebagai video transparan.
4. **Selesai.** Baca `out.mov` menjadi `Blob`, unduh dengan nama `{preset}-{label}-{fps}fps.mov`, lalu hapus semua file dari FS ffmpeg.
5. **Progres** ditampilkan dalam dua fase: Menggambar (n/total) dan Encode (event `progress` ffmpeg). Juga ada estimasi sisa waktu.
6. **Batal** menghentikan worker (`terminate()`) dan membuang semua data.

**Deteksi kemampuan** saat halaman dibuka: `crossOriginIsolated`, `SharedArrayBuffer`, `OffscreenCanvas`, `Worker`. Kalau ada yang tidak terpenuhi, tampilkan `Banner` peringatan dan pakai core single-thread (`@ffmpeg/core`) bila multi-thread tidak tersedia. Kalau render gagal karena kehabisan memori, tampilkan toast error yang menyarankan menurunkan durasi atau fps.

### 6.5 Font caption (daftar awal)

Montserrat, Fira Sans, Inter, Poppins, Roboto, Open Sans, Plus Jakarta Sans. Masing-masing memakai bobot 400, 600, dan 700, di-bundle lewat `@fontsource` (same-origin, aman untuk COEP).

### 6.6 Hosting

Host apa pun yang bisa mengirim header COOP/COEP, misalnya Vercel lewat `headers()` di `next.config.ts`. Aplikasi tidak butuh API atau database, jadi semua halaman boleh statis. Kalau memakai `output: "export"`, header harus diatur di sisi host, karena `headers()` tidak berlaku pada export statis.

## 7. Urutan kerja

0. **Uji kelayakan (spike, dibuang setelahnya).** Satu halaman dengan satu caption 10 s, 1080p, 50 fps, dirender lewat ffmpeg.wasm-mt di Chrome. Ukur waktu render di satu laptop biasa dan satu Mac, ukur memori puncak, dan impor hasilnya ke Premiere untuk mengecek alpha. Kalau render lebih dari ±5× durasi klip atau memori jebol, kembali ke diskusi (opsi C).
1. Kerangka Next.js, salin kit UI-ref, header COOP/COEP, aset ffmpeg dan font same-origin.
2. Mesin animasi: preset Caption Berita dan preview.
3. Pipeline render di worker, progres, batal, deteksi kemampuan.
4. Preset Name Tag.
5. Halaman Template saya (`localStorage`).
6. Penyempurnaan: teks panjang, pesan error, responsif.

## 8. Cara memeriksa hasil

- **Determinisme:** `draw` dipanggil dua kali pada `t` yang sama menghasilkan piksel identik (test otomatis di jsdom atau `@napi-rs/canvas`, atau di browser lewat Playwright).
- **Kecocokan dengan versi Python:** untuk teks dan timing yang sama, frame ke-n hasil web dibandingkan visual dengan `render_caption.py`.
- **File output:** `ffprobe` menunjukkan `prores`, profil `4444`, `pix_fmt` dengan alpha, resolusi 1920×1080, fps sesuai pilihan, dan jumlah frame sama dengan `round(duration × fps)`.
- **Uji manual:** impor ke Premiere dan DaVinci, letakkan di atas footage, lalu cek transparansi, kehalusan, dan warna.

## 9. Diserahkan ke pembangun

- Struktur folder, pembagian komponen, dan nama file.
- Konstanta animasi persis untuk Name Tag, dalam batas §6.3.
- Batas durasi. Usulan: 2–30 s, dengan default 8 s.
- Rentang slider ukuran dan jarak tepi, serta nilai default warna. Usulan: aksen `#FAB400`, latar `#000A1E`.
- Pilihan alat test.
