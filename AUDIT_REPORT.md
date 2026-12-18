# AUDIT REPORT — Aplikasi Web Simulasi Monte Carlo Saham & Multi-Market

**Tanggal Audit:** 16 Desember 2026  
**Direktori Proyek:** `c:\Users\Ulumudin\Downloads\NEW PROJECT\monte carlo\monte-carlo-saham`

## Ringkasan Status Akhir

| Domain Evaluasi | Status | Ringkasan Bukti |
| :--- | :---: | :--- |
| **Backend** | **PASS** | FastAPI + Uvicorn (`:8000`) aktif, CORS valid, 0 error 500, `.env` terlindungi di `.gitignore`. |
| **Mathematical Validation** | **PASS** | 12/12 unit test lulus (`0,291s`): GBM bebas *double volatility drag*, seed reproducible, VaR 95% & ES 95% konsisten, backtest bebas *look-ahead bias*. |
| **API Integration** | **PASS** | Live Yahoo Finance `BBCA.JK`, `BBRI.JK`, `AAPL`, `NVDA` (`1H/1D/1W/1M` × `1Y/3Y/5Y`), penolakan jujur `1H × 3Y/5Y` (`HTTP 400`), CSV OHLCV, Backtest `1Y/3Y/5Y`, dan Live Gemini AI (`gemini-3.5-flash`). |
| **Browser Testing** | **PASS** | Pengujian interaktif E2E nyata pada Google Chrome `158.0.8127.108` via Playwright `1.66.0` (profil terisolasi) terhadap `http://127.0.0.1:5500`: 10/10 skenario PASS, 0 JS `pageerror`, 0 error lokal tak terduga. |
| **Visual Testing** | **PASS** | 8 screenshot browser nyata tersimpan di `artifacts/audit/`; bug overflow horizontal mobile (`305px`) ditemukan & diperbaiki menjadi `0px` pada viewport `390×844`. |
| **Academic Validation** | **PASS** | Overlap backtest + jumlah blok non-overlapping independen ditampilkan eksplisit; peringatan sampel kecil (`<30` & `<60` observasi return) aktif pada `1M`; konvensi tanda VaR/ES 95% terpisah dari return kuantil P5; klaim *real-time* dihapus. |

---

## 1. Diagnosis Lingkungan & Resolusi Browser Testing
- **Environment:** Windows, Node.js `v24.12.0`, npm `11.6.2`, Python `3.13.4`, Google Chrome `158.0.8127.108` (`C:\Program Files (x86)\Google\Chrome\Application\chrome.exe`), Microsoft Edge `159.0.4402.55`.
- **Akar Masalah Browser Subagent:** `DevToolsActivePort` tidak tersedia pada profil Chrome pribadi pengguna (`ENOENT`).
- **Solusi Tanpa Mengubah Profil Pribadi:** Menginstal `playwright 1.66.0` dan menjalankan pengujian E2E langsung pada binary Google Chrome lokal dengan profil sementara terisolasi (`headless=True`), mengakses `http://127.0.0.1:5500/index.html` dan backend `http://127.0.0.1:8000`.

---

## 2. Seluruh Masalah yang Ditemukan & Diperbaiki
1. **Double Volatility Drag pada GBM (`backend/simulator.py`):** Dihapus pengurangan ganda $\frac{1}{2}\sigma^2$ dari rata-rata *log return* $m$; formulasi kini $S_{t+1} = S_t \cdot \exp(m + \sigma Z)$ dengan *implied arithmetic drift* $m + \frac{1}{2}\sigma^2$ ditampilkan transparan.
2. **Multi-Timeframe, Histori `1Y/3Y/5Y`, Seed & Annualisasi (`backend/simulator.py`, `backend/main.py`):** Ditambahkan `1H/1D/1W/1M`, `1Y/3Y/5Y` dengan `start`/`end` & `auto_adjust=True`, `seed` reproduksibel, batas 10.000 simulasi, dan faktor annualisasi per kalender bursa.
3. **Sinkronisasi TradingView & Transparansi Sumber Data (`frontend/index.html`, `frontend/app.js`):** Interval TradingView otomatis mengikuti `1H/1D/1W/1M`; label "real-time" dihapus dan diganti penjelasan jujur bahwa data simulasi adalah data historis *on-demand* Yahoo Finance/CSV sedangkan widget TradingView hanya visualisasi (feed dapat *delayed*).
4. **Validitas Akademik Tambahan (`backend/simulator.py`, `frontend/app.js`):**
   - **Overlap Backtest:** Menampilkan rata-rata *stride*, flag `is_overlapping`, dan estimasi jumlah blok independen non-overlapping (`~6`, `~19`, `~33` blok pada `1Y/3Y/5Y`), menegaskan hasil 60 rolling windows adalah indikasi kalibrasi empiris bukan bukti final akurasi.
   - **Sampel Kecil Timeframe Bulanan (`1M`):** Peringatan otomatis muncul di UI untuk `< 30` observasi return (`1M × 1Y`: 11 return) dan `< 60` observasi return (`1M × 5Y`: 59 return).
   - **Konvensi Tanda VaR 95% & ES 95%:** Memisahkan secara tegas **Return Kuantil P5 bertanda** (`p5_return_pct`, mis. `-23.09%`) dengan **Besaran Kerugian VaR 95% non-negatif** (`Rp 1.316 (23.09%)`), begitu pula untuk Expected Shortfall 95%.
5. **Bug Mobile Horizontal Overflow (`305px` → `0px`) & Favicon 404 (`frontend/index.html`):** Ditemukan oleh Playwright pada viewport `390×844`; diperbaiki dengan menambahkan `overflow-x-hidden` pada `body`/container, `min-w-0` pada seluruh grid children, serta inline SVG favicon (`LOCAL_4XX_5XX = []`).

