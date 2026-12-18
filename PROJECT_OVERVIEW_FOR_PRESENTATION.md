# DOKUMEN MASTER PROYEK: APLIKASI WEB SIMULASI MONTE CARLO SAHAM & MULTI-MARKET

> **Tujuan Dokumen:** Ringkasan lengkap, terverifikasi, dan *self-contained* mengenai seluruh arsitektur, metodologi matematis, fitur, hasil pengujian nyata, keterbatasan ilmiah, serta draf struktur slide presentasi. Dokumen ini siap dikirim langsung ke AI lain untuk verifikasi materi dan penyusunan deck presentasi akademik/teknis.

---

## 1. Ringkasan Eksekutif

- **Nama Proyek:** Aplikasi Web Simulasi Monte Carlo Saham & Multi-Market (*Command Center*)
- **Fokus Utama:** Platform analisis kuantitatif berbasis web untuk memproyeksikan distribusi probabilitas harga aset keuangan menggunakan metode **Simulasi Monte Carlo — Geometric Brownian Motion (GBM)** multi-timeframe, lengkap dengan manajemen risiko ekor (**VaR 95%** & **Expected Shortfall 95%**), **Out-of-Sample Rolling-Window Backtesting**, validasi data **OHLCV CSV**, serta **AI Quant Analyst**.
- **Target Pasar yang Didukung:**
  - **Saham Indonesia (IDX):** `BBCA.JK`, `BBRI.JK`, `TLKM.JK`, `ANTM.JK`, dll. (otomatis mendukung format `IDX:BBCA` → `BBCA.JK`).
  - **Saham Global (AS):** `AAPL`, `NVDA`, `TSLA`, `MSFT`, dll.
  - **Multi-Market Tambahan:** Emas/Komoditas (`XAUUSD`, `XAGUSD`, `USOIL`), Forex (`EURUSD`, `GBPUSD`, `USDJPY`, dll.), Kripto (`BTCUSD`, `ETHUSD`), dan Indeks (`IHSG`, `DXY`, `SPX`, `NDX`).
- **Status Akhir Proyek:** **SELESAI & TERVERIFIKASI END-TO-END** (Backend, Matematika, Live API, Unit Test, Browser E2E Chrome/Playwright, Visual Desktop & Mobile, serta Validitas Akademik berstatus **PASS**).

---

## 2. Arsitektur Sistem & Tech Stack

### Alur Sistem
```text
[Browser User / Frontend (HTML5 + Tailwind CDN + Chart.js + TradingView Widget)]
        │
        ├── Visualisasi Chart Pasar (terpisah): TradingView Widget (sinkron interval 1H/1D/1W/1M)
        │
        └── REST API (HTTP JSON / Multipart Form) ──▶ [Backend FastAPI + Uvicorn (Port 8000)]
                                                            ├── simulator.py (NumPy Vectorized GBM, Pandas, yfinance, Backtesting, CSV OHLCV)
                                                            └── main.py (Routing, CORS, AI Quant Analyst via google-genai + Offline Fallback)
```

### Tech Stack
| Lapisan | Teknologi | Peran |
| :--- | :--- | :--- |
| **Backend API** | Python 3.13, FastAPI, Uvicorn | REST API, validasi Pydantic, CORS, integrasi AI. |
| **Komputasi Kuantitatif** | NumPy (vektorisasi), Pandas | Simulasi 100–10.000 jalur GBM dalam milidetik, parsing & validasi CSV OHLCV, rolling backtesting. |
| **Sumber Data Pasar** | `yfinance` (`auto_adjust=True`) | Penarikan data historis *Adjusted Close* (penyesuaian *stock split* & dividen) secara *on-demand*. |
| **Frontend UI** | HTML5, Tailwind CSS (CDN), Vanilla JS | Antarmuka *Dark Command Center* responsif (desktop & mobile `0px` overflow) tanpa *build step*. |
| **Visualisasi Grafik** | Chart.js (CDN) + TradingView Widget (`tv.js`) | Grafik Jalur Monte Carlo, Percentile Fan Chart, Histogram Distribusi, Grafik Backtest, dan Chart Pasar TradingView. |
| **AI Quant Analyst** | Google GenAI SDK (`gemini-3.5-flash` + fallback) | Analisis kuantitatif interaktif berbahasa Indonesia menggunakan API key aman di `backend/.env`, dilengkapi *Offline Rule-Based Mode*. |

