# Hasil uji kelayakan (Task 2) — 2 Desember 2026

Klip uji: 500 frame (10 s × 50 fps), 1920×1080, persegi putih 80% opasitas yang bergeser di atas latar transparan.

Perangkat: Apple M4 (10 core), Chrome Headless Shell 159 (Playwright), server `next start` lokal.

| Mode | Load core | Gambar + PNG | Encode ProRes 4444 | Total |
|---|---|---|---|---|
| single-thread (`@ffmpeg/core`) | 0,5 s | 3,0 s | 34,9 s (14 fps) | 37,9 s |
| multi-thread (`@ffmpeg/core-mt`) + `-filter_threads 1` | 0,6 s | 3,1 s | 8,4 s (~64 fps) | 11,5 s |

- `prores_ks` ada di build standar.
- Total PNG 22 MB, heap JS 23 MB. Tidak ada masalah memori.
- Output: `ffprobe` → `prores`, profil `4444`, `yuva444p12le`, 1920×1080, 50 fps, 500 frame. Alpha frame 250: min 0, maks ≈ 0,8. Sesuai.

Temuan teknis:

1. **Turbopack** gagal mem-build `@ffmpeg/ffmpeg` (dynamic `new URL(...)` untuk worker). Build dan dev memakai `--webpack`.
2. Worker kelas `@ffmpeg/ffmpeg` dan core versi **ESM** disajikan dari `public/ffmpeg/` dan dimuat lewat `classWorkerURL`. Dengan core UMD, worker modul tidak pernah memuat core-nya.
3. **core-mt macet**: `exec()` tidak pernah kembali walau encode sudah selesai. Penyebabnya thread filter (`-vf scale=...`). Penambahan `-filter_threads 1` di depan argumen menyelesaikannya, dan encode tetap memakai banyak thread.

Gerbang (≤ ±50 s): **lolos di Mac** (11,5 s).

Yang belum diukur:

- **Laptop Windows biasa** belum diukur, karena tidak tersedia di sesi ini. Perkiraan kasar 2–3× lebih lambat, sekitar 25–35 s, masih di bawah gerbang. Perlu diuji pemilik.
- **Impor ke Premiere** belum dicek, karena dilakukan pemilik secara manual.
