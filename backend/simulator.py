from __future__ import annotations

import io
from datetime import datetime, timedelta, timezone
from typing import Any

import numpy as np
import pandas as pd
import yfinance as yf


class InsufficientDataError(ValueError):
    """Raised when historical price data is missing or has too few valid candles."""


class DataAvailabilityError(ValueError):
    """Raised when a requested timeframe/period combination is unsupported by the data provider."""


class MissingCloseColumnError(ValueError):
    """Raised when an uploaded CSV file does not contain a 'close' column."""


TIMEFRAME_TO_YF_INTERVAL: dict[str, str] = {
    "1H": "1h",
    "1D": "1d",
    "1W": "1wk",
    "1M": "1mo",
}

TIMEFRAME_LABELS: dict[str, dict[str, str]] = {
    "1H": {"unit": "Jam", "prefix": "J+", "per_candle": "per Jam"},
    "1D": {"unit": "Hari", "prefix": "H+", "per_candle": "per Hari"},
    "1W": {"unit": "Minggu", "prefix": "M+", "per_candle": "per Minggu"},
    "1M": {"unit": "Bulan", "prefix": "B+", "per_candle": "per Bulan"},
}

PERIOD_DAYS_MAP: dict[str, int | None] = {
    "6mo": 182,
    "1y": 365,
    "2y": 730,
    "3y": 365 * 3,
    "5y": 365 * 5,
    "10y": 365 * 10,
    "max": None,
    "custom": None,
}

# Yahoo Finance hard limit for 1h intraday data is 730 days
YF_INTRADAY_1H_MAX_DAYS = 730

FIAT_CURRENCIES = {
    "USD", "EUR", "GBP", "JPY", "AUD", "CAD", "CHF", "NZD",
    "IDR", "SGD", "HKD", "CNY", "CNH", "KRW", "MYR", "THB",
    "PHP", "INR", "TRY", "MXN", "ZAR", "SEK", "NOK", "DKK",
    "PLN", "CZK", "HUF", "BRL", "TWD", "VND",
}

CRYPTO_BASES = {
    "BTC", "ETH", "SOL", "BNB", "XRP", "ADA", "DOGE", "AVAX",
    "DOT", "LINK", "LTC", "TRX", "TON", "SUI", "NEAR", "UNI",
    "APT", "ARB", "OP", "MATIC", "POL", "SHIB", "PEPE", "BCH",
    "XLM", "ATOM", "ICP", "FIL", "HBAR", "AAVE", "ETC", "VET",
    "ALGO", "FTM", "SAND", "MANA", "AXS", "GALA", "RNDR", "INJ",
    "SEI", "TIA", "WIF", "BONK", "FLOKI", "RENDER", "FET", "TAO",
}

COMMODITY_AND_INDEX_MAP = {
    "XAUUSD": "GC=F",
    "XAU/USD": "GC=F",
    "GOLD": "GC=F",
    "GC=F": "GC=F",
    "XAGUSD": "SI=F",
    "XAG/USD": "SI=F",
    "SILVER": "SI=F",
    "SI=F": "SI=F",
    "USOIL": "CL=F",
    "WTI": "CL=F",
    "CRUDE": "CL=F",
    "CL=F": "CL=F",
    "DXY": "DX-Y.NYB",
    "DX-Y.NYB": "DX-Y.NYB",
    "IHSG": "^JKSE",
    "JKSE": "^JKSE",
    "^JKSE": "^JKSE",
    "COMPOSITE": "^JKSE",
    "SPX": "^GSPC",
    "US500": "^GSPC",
    "SP500": "^GSPC",
    "^GSPC": "^GSPC",
    "NDX": "^NDX",
    "NAS100": "^NDX",
    "USTEC": "^NDX",
    "^NDX": "^NDX",
}


def normalize_yfinance_ticker(symbol: str) -> str:
    """Normalize user-friendly market symbols to Yahoo Finance ticker format."""
    cleaned = (symbol or "").strip().upper()
    if not cleaned:
        return ""

    if ":" in cleaned:
        prefix, code = cleaned.split(":", 1)
        code = code.strip()
        if prefix == "IDX":
            if code in {"COMPOSITE", "IHSG", "JKSE"}:
                return "^JKSE"
            return code if code.endswith(".JK") else f"{code}.JK"
        cleaned = code

    if cleaned in COMMODITY_AND_INDEX_MAP:
        return COMMODITY_AND_INDEX_MAP[cleaned]

    if cleaned.endswith(".JK"):
        return cleaned

    if cleaned.endswith("=X") or cleaned.endswith("-USD"):
        return cleaned

    compact = cleaned.replace("/", "")
    if compact in COMMODITY_AND_INDEX_MAP:
        return COMMODITY_AND_INDEX_MAP[compact]

    if compact.endswith("USDT") and len(compact) > 4:
        base = compact[:-4].rstrip("-")
        if base:
            return f"{base}-USD"

    if compact.endswith("USD") and len(compact) > 3:
        base = compact[:-3].rstrip("-")
        if base in CRYPTO_BASES:
            return f"{base}-USD"

    if len(compact) == 6 and compact.isalpha():
        base_ccy, quote_ccy = compact[:3], compact[3:]
        if base_ccy in FIAT_CURRENCIES and quote_ccy in FIAT_CURRENCIES:
            return f"{compact}=X"

    return cleaned