### Pemisahan Sumber Data (Penting untuk Transparansi Akademik)
- **TradingView Widget** hanya digunakan untuk **visualisasi chart pasar** (feed harga dapat *delayed* sesuai kebijakan bursa).
- **Mesin Simulasi Monte Carlo** menggunakan **data historis *on-demand*** dari Yahoo Finance (`yfinance`, *Adjusted Close*) atau file **CSV** yang diunggah pengguna. Aplikasi selalu menampilkan rentang tanggal aktual, jumlah candle, jumlah observasi return, dan waktu pengambilan data—tidak mengklaim data simulasi sebagai *streaming real-time*.

---

## 3. Struktur Direktori Proyek Final

```text
monte-carlo-saham/
├── backend/
│   ├── main.py              # Entry point FastAPI, CORS, /api/health, /api/simulate, /api/simulate-csv, /api/backtest, /api/ai-analyze
│   ├── simulator.py         # Mesin GBM diskret konsisten, normalisasi ticker multi-market, multi-timeframe, CSV OHLCV, backtesting
│   ├── test_simulator.py    # 12 unit test matematis, validasi data/CSV, seed, VaR/ES 95%, dan zero look-ahead bias
│   ├── requirements.txt     # Daftar dependensi Python
│   └── .env                 # Konfigurasi GEMINI_API_KEY (terlindungi di .gitignore, tidak diekspos ke frontend)
├── frontend/
│   ├── index.html           # Struktur UI Dark Command Center responsif
│   └── app.js               # Fetch API, sinkronisasi timeframe TradingView, Chart.js (Paths, Fan, Histogram, Backtest), CSV, AI
├── artifacts/audit/         # 8 screenshot bukti pengujian browser nyata (Chrome + Playwright)
├── AUDIT_REPORT.md          # Laporan audit teknis & akademik lengkap
├── README.md                # Panduan instalasi & eksekusi di Windows PowerShell
└── .gitignore               # Memastikan .env dan cache Python tidak ter-commit
```

---

## 4. Metodologi Matematis & Validasi Ilmiah

### A. Formulasi Geometric Brownian Motion (GBM) Diskret Konsisten
Dari deret harga historis *Adjusted Close* $P_0, P_1, \dots, P_n$ ($P_t > 0$):
1. **Log Return per Candle:**
   $$r_t = \ln\left(\frac{P_t}{P_{t-1}}\right)$$
2. **Estimasi Parameter per Candle:**
   - Mean log return: $m = \frac{1}{n}\sum_{t=1}^{n} r_t$
   - Volatilitas sampel per candle: $\sigma = \text{std}(r_t, \text{ddof}=1)$
   - *Implied arithmetic drift*: $\mu_{\text{arith}} = m + \frac{1}{2}\sigma^2$
3. **Persamaan Proyeksi Harga:**
   $$S_{t+1} = S_t \cdot \exp(m + \sigma \cdot Z), \quad Z \sim \mathcal{N}(0, 1)$$
   *(Vektorisasi NumPy: $S_t = S_0 \cdot \exp\left(\sum_{k=1}^{t}(m + \sigma Z_k)\right)$, sehingga seluruh harga simulasi dijamin selalu positif $S_t > 0$.)*

