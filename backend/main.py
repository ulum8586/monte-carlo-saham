from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, Literal

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from simulator import (
    DataAvailabilityError,
    InsufficientDataError,
    MissingCloseColumnError,
    fetch_historical_data,
    parse_csv_ohlcv,
    run_monte_carlo_gbm,
    run_multi_period_backtest,
)

load_dotenv()

app = FastAPI(
    title="Monte Carlo Saham API",
    description="API Simulasi Monte Carlo (Geometric Brownian Motion) multi-timeframe & backtesting.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

QUANT_SYSTEM_PROMPT = """Anda adalah AI Quant Analyst profesional yang ahli dalam pemodelan stokastik Geometric Brownian Motion (GBM), simulasi Monte Carlo, dan manajemen risiko kuantitatif.

Aturan jawaban:
1. Gunakan bahasa Indonesia yang jelas, objektif, terstruktur, dan akurat untuk analisis maupun presentasi akademik.
2. Gunakan format Markdown ringan: judul/label dengan **bold** dan poin-poin menggunakan `- `.
3. Dasarkan seluruh interpretasi secara ketat pada data statistik simulasi yang diberikan (ticker, timeframe, rentang data aktual, harga terakhir, horizon langkah, jumlah iterasi, mean log return per candle m, volatilitas per candle sigma, volatilitas tahunan, probabilitas profit, P5/P10/P50/P90/P95, VaR 95%, dan Expected Shortfall 95%).
4. Tegaskan bahwa rentang P5–P95 adalah rentang kuantil simulasi (bukan jaminan harga) dan model GBM mengasumsikan volatilitas konstan serta log return berdistribusi normal.
5. Jangan memberikan ajakan beli/jual secara langsung.
6. Selalu tutup jawaban dengan **Disclaimer:** bahwa simulasi Monte Carlo bersifat probabilistik/edukatif berdasarkan data historis dan bukan merupakan saran finansial atau rekomendasi investasi."""


class SimulateRequest(BaseModel):
    ticker: str = Field(default="BBCA.JK", min_length=1, max_length=32)
    period: Literal["6mo", "1y", "2y", "3y", "5y", "10y", "max", "custom"] = Field(default="1y")
    start_date: str | None = Field(default=None)
    end_date: str | None = Field(default=None)
    timeframe: Literal["1H", "1D", "1W", "1M"] = Field(default="1D")
    days: int = Field(default=30, ge=5, le=365)
    simulations: int = Field(default=1000, ge=100, le=10000)
    seed: int | None = Field(default=None)


class BacktestRequest(BaseModel):
    ticker: str = Field(default="BBCA.JK", min_length=1, max_length=32)
    timeframe: Literal["1H", "1D", "1W", "1M"] = Field(default="1D")
    horizon: int = Field(default=20, ge=5, le=90)
    simulations: int = Field(default=1000, ge=100, le=5000)
    seed: int = Field(default=42)


class AIAnalyzeRequest(BaseModel):
    simulation_data: dict[str, Any]
    question: str | None = Field(default=None)
    api_key: str | None = Field(default=None)


def _fmt_num(value: Any, decimals: int = 2) -> str:
    try:
        num = float(value)
    except (TypeError, ValueError):
        return "-"
    if decimals == 0:
        return f"{num:,.0f}".replace(",", ".")
    return f"{num:,.{decimals}f}"


def build_rule_based_analysis(
    sim: dict[str, Any],
    question: str | None = None,
    fallback_reason: str | None = None,
) -> str:
    """Generate structured Indonesian quantitative analysis when Gemini API is unavailable."""
    ticker = str(sim.get("ticker") or "ASET").upper()
    timeframe = str(sim.get("timeframe") or "1D").upper()
    tf_unit = str(sim.get("timeframe_unit") or "Hari")
    decimals = int(sim.get("price_decimals", 2))
    last_price = float(sim.get("last_price") or 0.0)
    horizon = int(sim.get("horizon") or sim.get("days") or 30)
    simulations = int(sim.get("simulations") or 1000)
    vol = float(sim.get("annual_volatility_pct") or 0.0)
    prob_profit = float(sim.get("prob_profit_pct") or 0.0)
    mean_lr = float(sim.get("mean_log_return") or sim.get("mean_daily_return") or 0.0)
    sigma_c = float(sim.get("volatility_per_candle") or sim.get("daily_volatility") or 0.0)

    percentiles = sim.get("percentiles") or {}
    p5 = float(percentiles.get("p5") or (sim.get("var_95") or {}).get("p5") or last_price)
    p10 = float(percentiles.get("p10") or last_price)
    p50 = float(percentiles.get("p50") or last_price)
    p90 = float(percentiles.get("p90") or last_price)
    p95 = float(percentiles.get("p95") or p90)

    var_95 = sim.get("var_95") or {}
    var_amount = float(var_95.get("amount") or max(0.0, last_price - p5))
    var_pct = float(var_95.get("pct") or ((var_amount / last_price * 100.0) if last_price > 0 else 0.0))

    es_95 = sim.get("expected_shortfall_95") or {}
    es_amount = float(es_95.get("amount") or var_amount)
    es_pct = float(es_95.get("pct") or var_pct)

    upside_pct = ((p90 - last_price) / last_price * 100.0) if last_price > 0 else 0.0
    median_pct = ((p50 - last_price) / last_price * 100.0) if last_price > 0 else 0.0
    downside_pct = ((p10 - last_price) / last_price * 100.0) if last_price > 0 else 0.0
    rr_ratio = (abs(upside_pct) / abs(downside_pct)) if abs(downside_pct) > 1e-9 else 0.0

    vol_category = "rendah" if vol < 15 else ("moderat" if vol < 30 else "tinggi")
    bias_label = (
        "bullish (cenderung naik)"
        if prob_profit >= 55
        else ("bearish (cenderung tertekan)" if prob_profit <= 45 else "netral / seimbang")
    )
    drift_label = "positif" if mean_lr > 0 else ("negatif" if mean_lr < 0 else "mendekati nol")

    s0_s = _fmt_num(last_price, decimals)
    p5_s = _fmt_num(p5, decimals)
    p10_s = _fmt_num(p10, decimals)
    p50_s = _fmt_num(p50, decimals)
    p90_s = _fmt_num(p90, decimals)
    p95_s = _fmt_num(p95, decimals)
    var_amt_s = _fmt_num(var_amount, decimals)
    es_amt_s = _fmt_num(es_amount, decimals)

    q_lower = (question or "").strip().lower()
    sections: list[str] = []

    if any(k in q_lower for k in ("presentasi", "poin", "slide", "dosen", "akademik")):
        sections.append(f"**Poin Presentasi Akademik — Simulasi Monte Carlo ({ticker} | {timeframe})**")
        sections.append(
            f"- **Metodologi:** Model *Geometric Brownian Motion (GBM)* diskret `S_(t+1) = S_t * exp(m + sigma * Z)` dijalankan sebanyak **{simulations:,} iterasi** untuk horizon **{horizon} {tf_unit.lower()}** dari harga awal **{s0_s}**."
        )
        sections.append(
            f"- **Parameter Statistik:** Mean log return **m = {mean_lr:.6f}** ({drift_label}), volatilitas per candle **σ = {sigma_c:.6f}**, dan volatilitas tahunan **{vol:.2f}%** (kategori **{vol_category}**)."
        )
        sections.append(
            f"- **Rentang Kuantil Simulasi:** P5–P95 berada di **{p5_s} – {p95_s}**, P10–P90 di **{p10_s} – {p90_s}**, dengan median **P50 = {p50_s}** ({median_pct:+.2f}%)."
        )
        sections.append(
            f"- **Probabilitas & Risiko Ekor:** Peluang profit **{prob_profit:.2f}%** ({bias_label}), **VaR 95% = -{var_amt_s} (-{var_pct:.2f}%)**, dan **Expected Shortfall (ES 95%) = -{es_amt_s} (-{es_pct:.2f}%)**."
        )
        sections.append(
            "- **Keterbatasan Model:** Rentang P5–P95 adalah kuantil hasil simulasi (bukan jaminan harga) dengan asumsi log return normal dan volatilitas konstan."
        )
    elif any(k in q_lower for k in ("var", "risiko", "rugi", "turun", "drawdown", "shortfall", "cvar")):
        sections.append(f"**Analisis Risiko, VaR 95% & Expected Shortfall 95% — {ticker} ({timeframe})**")
        sections.append(
            f"- **VaR 95% ({horizon} {tf_unit}):** Pada kepercayaan 95%, potensi penurunan maksimum dari **{s0_s}** adalah **-{var_amt_s} (-{var_pct:.2f}%)** dengan batas bawah **P5 = {p5_s}**."
        )
        sections.append(
            f"- **Expected Shortfall 95% (CVaR 95%):** Jika skenario ekstrem 5% terburuk terjadi (harga berakhir di bawah P5), rata-rata kerugiannya mencapai **-{es_amt_s} (-{es_pct:.2f}%)**."
        )
        sections.append(
            f"- **Profil Volatilitas:** Volatilitas per candle **σ = {sigma_c:.6f}** (tahunan **{vol:.2f}%**, kategori **{vol_category}**)."
        )
    elif any(k in q_lower for k in ("sebanding", "reward", "profit", "untung", "layak", "peluang")):
        sections.append(f"**Evaluasi Risk-Reward & Peluang Profit — {ticker} ({timeframe})**")
        sections.append(
            f"- **Probabilitas Profit:** **{prob_profit:.2f}%** dari **{simulations:,} iterasi** berakhir di atas **{s0_s}** (bias **{bias_label}**)."
        )
        sections.append(
            f"- **Asimetri P90 vs P10:** Potensi optimis P90 **{upside_pct:+.2f}%** (**{p90_s}**) dibanding pesimis P10 **{downside_pct:+.2f}%** (**{p10_s}**), rasio sekitar **{rr_ratio:.2f}x**."
        )
        sections.append(
            f"- **Risiko Ekor:** VaR 95% sebesar **-{var_pct:.2f}%** dan Expected Shortfall 95% sebesar **-{es_pct:.2f}%**."
        )
    else:
        header = f"**Analisis Kuantitatif Monte Carlo — {ticker} ({timeframe})**"
        if question and question.strip():
            header += f"\n*Menjawab pertanyaan: \"{question.strip()}\"*"
        sections.append(header)
        sections.append(
            f"- **Arah & Probabilitas:** Dari **{simulations:,} iterasi** selama **{horizon} {tf_unit.lower()}** (harga awal **{s0_s}**), probabilitas profit mencapai **{prob_profit:.2f}%** ({bias_label})."
        )
        sections.append(
            f"- **Rentang Kuantil:** P5 = **{p5_s}**, P10 = **{p10_s}** ({downside_pct:+.2f}%), Median P50 = **{p50_s}** ({median_pct:+.2f}%), P90 = **{p90_s}** ({upside_pct:+.2f}%), P95 = **{p95_s}**."
        )
        sections.append(
            f"- **Parameter GBM:** Mean log return **m = {mean_lr:.6f}** ({drift_label}), volatilitas per candle **σ = {sigma_c:.6f}**, volatilitas tahunan **{vol:.2f}%** ({vol_category})."
        )
        sections.append(
            f"- **Risiko Ekor:** **VaR 95% = -{var_amt_s} (-{var_pct:.2f}%)** dan **Expected Shortfall 95% = -{es_amt_s} (-{es_pct:.2f}%)**."
        )

    reason_text = f" ({fallback_reason})" if fallback_reason else ""
    sections.append(
        f"\n**Mode Aktif:** Offline Rule-Based Mode{reason_text}. Masukkan Gemini API Key untuk mengaktifkan analisis generatif Live Gemini AI."
    )
    sections.append(
        "**Disclaimer:** Simulasi Monte Carlo ini bersifat probabilistik dan edukatif berdasarkan data historis, bukan merupakan saran finansial atau rekomendasi investasi."
    )

    return "\n".join(sections)


@app.get("/api/health")
async def health_check() -> dict[str, Any]:
    load_dotenv(override=True)
    return {
        "status": "ok",
        "ai_configured": bool(os.getenv("GEMINI_API_KEY", "").strip()),
    }


@app.post("/api/simulate")
async def simulate_ticker(payload: SimulateRequest) -> dict:
    ticker = payload.ticker.strip().upper()
    try:
        closes, _, yf_ticker, metadata = fetch_historical_data(
            ticker=ticker,
            period=payload.period,
            timeframe=payload.timeframe,
            start_date=payload.start_date,
            end_date=payload.end_date,
        )
        return run_monte_carlo_gbm(
            close_prices=closes,
            ticker=ticker,
            days=payload.days,
            simulations=payload.simulations,
            max_sample_paths=100,
            yf_ticker=yf_ticker,
            timeframe=payload.timeframe,
            seed=payload.seed,
            data_metadata=metadata,
        )
    except (DataAvailabilityError, InsufficientDataError) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Terjadi kesalahan internal saat menjalankan simulasi: {exc}",
        ) from exc