def detect_price_decimals(yf_ticker: str, last_price: float) -> int:
    """Determine appropriate decimal precision for displaying & rounding prices."""
    t = (yf_ticker or "").upper()
    if t.endswith(".JK"):
        return 0
    if t.endswith("=X"):
        if "JPY" in t:
            return 3
        if "IDR" in t or last_price >= 500:
            return 2
        return 5
    if last_price < 0.01:
        return 6
    if last_price < 1.0:
        return 4
    return 2


def get_annualization_factor(timeframe: str, yf_ticker: str) -> tuple[float, str]:
    """Return appropriate annualization factor (candles per year) and explanation."""
    tf = (timeframe or "1D").upper()
    t = (yf_ticker or "").upper()
    is_idx = t.endswith(".JK")
    is_crypto = t.endswith("-USD")
    is_fx_or_fut = t.endswith("=X") or t.endswith("=F")

    if tf == "1M":
        return 12.0, "12 candle bulanan/tahun"
    if tf == "1W":
        return 52.0, "52 candle mingguan/tahun"
    if tf == "1D":
        if is_crypto:
            return 365.0, "365 hari perdagangan/tahun (pasar kripto 24/7)"
        return 252.0, "252 hari bursa/tahun"
    if tf == "1H":
        if is_crypto:
            return 8760.0, "8.760 jam/tahun (24 jam × 365 hari)"
        if is_fx_or_fut:
            return 6048.0, "6.048 jam/tahun (24 jam × 252 hari)"
        if is_idx:
            return 1512.0, "1.512 candle 1H/tahun (~6 bar/hari × 252 hari bursa IDX)"
        return 1638.0, "1.638 candle 1H/tahun (6,5 jam/hari × 252 hari bursa global)"

    return 252.0, "252 periode/tahun"


def validate_timeframe_and_period(
    timeframe: str,
    period: str,
    start_date: str | None = None,
    end_date: str | None = None,
) -> tuple[str, str, int | None]:
    """Validate timeframe & historical period (including 10y, max, and custom dates) without silent substitution."""
    tf = (timeframe or "1D").strip().upper()
    per = (period or "1y").strip().lower()

    if tf not in TIMEFRAME_TO_YF_INTERVAL:
        raise DataAvailabilityError(
            f"Timeframe '{timeframe}' tidak didukung. Pilih salah satu: 1H, 1D, 1W, 1M."
        )

    if per not in PERIOD_DAYS_MAP:
        raise DataAvailabilityError(
            f"Periode historis '{period}' tidak didukung. Pilih salah satu: 6mo, 1y, 2y, 3y, 5y, 10y, max, custom."
        )

    if per == "custom":
        if not start_date or not end_date:
            raise DataAvailabilityError(
                "Mode periode 'custom' memerlukan tanggal mulai (start_date) dan tanggal akhir (end_date) format YYYY-MM-DD."
            )
        try:
            s_dt = datetime.strptime(start_date.strip(), "%Y-%m-%d").replace(tzinfo=timezone.utc)
            e_dt = datetime.strptime(end_date.strip(), "%Y-%m-%d").replace(tzinfo=timezone.utc)
        except ValueError as exc:
            raise DataAvailabilityError(
                "Format tanggal custom tidak valid. Gunakan format YYYY-MM-DD (contoh: 2022-01-01)."
            ) from exc
        if s_dt >= e_dt:
            raise DataAvailabilityError("Tanggal mulai (Start) harus lebih awal dari tanggal akhir (End).")
        span_days = int((e_dt - s_dt).days)
        now_utc = datetime.now(timezone.utc)
        days_from_now = int((now_utc - s_dt).days)
        if tf == "1H" and days_from_now > YF_INTRADAY_1H_MAX_DAYS:
            raise DataAvailabilityError(
                f"Tanggal mulai '{start_date}' melewati batas 730 hari untuk data intraday 1H Yahoo Finance. "
                "Gunakan tanggal dalam 730 hari terakhir untuk 1H, atau ganti timeframe ke 1D/1W/1M."
            )
        return tf, per, span_days

    lookback_days = PERIOD_DAYS_MAP[per]
    if tf == "1H" and (lookback_days is None or lookback_days > YF_INTRADAY_1H_MAX_DAYS):
        raise DataAvailabilityError(
            f"Data intraday 1H untuk periode '{per.upper()}' tidak tersedia di Yahoo Finance "
            "(batas maksimal penyedia untuk interval 1h adalah 730 hari / ~2 tahun). "
            "Pilih periode 6MO/1Y/2Y untuk timeframe 1H, atau gunakan timeframe 1D/1W/1M untuk periode 3Y/5Y/10Y/MAX."
        )

    return tf, per, lookback_days