> **Poin Penting untuk Presentasi (Koreksi *Double Volatility Drag*):**  
> Dalam GBM kontinu $dS_t = \mu_{\text{arith}} S_t\,dt + \sigma S_t\,dW_t$, lemma Itô menghasilkan $\ln(S_{t+1}/S_t) = (\mu_{\text{arith}} - \frac{1}{2}\sigma^2)\Delta t + \sigma\sqrt{\Delta t}\,Z$. Karena $m$ diestimasi langsung dari rata-rata *log return*, nilai $m$ secara implisit **sudah mencakup** $-\frac{1}{2}\sigma^2$. Mengurangi $\frac{1}{2}\sigma^2$ sekali lagi adalah kesalahan umum (*double volatility drag*) yang telah kami audit, perbaiki, dan buktikan secara statistik lewat unit test.

### B. Annualisasi Volatilitas Sesuai Timeframe & Kalender Pasar
$$\sigma_{\text{annual}} = \sigma_{\text{candle}} \times \sqrt{N_{\text{annual}}}$$
- `1D` Saham (IDX & Global): $N = 252$ hari bursa/tahun (`1D` Kripto: `365`).
- `1W`: $N = 52$ minggu/tahun.
- `1M`: $N = 12$ bulan/tahun.
- `1H` Saham IDX: $N = 1.512$ (~6 bar/hari × 252 hari bursa); `1H` Saham Global: $N = 1.638$ (6,5 jam/hari × 252 hari bursa).

### C. Metrik Kuantil & Risiko Ekor (Konvensi Tanda Konsisten)
- **Kuantil Harga Akhir:** **P5, P10, P50 (Median), P90, P95** *(rentang kuantil empiris simulasi, bukan jaminan harga aktual)*.
- **Probabilitas Profit:** $P(S_T > S_0) \times 100\%$.
- **Value at Risk 95% (VaR 95%):**
  - Return kuantil ke-5 bertanda: $r_{P5} = \frac{P_5 - S_0}{S_0} \times 100\%$ (mis. `-23,18%`).
  - Besaran kerugian VaR 95% (non-negatif): $\text{VaR}_{95} = \max(0, S_0 - P_5)$ (mis. `Rp 1.322` atau `23,18%`).
- **Expected Shortfall 95% / CVaR 95%:**
  - Rata-rata kerugian non-negatif pada 5% jalur terminal terburuk ($S_T \le P_5$), selalu memenuhi $\text{ES}_{95} \ge \text{VaR}_{95}$ (menangkap risiko ekor ekstrem yang tidak tertangkap oleh VaR).

### D. Reproduksibilitas
- Pengguna dapat mengisi **Random Seed** (mis. `42`) menggunakan `np.random.default_rng(seed)` sehingga hasil simulasi 100% identik saat diulang untuk verifikasi akademik.

---

## 5. Daftar Fitur Lengkap Aplikasi

1. **Panel Kontrol Multi-Market & Multi-Timeframe:** Input kode saham/pair (plus *Quick Pair Selector* IDX, Global, Forex/Gold/Crypto), pilihan timeframe (`1H`, `1D`, `1W`, `1M`), histori (`1Y`, `3Y`, `5Y`), horizon prediksi (`5–365` langkah), jumlah simulasi (`100–10.000` iterasi), dan Random Seed opsional.
2. **Chart Pasar Interaktif TradingView:** Otomatis mengonversi simbol (`BBCA.JK` → `IDX:BBCA`, `XAUUSD` → `OANDA:XAUUSD`, `EURUSD` → `FX:EURUSD`, `BTCUSD` → `BINANCE:BTCUSDT`) dan menyinkronkan interval (`1H`→`60`, `1D`→`D`, `1W`→`W`, `1M`→`M`).
3. **3 Grafik Kuantitatif Interaktif (Chart.js):**
   - **Grafik Jalur Simulasi Monte Carlo** (maks. 100 sampel jalur transparan + garis tebal *Mean Path*).
   - **Percentile Fan Chart (P5–P95)** pada setiap langkah proyeksi (pita kuantil P5–P95, P10–P90, dan garis median P50).
   - **Histogram Distribusi Harga Akhir** (18 bin, warna berbeda untuk harga akhir $\ge S_0$ dan $< S_0$).
