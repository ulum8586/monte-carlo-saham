# Aplikasi Web Simulasi Monte Carlo Saham & Multi-Market

Platform analisis kuantitatif berbasis web untuk memproyeksikan distribusi probabilitas harga saham (IDX & Global), Forex, Emas/Komoditas, Kripto, dan Indeks menggunakan metode **Simulasi Monte Carlo — Geometric Brownian Motion (GBM)** multi-timeframe, lengkap dengan **Percentile Fan Chart**, **Value at Risk (VaR 95%)**, **Expected Shortfall (CVaR 95%)**, **Out-of-Sample Rolling-Window Backtesting**, **Upload/Export CSV OHLCV**, dan **AI Quant Analyst (Gemini AI + Offline Fallback)**.

---

## Struktur Proyek

```text
monte-carlo-saham/
├── backend/
│   ├── main.py              # Entry point FastAPI, routing API, CORS, Backtest & AI Quant Analyst
│   ├── simulator.py         # Mesin GBM diskret konsisten (NumPy), multi-timeframe, parser CSV OHLCV & backtesting
│   ├── test_simulator.py    # Unit test matematis, validasi data/CSV, VaR/ES & backtest
│   ├── requirements.txt     # Daftar dependensi Python
│   └── .env                 # Konfigurasi GEMINI_API_KEY (diabaikan oleh .gitignore)
├── frontend/
│   ├── index.html           # Antarmuka Dark Command Center (Tailwind CDN, TradingView, Chart.js)
│   └── app.js               # Logika API, sinkronisasi timeframe TradingView, Fan Chart, Backtest & AI
├── .gitignore
└── README.md
```

---

## Metodologi Matematis (GBM Diskret Konsisten)

Menggunakan data historis *Adjusted Close* (`yfinance` dengan `auto_adjust=True` untuk menangani *stock split* dan penyesuaian dividen):

1. **Log Return per Candle:**
   $$r_t = \ln\left(\frac{P_t}{P_{t-1}}\right)$$
2. **Estimasi Parameter per Candle:**
   - Mean log return: $m = \text{mean}(r_t)$
   - Volatilitas per candle: $\sigma = \text{std}(r_t, \text{ddof}=1)$
   - Implied arithmetic drift: $\mu_{\text{arith}} = m + \frac{1}{2}\sigma^2$
3. **Persamaan Proyeksi Diskret (tanpa pengurangan ganda $\frac{1}{2}\sigma^2$):**
   $$S_{t+1} = S_t \cdot \exp(m + \sigma \cdot Z), \quad Z \sim \mathcal{N}(0, 1)$$
4. **Metrik Risiko & Kuantil:**
   - Kuantil terminal: **P5, P10, P50 (Median), P90, P95** *(rentang kuantil simulasi, bukan jaminan harga aktual)*
   - **VaR 95%:** $\max(0, S_0 - P_5)$
   - **Expected Shortfall 95% (CVaR 95%):** rata-rata kerugian pada 5% skenario terburuk ($S_T \le P_5$)
   - **Annualized Volatility:** $\sigma \times \sqrt{N_{\text{annual}}}$ dengan faktor annualisasi sesuai timeframe dan kalender bursa (`1D` saham = 252, `1W` = 52, `1M` = 12, `1H` IDX = 1.512, `1H` global = 1.638).

---

## Batasan Data Historis Multi-Timeframe

| Timeframe | Interval Yahoo | 1Y | 3Y | 5Y | Catatan |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **1H** | `1h` | Didukung | Tidak Tersedia | Tidak Tersedia | Batas penyedia Yahoo Finance maksimal 730 hari untuk data `1h`. Backend menolak dengan pesan jelas tanpa mengganti timeframe diam-diam. |
| **1D** | `1d` | Didukung | Didukung | Didukung | Menggunakan Adjusted Close (`auto_adjust=True`). |
| **1W** | `1wk` | Didukung | Didukung | Didukung | Menggunakan Adjusted Close (`auto_adjust=True`). |
| **1M** | `1mo` | Didukung | Didukung | Didukung | Menggunakan Adjusted Close (`auto_adjust=True`). |

> **Catatan Sumber Data:** Widget TradingView hanya digunakan sebagai visualisasi chart pasar. Komputasi Monte Carlo menggunakan data historis Yahoo Finance atau file CSV yang diunggah, lengkap dengan rentang tanggal aktual yang ditampilkan di UI.

---

## Cara Menjalankan Aplikasi di Windows (PowerShell)

### 1. Prasyarat
- **Python 3.10+** dan `pip`
- Browser modern (Chrome / Edge / Firefox)

### 2. Instalasi Dependensi Backend

Buka **Windows PowerShell** di dalam folder proyek `monte-carlo-saham`, lalu jalankan:

```powershell
pip install -r backend/requirements.txt
```

### 3. (Opsional) Konfigurasi Gemini API Key

Untuk mengaktifkan **Live Gemini AI** pada panel AI Quant Analyst, buat atau edit file `backend/.env`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

*(Jika kosong, aplikasi tetap berjalan normal menggunakan **Offline Rule-Based Mode**.)*

### 4. Jalankan Server Backend (FastAPI)

```powershell
Set-Location backend
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Verifikasi backend aktif:
- Health Check: `http://127.0.0.1:8000/api/health`
- Dokumentasi API (Swagger): `http://127.0.0.1:8000/docs`

### 5. Buka Frontend

Buka file `frontend/index.html` langsung di browser (klik ganda di File Explorer), **atau** jalankan server statis di jendela PowerShell baru:

```powershell
Set-Location frontend
python -m http.server 5500
```

Lalu akses `http://127.0.0.1:5500`.

---

## Menjalankan Unit Test

Dari folder `monte-carlo-saham\backend` di PowerShell:

```powershell
python -m unittest test_simulator.py -v
```

---

## Arsitektur Multiplatform (Satu Basis Kode Utama)

Seluruh platform berbagi **1 basis kode UI (`frontend/`)** dan **1 backend API (`backend/`)** tanpa duplikasi:

| Platform | Teknologi | Output / Artefak | Perintah Build (PowerShell) |
| :--- | :--- | :--- | :--- |
| **Web & PWA** | HTML5 + Manifest + Service Worker | Installable PWA (`Chrome/Edge/Safari/Firefox`) | `npm run build:web` |
| **Windows** | Electron + `electron-builder` | Portable `.exe` & Installer NSIS `.exe` (`dist/`) | `npm run build:win` |
| **Linux** | Electron + `electron-builder` | `.AppImage` & `.deb` (via Linux / GitHub Actions) | `npm run build:linux` |
| **macOS** | Electron + `electron-builder` | `.dmg` (via macOS / GitHub Actions) | `npm run build:mac` |
| **Android** | Capacitor (`android/`) | `.apk` & `.aab` (Gradle / Android Studio) | `npm run build:android:apk` / `npm run build:android:aab` |
| **iOS** | Capacitor (`ios/`) | Proyek Xcode siap build `.ipa` | `npm run ios:prepare` lalu `npm run cap:ios:open` (di macOS) |

### Otomatisasi Cloud Build (GitHub Actions)
Workflow [.github/workflows/multiplatform-build.yml](.github/workflows/multiplatform-build.yml) telah disiapkan untuk membangun artefak Windows (`.exe`), Linux (`.AppImage`/`.deb`), macOS (`.dmg`), dan Android (`.apk`/`.aab`) secara otomatis di cloud GitHub.