def fetch_historical_data(
    ticker: str,
    period: str = "1y",
    timeframe: str = "1D",
    start_date: str | None = None,
    end_date: str | None = None,
) -> tuple[np.ndarray, list[str], str, dict[str, Any]]:
    """Fetch adjusted historical closing prices and metadata using yfinance.

    Returns (close_prices, timestamps_iso, yf_ticker, data_metadata).
    """
    tf, per, lookback_days = validate_timeframe_and_period(
        timeframe, period, start_date=start_date, end_date=end_date
    )
    yf_interval = TIMEFRAME_TO_YF_INTERVAL[tf]
    yf_ticker = normalize_yfinance_ticker(ticker)
    if not yf_ticker:
        raise InsufficientDataError("Kode saham / pair tidak boleh kosong.")

    now_utc = datetime.now(timezone.utc)

    try:
        stock = yf.Ticker(yf_ticker)
        if per == "max":
            hist = stock.history(
                period="max",
                interval=yf_interval,
                auto_adjust=True,
            )
        elif per == "custom":
            e_dt = datetime.strptime(end_date.strip(), "%Y-%m-%d")
            end_exclusive = (e_dt + timedelta(days=1)).strftime("%Y-%m-%d")
            hist = stock.history(
                start=start_date.strip(),
                end=end_exclusive,
                interval=yf_interval,
                auto_adjust=True,
            )
        else:
            start_dt = now_utc - timedelta(days=int(lookback_days or 365))
            start_str = start_dt.strftime("%Y-%m-%d")
            end_str = (now_utc + timedelta(days=1)).strftime("%Y-%m-%d")
            hist = stock.history(
                start=start_str,
                end=end_str,
                interval=yf_interval,
                auto_adjust=True,
            )
    except Exception as exc:
        raise InsufficientDataError(
            f"Gagal mengambil data historis untuk '{ticker}' (Yahoo: '{yf_ticker}', "
            f"timeframe: {tf}, periode: {per.upper()}). Detail: {exc}"
        ) from exc

    if hist is None or hist.empty or "Close" not in hist.columns:
        raise InsufficientDataError(
            f"Data historis tidak tersedia untuk '{ticker}' (Yahoo: '{yf_ticker}') "
            f"pada timeframe {tf} dan periode {per.upper()}."
        )

    hist = hist.copy()
    hist = hist[~hist.index.duplicated(keep="last")]
    hist = hist.sort_index()
    close_series = pd.to_numeric(hist["Close"], errors="coerce").dropna()
    close_series = close_series[close_series > 0]

    min_candles = 10
    if len(close_series) < min_candles:
        raise InsufficientDataError(
            f"Data historis untuk '{ticker}' ({yf_ticker}) pada timeframe {tf} dan periode {per.upper()} "
            f"hanya memiliki {len(close_series)} candle valid (minimal {min_candles} candle diperlukan)."
        )

    timestamps = [
        ts.isoformat() if hasattr(ts, "isoformat") else str(ts)
        for ts in close_series.index
    ]
    actual_start = timestamps[0]
    actual_end = timestamps[-1]

    warnings: list[str] = []
    try:
        first_ts = pd.Timestamp(close_series.index[0])
        last_ts = pd.Timestamp(close_series.index[-1])
        actual_span_days = max(0, int((last_ts - first_ts).days))
        if lookback_days is not None and actual_span_days < int(lookback_days * 0.75):
            warnings.append(
                f"Rentang historis aktual ({actual_span_days} hari) lebih pendek dari periode diminta "
                f"({lookback_days} hari) karena keterbatasan riwayat data di Yahoo Finance."
            )
    except Exception:
        pass

    metadata: dict[str, Any] = {
        "source": "Yahoo Finance (yfinance)",
        "yf_ticker": yf_ticker,
        "timeframe": tf,
        "interval": yf_interval,
        "requested_period": per.upper(),
        "actual_start_date": actual_start,
        "actual_end_date": actual_end,
        "candle_count": int(len(close_series)),
        "price_adjustment": "Adjusted Close (auto_adjust=True: stock split & dividen disesuaikan)",
        "fetched_at": now_utc.isoformat(),
        "timeframe_verified": True,
        "warnings": warnings,
    }

    return close_series.to_numpy(dtype=np.float64), timestamps, yf_ticker, metadata


def fetch_historical_closes(ticker: str, period: str = "1y") -> tuple[np.ndarray, str]:
    """Backward-compatible wrapper returning (close_prices, yf_ticker) for daily data."""
    closes, _, yf_ticker, _ = fetch_historical_data(ticker=ticker, period=period, timeframe="1D")
    return closes, yf_ticker


def _parse_timestamp_series(series: pd.Series) -> pd.Series:
    """Parse ISO date strings or Unix timestamps (seconds/milliseconds) into UTC Timestamps."""
    numeric = pd.to_numeric(series, errors="coerce")
    if numeric.notna().sum() >= max(1, int(len(series) * 0.8)):
        median_val = float(numeric.dropna().median())
        unit = "ms" if median_val > 1e11 else "s"
        return pd.to_datetime(numeric, unit=unit, utc=True, errors="coerce")
    return pd.to_datetime(series, utc=True, errors="coerce")