@app.post("/api/simulate-csv")
async def simulate_csv(
    file: UploadFile = File(...),
    days: int = Form(default=30),
    simulations: int = Form(default=1000),
    timeframe: str = Form(default="1D"),
    seed: str | None = Form(default=None),
) -> dict:
    if days < 5 or days > 365:
        raise HTTPException(
            status_code=400,
            detail="Parameter 'days' (horizon) harus berada di antara 5 hingga 365 langkah.",
        )
    if simulations < 100 or simulations > 10000:
        raise HTTPException(
            status_code=400,
            detail="Parameter 'simulations' harus berada di antara 100 hingga 10000 iterasi.",
        )

    parsed_seed: int | None = None
    if seed is not None and str(seed).strip() != "":
        try:
            parsed_seed = int(str(seed).strip())
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="Parameter 'seed' harus berupa bilangan bulat.") from exc

    tf = (timeframe or "1D").strip().upper()
    if tf not in {"1H", "1D", "1W", "1M"}:
        raise HTTPException(status_code=400, detail="Parameter 'timeframe' harus salah satu dari: 1H, 1D, 1W, 1M.")

    filename = file.filename or "CSV_UPLOAD"
    if not filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=422,
            detail="Format file tidak didukung. Harap unggah file berekstensi .csv hasil ekspor TradingView.",
        )

    file_bytes = await file.read()
    ticker_label = os.path.splitext(os.path.basename(filename))[0].upper() or "CSV_DATA"

    try:
        closes, _, metadata = parse_csv_ohlcv(file_bytes, expected_timeframe=tf)
        metadata["timeframe"] = tf
        return run_monte_carlo_gbm(
            close_prices=closes,
            ticker=ticker_label,
            days=days,
            simulations=simulations,
            max_sample_paths=100,
            timeframe=tf,
            seed=parsed_seed,
            data_metadata=metadata,
        )
    except MissingCloseColumnError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except InsufficientDataError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Terjadi kesalahan internal saat memproses file CSV: {exc}",
        ) from exc