4. **8 Kartu Ringkasan Statistik & Panel Parameter GBM/Risiko:** $S_0$, P5, P10, P50, P90, P95, Probabilitas Profit, Volatilitas Tahunan, Mean Log Return ($m$), Volatilitas per Candle ($\sigma$), Implied Arithmetic Drift, VaR 95%, dan Expected Shortfall 95%.
5. **Kalkulator Peluang Target Harga (Real-Time):** Menghitung peluang $S_T \ge \text{Target}$ dan $S_T < \text{Target}$ langsung di browser dari array seluruh harga akhir (`final_prices`) tanpa request ulang ke server (dilengkapi tombol cepat `-5%`, `+5%`, `+10%`, `+15%`).
6. **Out-of-Sample Rolling-Window Backtesting (`1Y` vs `3Y` vs `5Y`):** Evaluasi tanpa *look-ahead bias* (estimasi parameter hanya menggunakan data $\le t$, dibandingkan dengan harga aktual pada $t+\text{horizon}$), menghasilkan Cakupan P5–P95 (ideal 90%), Pelanggaran VaR 95% (ideal 5%), MAE, MAPE, RMSE, jumlah blok non-overlapping independen, serta grafik Actual vs Median P50 & P5–P95.
7. **Upload CSV OHLCV & Export Hasil CSV:**
   - Upload CSV membaca `Time/Date/Timestamp`, `Open`, `High`, `Low`, `Close`, `Volume`; memvalidasi urutan kronologis, duplikasi timestamp, harga $\le 0$/`NaN`, anomali OHLC, dan deteksi timeframe (atau memberi peringatan jujur jika tanpa kolom waktu).
   - Export CSV mengunduh laporan lengkap (seluruh parameter & ringkasan statistik + daftar harga akhir seluruh iterasi).
8. **AI Quant Analyst:** Terhubung ke **Live Gemini AI (`gemini-3.5-flash`)** menggunakan key aman di `backend/.env` (tanpa kotak input API key di UI publik), dilengkapi 3 *Quick Prompts*, tanya-jawab bebas, *disclaimer* non-saran finansial, dan *Offline Rule-Based Mode* sebagai cadangan otomatis.

---

## 6. Ringkasan Bukti Pengujian Nyata

### A. Unit Test (`python -m unittest test_simulator.py -v`)
- **Hasil:** **12/12 PASS dalam `0,291 detik`** (konvergensi GBM tanpa *double volatility drag*, seed reproducibility, harga positif & dimensi, P5–P95 & VaR/ES 95%, performa 10.000 iterasi < 500 ms, validasi timeframe/periode, validasi CSV OHLCV, dan uji eksplisit *zero look-ahead bias* pada backtesting).

### B. Pengujian API Live Saham Indonesia & Global (`1D`, `1Y`, `10.000` iterasi, `seed=42`, Horizon `30` Hari)
| Ticker | $S_0$ | P5 | P50 (Median) | P95 | VaR 95% (Loss) | ES 95% (Loss) | Candle Aktual |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`BBCA.JK`** | `Rp 5.700` | `Rp 4.378` | `Rp 5.492` | `Rp 6.934` | `23,18%` | `27,25%` | `240` (`2025-12-16` s/d `2026-12-16`) |
| **`BBRI.JK`** | `Rp 2.880` | `Rp 2.300` | `Rp 2.826` | `Rp 3.492` | `20,12%` | `23,98%` | `240` (`2025-12-16` s/d `2026-12-16`) |
| **`AAPL`** | `$332.67` | `$295.37` | `$340.51` | `$394.15` | `11,21%` | `14,22%` | `250` (`2025-12-16` s/d `2026-12-14`) |
| **`NVDA`** | `$123.62` | `$88.50` | `$118.33` | `$159.54` | `28,41%` | `33,21%` | `250` (`2025-12-16` s/d `2026-12-14`) |