def _infer_timeframe_from_timestamps(ts_series: pd.Series) -> str | None:
    """Infer timeframe label from median candle spacing."""
    if len(ts_series) < 3:
        return None
    diffs_hours = ts_series.diff().dropna().dt.total_seconds() / 3600.0
    diffs_hours = diffs_hours[diffs_hours > 0]
    if diffs_hours.empty:
        return None
    med_h = float(diffs_hours.median())
    if 0.5 <= med_h <= 2.5:
        return "1H"
    if 18.0 <= med_h <= 36.0:
        return "1D"
    if 120.0 <= med_h <= 216.0:
        return "1W"
    if 600.0 <= med_h <= 800.0:
        return "1M"
    return None


def parse_csv_ohlcv(
    file_bytes: bytes,
    expected_timeframe: str | None = None,
) -> tuple[np.ndarray, list[str], dict[str, Any]]:
    """Parse OHLCV CSV (e.g. TradingView export) with full integrity validation."""
    if not file_bytes:
        raise MissingCloseColumnError(
            "File CSV kosong. Pastikan file berisi kolom 'close' (atau 'Close') hasil ekspor TradingView."
        )

    try:
        df = pd.read_csv(io.BytesIO(file_bytes))
    except Exception as exc:
        raise MissingCloseColumnError(
            f"Gagal membaca file CSV. Pastikan format file valid (.csv dengan pemisah koma) "
            f"dan memiliki kolom 'close' atau 'Close'. Detail: {exc}"
        ) from exc

    if df.empty or len(df.columns) == 0:
        raise MissingCloseColumnError(
            "File CSV tidak memiliki data atau header kolom. Pastikan tersedia kolom 'close' atau 'Close'."
        )

    col_lookup = {str(c).strip().lower(): c for c in df.columns}
    close_col = col_lookup.get("close")
    if close_col is None:
        available = ", ".join(str(c) for c in df.columns[:10])
        raise MissingCloseColumnError(
            "Kolom 'close' (case-insensitive) tidak ditemukan pada file CSV. "
            f"Kolom yang terdeteksi: [{available}]. "
            "Petunjuk: Ekspor chart dari TradingView (Export chart data) dan pastikan terdapat kolom 'close' atau 'Close'."
        )

    time_col = None
    for candidate in ("time", "timestamp", "datetime", "date", "tanggal", "tgl"):
        if candidate in col_lookup:
            time_col = col_lookup[candidate]
            break

    open_col = col_lookup.get("open")
    high_col = col_lookup.get("high")
    low_col = col_lookup.get("low")
    vol_col = col_lookup.get("volume") or col_lookup.get("vol")

    detected_columns = [
        name
        for name, col in (
            ("time", time_col),
            ("open", open_col),
            ("high", high_col),
            ("low", low_col),
            ("close", close_col),
            ("volume", vol_col),
        )
        if col is not None
    ]

    warnings: list[str] = []
    work = pd.DataFrame()
    work["close"] = pd.to_numeric(df[close_col], errors="coerce")

    if open_col is not None:
        work["open"] = pd.to_numeric(df[open_col], errors="coerce")
    if high_col is not None:
        work["high"] = pd.to_numeric(df[high_col], errors="coerce")
    if low_col is not None:
        work["low"] = pd.to_numeric(df[low_col], errors="coerce")
    if vol_col is not None:
        work["volume"] = pd.to_numeric(df[vol_col], errors="coerce")

    total_raw_rows = len(work)
    invalid_price_mask = work["close"].isna() | (work["close"] <= 0)
    dropped_invalid_prices = int(invalid_price_mask.sum())

    if time_col is not None:
        work["timestamp"] = _parse_timestamp_series(df[time_col])
        invalid_ts_count = int(work["timestamp"].isna().sum())
        if invalid_ts_count > 0:
            warnings.append(f"{invalid_ts_count} baris memiliki format tanggal/waktu tidak valid dan diabaikan.")
        work = work[work["timestamp"].notna()].copy()
    else:
        warnings.append(
            "File CSV tidak memiliki kolom waktu (time/date/timestamp). "
            "Urutan kronologis, duplikasi waktu, dan konsistensi timeframe tidak dapat diverifikasi."
        )

    work = work[work["close"].notna() & (work["close"] > 0)].copy()
    if dropped_invalid_prices > 0:
        warnings.append(
            f"{dropped_invalid_prices} baris memiliki harga kosong (NaN), nol, atau negatif dan telah dibersihkan."
        )

    # Validate OHLC consistency if High & Low exist
    ohlc_anomalies = 0
    if "high" in work.columns and "low" in work.columns:
        valid_hl = work["high"].notna() & work["low"].notna()
        bad_hl = valid_hl & (
            (work["high"] < work["low"])
            | (work["close"] > work["high"] * 1.0001)
            | (work["close"] < work["low"] * 0.9999)
        )
        ohlc_anomalies = int(bad_hl.sum())
        if ohlc_anomalies > 0:
            warnings.append(
                f"Terdeteksi {ohlc_anomalies} baris dengan anomali OHLC (High < Low atau Close di luar rentang High–Low)."
            )

    duplicates_removed = 0
    was_unsorted = False
    inferred_tf: str | None = None
    timestamps: list[str] = []
    actual_start: str | None = None
    actual_end: str | None = None

    if "timestamp" in work.columns:
        if not work["timestamp"].is_monotonic_increasing:
            was_unsorted = True
            work = work.sort_values("timestamp")
            warnings.append("Urutan baris CSV tidak kronologis; data telah diurutkan otomatis dari terlama ke terbaru.")

        before_dedup = len(work)
        work = work.drop_duplicates(subset=["timestamp"], keep="last")
        duplicates_removed = before_dedup - len(work)
        if duplicates_removed > 0:
            warnings.append(f"{duplicates_removed} baris duplikat timestamp ditemukan dan dihapus.")

        inferred_tf = _infer_timeframe_from_timestamps(work["timestamp"])
        if expected_timeframe and inferred_tf and inferred_tf != expected_timeframe.upper():
            warnings.append(
                f"Timeframe terdeteksi dari CSV adalah {inferred_tf}, berbeda dengan pilihan UI ({expected_timeframe.upper()})."
            )

        timestamps = [ts.isoformat() for ts in work["timestamp"]]
        if timestamps:
            actual_start = timestamps[0]
            actual_end = timestamps[-1]

    if len(work) < 10:
        raise InsufficientDataError(
            f"Data harga penutupan yang valid pada file CSV kurang dari 10 baris "
            f"(ditemukan {len(work)} baris). Minimal diperlukan 10 baris data historis."
        )

    metadata: dict[str, Any] = {
        "source": "Upload CSV (OHLCV)",
        "detected_columns": detected_columns,
        "raw_row_count": total_raw_rows,
        "candle_count": int(len(work)),
        "dropped_invalid_prices": dropped_invalid_prices,
        "duplicates_removed": duplicates_removed,
        "was_unsorted": was_unsorted,
        "ohlc_anomalies": ohlc_anomalies,
        "has_timestamp": time_col is not None,
        "timeframe_verified": inferred_tf is not None,
        "inferred_timeframe": inferred_tf,
        "actual_start_date": actual_start,
        "actual_end_date": actual_end,
        "price_adjustment": "Mengikuti harga apa adanya pada file CSV yang diunggah",
        "fetched_at": datetime.now(timezone.utc).isoformat(),
        "warnings": warnings,
    }

    return work["close"].to_numpy(dtype=np.float64), timestamps, metadata