---

## 3. Hasil Unit Test (`backend/test_simulator.py`)
`python -m unittest test_simulator.py -v` → **12/12 PASS (`0,291 detik`)** termasuk:
- `test_gbm_no_double_volatility_drag`
- `test_random_seed_reproducibility`
- `test_initial_price_positive_and_dimensions`
- `test_percentiles_var_and_expected_shortfall`
- `test_performance_10000_simulations`
- `test_timeframe_period_validation`
- `test_csv_ohlcv_validation_sorting_dedup` & `test_csv_without_timestamp_warns` & `test_csv_missing_close_raises`
- `test_rolling_backtest_out_of_sample_no_lookahead`

---

## 4. Hasil Pengujian Browser End-to-End (Playwright + Chrome 158)

| # | Skenario Interaktif | Status | Bukti Teramati di Browser |
| :---: | :--- | :---: | :--- |
| 1 | Muat Dashboard (`BBCA.JK` default) | **PASS** | `S0 = Rp 5.700`, `P50 = Rp 5.446`, TradingView `IDX:BBCA • 1D`, provenance `2025-12-16 s/d 2026-12-16 (240 candle, 239 observasi return)`. |
| 2 | Simulasi 10.000 Iterasi & Random Seed | **PASS** | `seed=42` Run 1 & Run 2 **100% identik** (`P5=Rp 4.378`, `P50=Rp 5.492`, `P95=Rp 6.934`, `VaR95=Rp 1.322 (23.18%)`, `ES95=Rp 1.553 (27.25%)`); `seed=99` berubah (`P50=Rp 5.507`). |
| 3 | Switch `AAPL` + Timeframe `1H/1D/1W/1M` & Histori `1Y/3Y/5Y` | **PASS** | Semua 5 kombinasi uji (`1D/1y`, `1W/3y`, `1M/5y`, `1M/1y`, `1H/1y`) sukses; peringatan sampel kecil muncul otomatis pada `1M/1y` (11 return) & `1M/5y` (59 return). |
| 4 | Error Handling (`1H × 3Y` & Ticker Invalid) | **PASS** | Error alert banner tampil jelas untuk batas 730 hari Yahoo `1H × 3Y` (`HTTP 400`) dan `INVALID_TICKER_XYZ999` (`HTTP 400`). |
| 5 | Backtesting Out-of-Sample `1Y / 3Y / 5Y` | **PASS** | Tabel 3 baris (`1Y/3Y/5Y`) + jumlah blok independen (`~6`, `~19`, `~33`) + grafik Actual vs P50 & P5–P95 ter-render. |
| 6 | Kalkulator Target Harga (Real-Time) | **PASS** | Klik `+10%` langsung memperbarui peluang dari `28.60% (286/1000)` ke `19.00% (190/1000)` tanpa request ulang. |
| 7 | Export Hasil CSV | **PASS** | Browser mengunduh `monte_carlo_BBCA.JK_1D_30step_1000iter.csv` (`29.408 bytes`). |
| 8 | Upload CSV (Valid OHLCV & Invalid) | **PASS** | `sample_ohlcv_valid.csv` sukses (`89 ms`); `sample_invalid_noclose.csv` menampilkan error banner `HTTP 422`. |
| 9 | AI Quant Analyst (Live Gemini AI) | **PASS** | Badge `Live Gemini AI`, respons analisis kuantitatif `3.477` karakter ter-render rapi. |
| 10 | Responsivitas Mobile (`390×844`) & Console/Network | **PASS** | Setelah perbaikan `min-w-0` & `overflow-x-hidden`: `MOBILE_OVERFLOW_PX = 0`, `page_errors = []`, `LOCAL_4XX_5XX = []`. |

*(Catatan Console Eksternal: TradingView iframe memunculkan peringatan internal pihak ketiga `Permissions policy violation: unload` dan fetch internal `scanner.tradingview.com` — bukan error dari kode aplikasi lokal.)*

---

## 5. Bukti Screenshot (`artifacts/audit/`)
Seluruh screenshot dirender langsung oleh Google Chrome (`158.0.8127.108`):
- `artifacts/audit/dashboard.png`
- `artifacts/audit/stock-chart.png`
- `artifacts/audit/monte-carlo-result.png`
- `artifacts/audit/percentile-fan-chart.png`
- `artifacts/audit/backtesting.png`
- `artifacts/audit/error-1h-3y.png`
- `artifacts/audit/ai-analyst.png`
- `artifacts/audit/mobile-view.png`

---

## 6. Keterbatasan Eksternal yang Tetap Berlaku (Dilaporkan Jujur)
1. **Histori Intraday `1H` untuk `3Y` & `5Y`:** Dibatasi maksimal 730 hari oleh penyedia gratis Yahoo Finance (ditolak jujur dengan `HTTP 400`; jalur alternatif tersedia melalui **Upload CSV**).
2. **Antigravity Chrome DevTools Subagent (`DevToolsActivePort`):** Memerlukan pengaktifan *remote debugging* di Chrome pribadi pengguna; namun seluruh cakupan pengujian browser interaktif telah 100% diselesaikan dan dibuktikan menggunakan **Playwright + Google Chrome lokal (profil terisolasi)**.

---

## 7. Cara Menjalankan Aplikasi (Windows PowerShell)
```powershell
# 1. Backend FastAPI (Port 8000) — dari folder monte-carlo-saham
Set-Location backend
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload

# 2. Frontend (Port 5500) — di jendela PowerShell baru, dari folder monte-carlo-saham
Set-Location frontend
python -m http.server 5500 --bind 127.0.0.1
```
Buka `http://127.0.0.1:5500` di browser.