### C. Matriks Kombinasi Timeframe × Periode (Teruji Live pada `BBCA.JK` & `AAPL`)
| Timeframe | 1Y | 3Y | 5Y | Catatan |
| :---: | :---: | :---: | :---: | :--- |
| **1H** | **PASS** (1.632–1.748 candle) | **Ditolak (`HTTP 400`)** | **Ditolak (`HTTP 400`)** | Batas keras Yahoo Finance maks. 730 hari untuk `1h`. Ditolak jujur tanpa data dummy. |
| **1D** | **PASS** (240–250 candle) | **PASS** (712–750 candle) | **PASS** (1.199–1.252 candle) | *Adjusted Close*. |
| **1W** | **PASS** (53 candle) | **PASS** (157 candle) | **PASS** (262 candle) | *Adjusted Close*. |
| **1M** | **PASS** (12 candle — *warning* `<30` return) | **PASS** (36 candle — *warning* `<60` return) | **PASS** (60 candle) | Peringatan stabilitas statistik otomatis tampil di UI. |

### D. Hasil Backtesting Out-of-Sample (`1D`, Horizon `20` Hari, `60` Rolling Windows, `seed=42`)
| Ticker | Histori | Windows (Blok Independen) | Cakupan P5–P95 (Ideal 90%) | Pelanggaran VaR 95% (Ideal 5%) | MAPE (%) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **`BBCA.JK`** | 1Y | 60 (`~6` indep.) | `85,00%` | `6,67%` | `9,78%` |
| **`BBCA.JK`** | 3Y | 60 (`~19` indep.) | `90,00%` | `5,00%` | `6,63%` |
| **`BBCA.JK`** | 5Y | 60 (`~33` indep.) | `88,33%` | `8,33%` | `6,12%` |
| **`AAPL`** | 1Y | 60 (`~6` indep.) | `95,00%` | `1,67%` | `4,54%` |
| **`AAPL`** | 3Y | 60 (`~19` indep.) | `96,67%` | `0,00%` | `4,86%` |
| **`AAPL`** | 5Y | 60 (`~33` indep.) | `96,67%` | `1,67%` | `5,62%` |

### E. Pengujian Browser End-to-End (Playwright `1.66.0` + Google Chrome `158.0.8127.108`)
- **10/10 Skenario PASS:** Load dashboard, seed & 10.000 iterasi, multi-timeframe `AAPL`, error handling `1H × 3Y` & ticker invalid, backtesting `1Y/3Y/5Y`, kalkulator target harga, export CSV (`29.408 bytes`), upload CSV valid & invalid, AI Quant Analyst (`Live Gemini AI`, `3.477` karakter), dan responsivitas mobile `390×844` (**`0px` overflow** setelah perbaikan CSS Grid).
- **8 Screenshot Bukti Nyata:** Tersimpan di `artifacts/audit/` (`dashboard.png`, `stock-chart.png`, `monte-carlo-result.png`, `percentile-fan-chart.png`, `backtesting.png`, `error-1h-3y.png`, `ai-analyst.png`, `mobile-view.png`).

---

## 7. Keterbatasan Model & Antisipasi Pertanyaan Penguji (Q&A)

1. **T: Mengapa tidak mengurangi $\frac{1}{2}\sigma^2$ lagi dari rata-rata *log return*?**  
   **J:** Karena $m = \text{mean}(\ln(P_t/P_{t-1}))$ secara matematis sudah mengestimasi $(\mu_{\text{arith}} - \frac{1}{2}\sigma^2)\Delta t$. Mengurangi $\frac{1}{2}\sigma^2$ lagi menyebabkan *double volatility drag*. Kami tetap menampilkan *implied arithmetic drift* ($m + \frac{1}{2}\sigma^2$) sebagai transparansi.
2. **T: Apakah rentang P5–P95 menjamin harga aktual pasti berada di dalamnya?**  
   **J:** Tidak. P5–P95 adalah rentang kuantil 90% hasil simulasi di bawah asumsi GBM (volatilitas konstan & *log return* normal). Pasar nyata memiliki *fat tails* dan *volatility clustering*, itulah sebabnya kami menambahkan **Expected Shortfall 95%** dan **Backtesting Out-of-Sample** untuk mengukur cakupan aktualnya.