@app.post("/api/backtest")
async def backtest_model(payload: BacktestRequest) -> dict[str, Any]:
    ticker = payload.ticker.strip().upper()
    try:
        return run_multi_period_backtest(
            ticker=ticker,
            timeframe=payload.timeframe,
            horizon=payload.horizon,
            simulations=payload.simulations,
            seed=payload.seed,
        )
    except (DataAvailabilityError, InsufficientDataError) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Terjadi kesalahan internal saat menjalankan backtesting: {exc}",
        ) from exc


@app.post("/api/ai-analyze")
async def ai_analyze(payload: AIAnalyzeRequest) -> dict[str, Any]:
    load_dotenv(override=True)
    sim = payload.simulation_data or {}
    question = (payload.question or "").strip()
    resolved_key = (payload.api_key or "").strip() or os.getenv("GEMINI_API_KEY", "").strip()

    if not resolved_key:
        return {
            "mode": "offline_fallback",
            "model": "rule-based-v1",
            "analysis": build_rule_based_analysis(sim, question=question),
            "note": "Offline Rule-Based Mode (GEMINI_API_KEY belum diisi).",
        }

    compact_context = {
        "ticker": sim.get("ticker"),
        "yf_ticker": sim.get("yf_ticker"),
        "timeframe": sim.get("timeframe"),
        "timeframe_unit": sim.get("timeframe_unit"),
        "last_price": sim.get("last_price"),
        "horizon": sim.get("horizon") or sim.get("days"),
        "simulations": sim.get("simulations"),
        "annual_volatility_pct": sim.get("annual_volatility_pct"),
        "annualization_note": sim.get("annualization_note"),
        "prob_profit_pct": sim.get("prob_profit_pct"),
        "percentiles": sim.get("percentiles"),
        "mean_log_return": sim.get("mean_log_return") or sim.get("mean_daily_return"),
        "volatility_per_candle": sim.get("volatility_per_candle") or sim.get("daily_volatility"),
        "implied_arithmetic_drift": sim.get("implied_arithmetic_drift"),
        "var_95": sim.get("var_95"),
        "expected_shortfall_95": sim.get("expected_shortfall_95"),
        "data_metadata": sim.get("data_metadata"),
    }

    if question:
        user_prompt = (
            "Berikut adalah data hasil simulasi Monte Carlo (GBM):\n"
            f"```json\n{json.dumps(compact_context, ensure_ascii=False, indent=2)}\n```\n\n"
            f"Pertanyaan pengguna: {question}\n\n"
            "Jawab pertanyaan tersebut secara terstruktur, tajam, dan berbasis angka di atas."
        )
    else:
        user_prompt = (
            "Berikut adalah data hasil simulasi Monte Carlo (GBM):\n"
            f"```json\n{json.dumps(compact_context, ensure_ascii=False, indent=2)}\n```\n\n"
            "Lakukan analisis kuantitatif menyeluruh meliputi: (1) Ringkasan Probabilitas & Arah, "
            "(2) Interpretasi Rentang P5/P10/P50/P90/P95, (3) Analisis Volatilitas & Mean Log Return, dan "
            "(4) Evaluasi Risiko VaR 95% & Expected Shortfall 95%."
        )

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=resolved_key)
        candidate_models = [
            "gemini-3.5-flash",
            "gemini-3.5-flash-lite",
            "gemini-3.1-flash-lite",
            "gemini-2.5-flash-lite",
            "gemini-2.5-flash",
        ]
        last_err: Exception | None = None

        for model_name in candidate_models:
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=user_prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=QUANT_SYSTEM_PROMPT,
                        temperature=0.4,
                    ),
                )
                text = (getattr(response, "text", None) or "").strip()
                if text:
                    return {
                        "mode": "gemini",
                        "model": model_name,
                        "analysis": text,
                        "note": f"Live Gemini AI ({model_name})",
                    }
            except Exception as model_exc:
                last_err = model_exc
                continue

        raise last_err or ValueError("Respons Gemini kosong.")
    except Exception as exc:
        short_err = str(exc).splitlines()[0][:140]
        return {
            "mode": "offline_fallback",
            "model": "rule-based-v1",
            "analysis": build_rule_based_analysis(
                sim,
                question=question,
                fallback_reason="Koneksi/API Key Gemini gagal, dialihkan otomatis ke fallback",
            ),
            "note": f"Offline Rule-Based Mode (Fallback: {short_err})",
        }


# Serve frontend static files on the same origin for single-service cloud deploy (Render/Railway)
FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"
if FRONTEND_DIR.is_dir():
    @app.get("/", include_in_schema=False)
    async def serve_frontend_index() -> FileResponse:
        return FileResponse(FRONTEND_DIR / "index.html")

    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