def parse_csv_closes(file_bytes: bytes) -> np.ndarray:
    """Backward-compatible wrapper returning valid close prices from CSV."""
    closes, _, _ = parse_csv_ohlcv(file_bytes)
    return closes


def run_monte_carlo_gbm(
    close_prices: np.ndarray,
    ticker: str,
    days: int = 30,
    simulations: int = 1000,
    max_sample_paths: int = 100,
    yf_ticker: str | None = None,
    timeframe: str = "1D",
    seed: int | None = None,
    data_metadata: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Run vectorized Geometric Brownian Motion (GBM) Monte Carlo simulation.

    Uses consistent discrete log-return parameterization (NO double volatility drag):
        r_t = ln(P_t / P_{t-1})
        m = mean(r_t)
        sigma = std(r_t, ddof=1)
        S_{t+1} = S_t * exp(m + sigma * Z),  Z ~ N(0, 1)
    Note: Since m already estimates (mu_arith - 0.5 * sigma^2) * dt, subtracting
    0.5 * sigma^2 a second time would double-count volatility drag.
    """
    prices = np.asarray(close_prices, dtype=np.float64)
    if len(prices) < 10:
        raise InsufficientDataError(
            f"Data historis kurang dari 10 candle (ditemukan {len(prices)} candle)."
        )
    if np.any(~np.isfinite(prices)) or np.any(prices <= 0):
        raise InsufficientDataError("Data harga historis mengandung nilai tidak valid (NaN, nol, atau negatif).")

    tf = (timeframe or "1D").strip().upper()
    tf_info = TIMEFRAME_LABELS.get(tf, TIMEFRAME_LABELS["1D"])

    # 1. Log returns per candle: r_t = ln(P_t / P_{t-1})
    log_returns = np.log(prices[1:] / prices[:-1])

    # 2. Consistent discrete GBM parameters
    m = float(np.mean(log_returns))
    sigma = float(np.std(log_returns, ddof=1))
    implied_arithmetic_drift = m + 0.5 * (sigma ** 2)

    last_price = float(prices[-1])
    resolved_yf = yf_ticker or normalize_yfinance_ticker(ticker)
    price_decimals = detect_price_decimals(resolved_yf, last_price)
    round_digits = max(2, price_decimals)

    annualization_factor, annualization_note = get_annualization_factor(tf, resolved_yf)
    annual_volatility_pct = float(sigma * np.sqrt(annualization_factor) * 100.0)

    # 3. Vectorized GBM simulation: S_t = S_0 * exp(cumsum(m + sigma * Z))
    rng = np.random.default_rng(seed)
    z = rng.standard_normal((simulations, days))
    log_steps = m + sigma * z

    paths = np.empty((simulations, days + 1), dtype=np.float64)
    paths[:, 0] = last_price
    paths[:, 1:] = last_price * np.exp(np.cumsum(log_steps, axis=1))

    final_prices = paths[:, -1]
    p5, p10, p50, p90, p95 = np.percentile(final_prices, [5, 10, 50, 90, 95])

    prob_profit_pct = float(np.mean(final_prices > last_price) * 100.0)

    # Value at Risk 95% (non-negative loss magnitude) vs signed 5% return quantile
    p5_f = float(p5)
    p5_return_pct = ((p5_f - last_price) / last_price) * 100.0 if last_price > 0 else 0.0
    var_95_amount = max(0.0, last_price - p5_f)
    var_95_pct = (var_95_amount / last_price) * 100.0 if last_price > 0 else 0.0

    # Expected Shortfall 95% / CVaR 95% (non-negative loss magnitude vs signed tail mean return)
    tail_prices = final_prices[final_prices <= p5_f]
    if len(tail_prices) == 0:
        tail_prices = np.array([p5_f], dtype=np.float64)
    es_tail_mean_price = float(np.mean(tail_prices))
    es_tail_mean_return_pct = (
        ((es_tail_mean_price - last_price) / last_price) * 100.0 if last_price > 0 else 0.0
    )
    es_95_amount = max(0.0, last_price - es_tail_mean_price)
    es_95_pct = (es_95_amount / last_price) * 100.0 if last_price > 0 else 0.0

    # Sample size statistical stability warning (especially relevant for 1M timeframe)
    return_observations = int(len(log_returns))
    meta_copy = dict(data_metadata or {})
    meta_warnings = list(meta_copy.get("warnings", []))
    if return_observations < 30:
        meta_warnings.append(
            f"Sampel observasi return sangat kecil ({return_observations} return, < 30). "
            "Estimasi mean log return (m) dan volatilitas (σ) memiliki ketidakpastian statistik tinggi; "
            "pertimbangkan histori lebih panjang (3Y/5Y) atau timeframe lebih pendek."
        )
    elif return_observations < 60:
        meta_warnings.append(
            f"Sampel observasi return tergolong kecil–menengah ({return_observations} return, < 60). "
            "Bandingkan dengan periode histori lebih panjang untuk menilai stabilitas parameter."
        )
    meta_copy["return_observations"] = return_observations
    meta_copy["warnings"] = meta_warnings

    # Percentile fan chart paths at each horizon step
    step_pcts = np.percentile(paths, [5, 10, 50, 90, 95], axis=0)
    percentile_paths = {
        "p5": np.round(step_pcts[0], round_digits).tolist(),
        "p10": np.round(step_pcts[1], round_digits).tolist(),
        "p50": np.round(step_pcts[2], round_digits).tolist(),
        "p90": np.round(step_pcts[3], round_digits).tolist(),
        "p95": np.round(step_pcts[4], round_digits).tolist(),
    }

    # Histogram of terminal prices (18 bins)
    counts, bin_edges = np.histogram(final_prices, bins=18)
    histogram = []
    for idx in range(len(counts)):
        count = int(counts[idx])
        histogram.append(
            {
                "bin_min": round(float(bin_edges[idx]), round_digits),
                "bin_max": round(float(bin_edges[idx + 1]), round_digits),
                "count": count,
                "pct": round((count / simulations) * 100.0, 2),
            }
        )

    mean_path = np.mean(paths, axis=0)

    # Simulated Maximum Drawdown statistics across all paths (strictly from GBM paths)
    running_peaks = np.maximum.accumulate(paths, axis=1)
    drawdowns_pct = ((paths - running_peaks) / running_peaks) * 100.0  # <= 0
    path_max_dd = np.min(drawdowns_pct, axis=1)  # most negative drawdown per path
    median_max_drawdown_pct = float(abs(np.percentile(path_max_dd, 50)))
    p95_max_drawdown_pct = float(abs(np.percentile(path_max_dd, 5)))
    drawdown_median_path = np.round(np.percentile(drawdowns_pct, 50, axis=0), 2).tolist()
    drawdown_p95_path = np.round(np.percentile(drawdowns_pct, 5, axis=0), 2).tolist()

    # Recent actual historical closes (up to 30 candles) for Historical vs Simulated chart
    hist_tail_count = min(30, len(prices))
    historical_tail = np.round(prices[-hist_tail_count:], round_digits).tolist()

    sample_count = min(max_sample_paths, simulations)
    if sample_count < simulations:
        sample_indices = rng.choice(simulations, size=sample_count, replace=False)
        sampled_paths = paths[sample_indices]
    else:
        sampled_paths = paths

    prefix = tf_info["prefix"]
    labels = [f"{prefix}{i}" for i in range(days + 1)]

    return {
        "ticker": ticker,
        "yf_ticker": resolved_yf,
        "timeframe": tf,
        "timeframe_unit": tf_info["unit"],
        "price_decimals": price_decimals,
        "days": days,
        "horizon": days,
        "simulations": simulations,
        "seed": seed,
        "last_price": round(last_price, round_digits),
        "annual_volatility_pct": round(annual_volatility_pct, 2),
        "annualization_factor": annualization_factor,
        "annualization_note": annualization_note,
        "prob_profit_pct": round(prob_profit_pct, 2),
        # Transparent GBM parameters (consistent discrete log-return parameterization)
        "mean_log_return": round(m, 6),
        "volatility_per_candle": round(sigma, 6),
        "implied_arithmetic_drift": round(implied_arithmetic_drift, 6),
        # Backward-compatible aliases
        "mean_daily_return": round(m, 6),
        "daily_volatility": round(sigma, 6),
        "drift": round(m, 6),
        "gbm_formula_note": (
            "Parameterisasi log-return diskret konsisten: S_{t+1} = S_t * exp(m + sigma * Z), "
            "di mana m = mean(ln(P_t/P_{t-1})) sudah mencakup -0.5*sigma^2 secara implisit (tanpa pengurangan ganda)."
        ),
        "quantile_disclaimer": (
            "Rentang P5–P95 merupakan rentang kuantil hasil simulasi Monte Carlo (90% jalur simulasi), "
            "bukan jaminan bahwa harga pasar aktual akan selalu berada di dalam rentang tersebut."
        ),
        "var_95": {
            "p5": round(p5_f, round_digits),
            "p5_return_pct": round(p5_return_pct, 2),
            "amount": round(var_95_amount, round_digits),
            "pct": round(var_95_pct, 2),
            "sign_convention": "amount & pct menyatakan besaran kerugian non-negatif; p5_return_pct menyatakan return kuantil ke-5 bertanda (+/-).",
        },
        "expected_shortfall_95": {
            "tail_mean_price": round(es_tail_mean_price, round_digits),
            "tail_mean_return_pct": round(es_tail_mean_return_pct, 2),
            "amount": round(es_95_amount, round_digits),
            "pct": round(es_95_pct, 2),
            "sign_convention": "amount & pct menyatakan rata-rata kerugian non-negatif pada 5% skenario terburuk; tail_mean_return_pct menyatakan rata-rata return ekor bertanda (+/-).",
        },
        "return_observations": return_observations,
        "percentiles": {
            "p5": round(float(p5), round_digits),
            "p10": round(float(p10), round_digits),
            "p50": round(float(p50), round_digits),
            "p90": round(float(p90), round_digits),
            "p95": round(float(p95), round_digits),
        },
        "labels": labels,
        "mean_path": np.round(mean_path, round_digits).tolist(),
        "percentile_paths": percentile_paths,
        "sample_paths": np.round(sampled_paths, round_digits).tolist(),
        "final_prices": np.round(final_prices, round_digits).tolist(),
        "histogram": histogram,
        "historical_tail": historical_tail,
        "max_drawdown": {
            "median_pct": round(median_max_drawdown_pct, 2),
            "p95_worst_pct": round(p95_max_drawdown_pct, 2),
            "median_path_pct": drawdown_median_path,
            "p95_path_pct": drawdown_p95_path,
        },
        "data_metadata": meta_copy,
    }


def evaluate_rolling_backtest(
    close_prices: np.ndarray,
    timestamps: list[str],
    horizon: int = 20,
    simulations: int = 1000,
    seed: int = 42,
    yf_ticker: str = "",
) -> dict[str, Any]:
    """Run strict out-of-sample rolling-window backtest without look-ahead bias."""
    prices = np.asarray(close_prices, dtype=np.float64)
    n = len(prices)
    min_est = max(20, int(n * 0.45))

    if n < min_est + horizon + 5:
        return {
            "available": False,
            "reason": (
                f"Jumlah candle ({n}) terlalu sedikit untuk rolling backtest "
                f"dengan horizon {horizon} langkah (minimal {min_est + horizon + 5} candle)."
            ),
        }

    # Limit max rolling evaluation windows to 60 evenly spaced points for fast response
    available_indices = list(range(min_est, n - horizon))
    max_windows = 60
    if len(available_indices) > max_windows:
        step = len(available_indices) / max_windows
        eval_indices = [available_indices[int(i * step)] for i in range(max_windows)]
    else:
        eval_indices = available_indices

    price_decimals = detect_price_decimals(yf_ticker, float(prices[-1]))
    round_digits = max(2, price_decimals)

    rng = np.random.default_rng(seed)
    abs_errors: list[float] = []
    pct_errors: list[float] = []
    sq_errors: list[float] = []
    in_band_flags: list[bool] = []
    var_breach_flags: list[bool] = []
    window_samples: list[dict[str, Any]] = []

    for idx in eval_indices:
        # Strict out-of-sample: estimation uses ONLY data up to idx (inclusive)
        train = prices[: idx + 1]
        log_ret = np.log(train[1:] / train[:-1])
        m = float(np.mean(log_ret))
        sigma = float(np.std(log_ret, ddof=1))
        s0 = float(prices[idx])
        actual = float(prices[idx + horizon])

        z = rng.standard_normal((simulations, horizon))
        terminal = s0 * np.exp(np.sum(m + sigma * z, axis=1))
        p5, p50, p95 = np.percentile(terminal, [5, 50, 95])

        in_band = bool(p5 <= actual <= p95)
        var_breach = bool(actual < p5)
        err = abs(p50 - actual)
        pct_err = (err / actual) * 100.0 if actual > 0 else 0.0

        abs_errors.append(err)
        pct_errors.append(pct_err)
        sq_errors.append((p50 - actual) ** 2)
        in_band_flags.append(in_band)
        var_breach_flags.append(var_breach)

        target_date = timestamps[idx + horizon] if (idx + horizon) < len(timestamps) else f"T+{idx + horizon}"
        window_samples.append(
            {
                "date": str(target_date)[:10],
                "start_price": round(s0, round_digits),
                "actual_price": round(actual, round_digits),
                "p5": round(float(p5), round_digits),
                "p50": round(float(p50), round_digits),
                "p95": round(float(p95), round_digits),
                "in_band": in_band,
                "var_breach": var_breach,
            }
        )

    windows_tested = len(eval_indices)
    avg_stride = float(np.mean(np.diff(eval_indices))) if windows_tested > 1 else float(horizon)
    is_overlapping = avg_stride < float(horizon)
    non_overlapping_blocks = max(1, (n - min_est) // horizon)

    coverage_pct = float(np.mean(in_band_flags) * 100.0)
    var_breach_pct = float(np.mean(var_breach_flags) * 100.0)
    mae = float(np.mean(abs_errors))
    mape_pct = float(np.mean(pct_errors))
    rmse = float(np.sqrt(np.mean(sq_errors)))

    overlap_note = (
        f"Rolling {windows_tested} windows saling tumpang tindih (rata-rata jeda {avg_stride:.1f} langkah < horizon {horizon}; "
        f"setara ~{non_overlapping_blocks} blok non-overlapping independen). Hasil ini merupakan indikasi kalibrasi empiris, bukan bukti final akurasi."
        if is_overlapping
        else f"Evaluasi menggunakan {windows_tested} windows non-overlapping (independen) pada horizon {horizon}."
    )

    return {
        "available": True,
        "candle_count": n,
        "actual_start_date": timestamps[0] if timestamps else None,
        "actual_end_date": timestamps[-1] if timestamps else None,
        "windows_tested": windows_tested,
        "non_overlapping_blocks": non_overlapping_blocks,
        "is_overlapping": is_overlapping,
        "avg_window_stride": round(avg_stride, 2),
        "overlap_note": overlap_note,
        "horizon": horizon,
        "coverage_p5_p95_pct": round(coverage_pct, 2),
        "theoretical_coverage_pct": 90.0,
        "var_95_breach_rate_pct": round(var_breach_pct, 2),
        "theoretical_var_breach_pct": 5.0,
        "mae": round(mae, round_digits),
        "mape_pct": round(mape_pct, 2),
        "rmse": round(rmse, round_digits),
        "window_samples": window_samples[-30:],
    }


def run_multi_period_backtest(
    ticker: str,
    timeframe: str = "1D",
    horizon: int = 20,
    simulations: int = 1000,
    seed: int = 42,
) -> dict[str, Any]:
    """Compare rolling out-of-sample GBM performance across 1Y, 3Y, and 5Y histories."""
    tf = (timeframe or "1D").strip().upper()
    if tf not in TIMEFRAME_TO_YF_INTERVAL:
        raise DataAvailabilityError(f"Timeframe '{timeframe}' tidak didukung. Pilih: 1H, 1D, 1W, 1M.")

    yf_ticker = normalize_yfinance_ticker(ticker)
    if not yf_ticker:
        raise InsufficientDataError("Kode saham / pair tidak boleh kosong.")

    # Cap horizon cleanly for weekly/monthly if needed? No: keep user's requested horizon transparently!
    comparisons: dict[str, Any] = {}
    for per in ("1y", "3y", "5y"):
        try:
            closes, timestamps, resolved_yf, meta = fetch_historical_data(
                ticker=ticker,
                period=per,
                timeframe=tf,
            )
            result = evaluate_rolling_backtest(
                close_prices=closes,
                timestamps=timestamps,
                horizon=horizon,
                simulations=simulations,
                seed=seed,
                yf_ticker=resolved_yf,
            )
            result["period"] = per.upper()
            result["warnings"] = meta.get("warnings", [])
            comparisons[per] = result
        except (DataAvailabilityError, InsufficientDataError) as exc:
            comparisons[per] = {
                "available": False,
                "period": per.upper(),
                "reason": str(exc),
            }

    return {
        "ticker": ticker.strip().upper(),
        "yf_ticker": yf_ticker,
        "timeframe": tf,
        "timeframe_unit": TIMEFRAME_LABELS[tf]["unit"],
        "horizon": horizon,
        "simulations_per_window": simulations,
        "seed": seed,
        "methodology": (
            "Rolling-window out-of-sample tanpa look-ahead bias: parameter GBM (m, sigma) "
            "hanya diestimasi dari data historis hingga titik potong t, lalu dievaluasi terhadap harga aktual pada t+horizon."
        ),
        "comparisons": comparisons,
    }