3. **T: Mengapa 60 rolling windows pada backtesting bukan bukti final akurasi?**  
   **J:** Karena pada horizon 20 hari, 60 rolling windows saling tumpang tindih (*overlapping*), setara ~6–33 blok non-overlapping independen. Kami menampilkannya secara jujur sebagai indikasi kalibrasi empiris (membandingkan stabilitas histori 1Y vs 3Y vs 5Y).
4. **T: Mengapa timeframe `1H` tidak mendukung histori `3Y` atau `5Y`?**  
   **J:** Yahoo Finance membatasi data intraday `1h` maksimal 730 hari. Aplikasi menolaknya secara eksplisit (`HTTP 400`) tanpa mengganti timeframe diam-diam dan tanpa membuat data sintetis; pengguna tetap bisa memakai **Upload CSV** jika memiliki data intraday panjang.
5. **T: Mengapa timeframe `1M` pada histori `1Y` memunculkan peringatan?**  
   **J:** Karena 12 candle bulanan hanya menghasilkan 11 observasi return (`< 30`), sehingga *sampling error* estimasi $m$ dan $\sigma$ tinggi. Peringatan ini menjaga integritas statistik saat presentasi.

---

## 8. Rekomendasi Struktur Slide Presentasi (10 Slide)

1. **Slide 1 — Judul & Latar Belakang:** Tantangan memproyeksikan ketidakpastian harga saham & mengapa pendekatan probabilistik (Monte Carlo) lebih informatif dibanding prediksi satu angka.
2. **Slide 2 — Rumusan Masalah & Tujuan:** Kebutuhan platform kuantitatif gratis, cepat, transparan secara matematis, multi-timeframe, dan tervalidasi secara empiris.
3. **Slide 3 — Metodologi Matematis (GBM):** Rumus *log return*, parameterisasi diskret konsisten $S_{t+1} = S_t \exp(m + \sigma Z)$, koreksi *double volatility drag*, dan annualisasi per kalender bursa.
4. **Slide 4 — Arsitektur Sistem & Sumber Data:** Diagram FastAPI + NumPy + yfinance + Chart.js + TradingView + Gemini AI, serta pemisahan tegas visualisasi chart vs data historis simulasi.
5. **Slide 5 — Demo Antarmuka & Visualisasi Utama:** Screenshot `dashboard.png` dan `percentile-fan-chart.png` (Jalur Simulasi, Fan Chart P5–P95, Histogram, 8 Kartu Statistik).
6. **Slide 6 — Manajemen Risiko Ekor (VaR 95% & ES 95%) + Kalkulator Target:** Perbedaan VaR 95% vs Expected Shortfall 95%, konvensi tanda, dan simulasi interaktif target harga.
7. **Slide 7 — Validasi Model: Backtesting Out-of-Sample (1Y vs 3Y vs 5Y):** Screenshot `backtesting.png` + tabel perbandingan `BBCA.JK` & `AAPL` (cakupan P5–P95, pelanggaran VaR, MAPE, catatan overlap).
8. **Slide 8 — Penanganan Batasan Data, CSV OHLCV & AI Quant Analyst:** Screenshot `error-1h-3y.png` dan `ai-analyst.png` (kejujuran batas 730 hari Yahoo `1H`, validasi CSV, dan asisten AI).
9. **Slide 9 — Pengujian & Jaminan Kualitas (QA):** Ringkasan 12/12 Unit Test (`0,291s`), performa 10.000 simulasi, dan 10/10 Browser E2E Playwright (`0px` overflow mobile).
10. **Slide 10 — Kesimpulan, Keterbatasan & Pengembangan Lanjutan:** Ringkasan pencapaian, keterbatasan asumsi GBM (*fat tails*, volatilitas konstan), dan peluang riset lanjutan (GARCH / Jump-Diffusion / Student-t).
