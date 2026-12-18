const API_BASE_URL =
  window.location.protocol === "file:" ||
  ((window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost") &&
    window.location.port === "5500")
    ? "http://127.0.0.1:8000"
    : window.location.origin;

const form = document.getElementById("simulation-form");
const tickerInput = document.getElementById("ticker-input");
const timeframeSelect = document.getElementById("timeframe-select");
const periodSelect = document.getElementById("period-select");
const horizonLabel = document.getElementById("horizon-label");
const daysInput = document.getElementById("days-input");
const simulationsInput = document.getElementById("simulations-input");
const seedInput = document.getElementById("seed-input");
const runBtn = document.getElementById("run-btn");
const csvBtn = document.getElementById("csv-btn");
const csvFileInput = document.getElementById("csv-file-input");
const presetChips = document.querySelectorAll(".preset-chip[data-symbol]");
const exportCsvBtn = document.getElementById("export-csv-btn");

const statusSpinner = document.getElementById("status-spinner");
const statusText = document.getElementById("status-text");
const apiDot = document.getElementById("api-dot");
const activeSymbolBadge = document.getElementById("active-symbol-badge");
const tvSymbolLabel = document.getElementById("tv-symbol-label");
const chartSubtitle = document.getElementById("chart-subtitle");
const histSubtitle = document.getElementById("hist-subtitle");

const provenanceSimSource = document.getElementById("provenance-sim-source");
const provenanceChartSource = document.getElementById("provenance-chart-source");
const provenanceWarnings = document.getElementById("provenance-warnings");
const errorAlertBanner = document.getElementById("error-alert-banner");

const statLastPrice = document.getElementById("stat-last-price");
const statP5 = document.getElementById("stat-p5");
const statP10 = document.getElementById("stat-p10");
const statP50 = document.getElementById("stat-p50");
const statP90 = document.getElementById("stat-p90");
const statP95 = document.getElementById("stat-p95");
const statP5Diff = document.getElementById("stat-p5-diff");
const statP10Diff = document.getElementById("stat-p10-diff");
const statP50Diff = document.getElementById("stat-p50-diff");
const statP90Diff = document.getElementById("stat-p90-diff");
const statP95Diff = document.getElementById("stat-p95-diff");
const statProbProfit = document.getElementById("stat-prob-profit");
const statVolatility = document.getElementById("stat-volatility");
const statVolFactor = document.getElementById("stat-vol-factor");

const autoSummaryText = document.getElementById("auto-summary-text");
const targetPriceInput = document.getElementById("target-price-input");
const targetPresetBtns = document.querySelectorAll(".target-preset-btn");
const targetDiffHint = document.getElementById("target-diff-hint");
const targetProbAbove = document.getElementById("target-prob-above");
const targetProbBelow = document.getElementById("target-prob-below");
const targetBarAbove = document.getElementById("target-bar-above");
const targetBarBelow = document.getElementById("target-bar-below");

const paramMeanLabel = document.getElementById("param-mean-label");
const paramVolLabel = document.getElementById("param-vol-label");
const paramMeanReturn = document.getElementById("param-mean-return");
const paramMeanReturnPct = document.getElementById("param-mean-return-pct");
const paramDailyVol = document.getElementById("param-daily-vol");
const paramDailyVolPct = document.getElementById("param-daily-vol-pct");
const paramVar95 = document.getElementById("param-var95");
const paramVar95P5 = document.getElementById("param-var95-p5");
const paramEs95 = document.getElementById("param-es95");
const paramEs95Mean = document.getElementById("param-es95-mean");
const paramImpliedDrift = document.getElementById("param-implied-drift");
const paramSeedBadge = document.getElementById("param-seed-badge");

// Backtesting DOM elements
const btHorizonInput = document.getElementById("bt-horizon-input");
const runBacktestBtn = document.getElementById("run-backtest-btn");
const btSpinner = document.getElementById("bt-spinner");
const btStatusMsg = document.getElementById("bt-status-msg");
const btResultsWrapper = document.getElementById("bt-results-wrapper");
const btTableBody = document.getElementById("bt-table-body");
const btChartTitle = document.getElementById("bt-chart-title");

const sampleIterationsBody = document.getElementById("sample-iterations-body");
const tableTotalBadge = document.getElementById("table-total-badge");

// AI Quant Analyst DOM elements
const aiModeBadge = document.getElementById("ai-mode-badge");
const aiAnalyzeBtn = document.getElementById("ai-analyze-btn");
const aiQuickPromptBtns = document.querySelectorAll(".ai-quick-prompt");
const aiQuestionForm = document.getElementById("ai-question-form");
const aiQuestionInput = document.getElementById("ai-question-input");
const aiSendBtn = document.getElementById("ai-send-btn");
const aiLoading = document.getElementById("ai-loading");
const aiOutput = document.getElementById("ai-output");

let mcChartInstance = null;
let fanChartInstance = null;
let histChartInstance = null;
let btChartInstance = null;
let currentSimulationData = null;
let currentPeriodLabel = "1 Tahun";
let serverHasGeminiKey = false;

const PERIOD_LABELS = {
  "1y": "1 Tahun",
  "3y": "3 Tahun",
  "5y": "5 Tahun",
};

const TIMEFRAME_META = {
  "1H": { tvInterval: "60", unit: "Jam", perCandle: "per Jam" },
  "1D": { tvInterval: "D", unit: "Hari", perCandle: "per Hari" },
  "1W": { tvInterval: "W", unit: "Minggu", perCandle: "per Minggu" },
  "1M": { tvInterval: "M", unit: "Bulan", perCandle: "per Bulan" },
};

const FIAT_CURRENCIES = new Set([
  "USD", "EUR", "GBP", "JPY", "AUD", "CAD", "CHF", "NZD",
  "IDR", "SGD", "HKD", "CNY", "CNH", "KRW", "MYR", "THB",
  "PHP", "INR", "TRY", "MXN", "ZAR", "SEK", "NOK", "DKK",
  "PLN", "CZK", "HUF", "BRL", "TWD", "VND",
]);

const CRYPTO_BASES = new Set([
  "BTC", "ETH", "SOL", "BNB", "XRP", "ADA", "DOGE", "AVAX",
  "DOT", "LINK", "LTC", "TRX", "TON", "SUI", "NEAR", "UNI",
  "APT", "ARB", "OP", "MATIC", "POL", "SHIB", "PEPE", "BCH",
  "XLM", "ATOM", "ICP", "FIL", "HBAR", "AAVE", "ETC", "VET",
  "ALGO", "FTM", "SAND", "MANA", "AXS", "GALA", "RNDR", "INJ",
  "SEI", "TIA", "WIF", "BONK", "FLOKI", "RENDER", "FET", "TAO",
]);

function toTradingViewSymbol(symbol) {
  const s = (symbol || "").trim().toUpperCase();
  if (!s) return "IDX:BBCA";
  if (s.includes(":")) return s;

  const compact = s.replace("/", "");
  const directMap = {
    XAUUSD: "OANDA:XAUUSD",
    GOLD: "OANDA:XAUUSD",
    "GC=F": "OANDA:XAUUSD",
    XAGUSD: "OANDA:XAGUSD",
    SILVER: "OANDA:XAGUSD",
    "SI=F": "OANDA:XAGUSD",
    USOIL: "TVC:USOIL",
    WTI: "TVC:USOIL",
    "CL=F": "TVC:USOIL",
    DXY: "TVC:DXY",
    "DX-Y.NYB": "TVC:DXY",
    IHSG: "IDX:COMPOSITE",
    JKSE: "IDX:COMPOSITE",
    "^JKSE": "IDX:COMPOSITE",
    SPX: "SP:SPX",
    US500: "SP:SPX",
    SP500: "SP:SPX",
    "^GSPC": "SP:SPX",
    NDX: "NASDAQ:NDX",
    NAS100: "NASDAQ:NDX",
    "^NDX": "NASDAQ:NDX",
  };
  if (directMap[compact]) return directMap[compact];
  if (compact.endsWith(".JK")) return `IDX:${compact.slice(0, -3)}`;
  if (compact.endsWith("=X")) return `FX:${compact.slice(0, -2)}`;
  if (compact.endsWith("-USD")) return `BINANCE:${compact.slice(0, -4)}USDT`;
  if (compact.endsWith("USDT") && compact.length > 4) {
    return `BINANCE:${compact.slice(0, -4).replace(/-$/, "")}USDT`;
  }
  if (compact.endsWith("USD") && compact.length > 3) {
    const base = compact.slice(0, -3).replace(/-$/, "");
    if (CRYPTO_BASES.has(base)) return `BINANCE:${base}USDT`;
  }
  if (/^[A-Z]{6}$/.test(compact)) {
    const base = compact.slice(0, 3);
    const quote = compact.slice(3);
    if (FIAT_CURRENCIES.has(base) && FIAT_CURRENCIES.has(quote)) {
      return `FX:${compact}`;
    }
  }
  return compact;
}

function renderTradingViewWidget(ticker, timeframe = "1D") {
  const tvSymbol = toTradingViewSymbol(ticker);
  const tf = (timeframe || "1D").toUpperCase();
  const tvInterval = (TIMEFRAME_META[tf] || TIMEFRAME_META["1D"]).tvInterval;
  const container = document.getElementById("tradingview-container");
  container.innerHTML = "";

  tvSymbolLabel.textContent = `${tvSymbol} • ${tf}`;
  activeSymbolBadge.textContent = `${tvSymbol} • ${tf}`;
  provenanceChartSource.innerHTML = `<strong class="text-slate-300">Visualisasi Chart:</strong> TradingView Widget (${escapeHtml(tvSymbol)}, interval ${escapeHtml(tf)}) — hanya visualisasi, terpisah dari data komputasi`;

  if (typeof TradingView === "undefined") {
    container.innerHTML =
      '<div class="h-full min-h-[580px] flex items-center justify-center text-sm text-slate-400 p-4 text-center">Widget TradingView tidak dapat dimuat. Periksa koneksi internet Anda.</div>';
    return;
  }

  const widgetDiv = document.createElement("div");
  widgetDiv.id = "tv-widget-inner";
  widgetDiv.style.height = "100%";
  widgetDiv.style.minHeight = "580px";
  container.appendChild(widgetDiv);

  new TradingView.widget({
    autosize: true,
    symbol: tvSymbol,
    interval: tvInterval,
    timezone: "Asia/Jakarta",
    theme: "dark",
    style: "1",
    locale: "id",
    toolbar_bg: "#1e293b",
    enable_publishing: false,
    allow_symbol_change: true,
    hide_side_toolbar: false,
    container_id: "tv-widget-inner",
  });
}

function updateHorizonLabel() {
  const tf = (timeframeSelect.value || "1D").toUpperCase();
  const unit = (TIMEFRAME_META[tf] || TIMEFRAME_META["1D"]).unit;
  horizonLabel.textContent = `Horizon (${unit})`;
}

function updateActiveChip(symbol) {
  const normalized = (symbol || "").trim().toUpperCase();
  presetChips.forEach((chip) => {
    const chipSym = (chip.dataset.symbol || "").toUpperCase();
    chip.classList.toggle("active", chipSym === normalized);
  });
}

function setStatus(type, message) {
  if (type === "loading") {
    statusSpinner.classList.remove("hidden");
    statusText.className = "text-xs text-[#38bdf8] text-right";
    runBtn.disabled = true;
    csvBtn.disabled = true;
    if (errorAlertBanner) errorAlertBanner.classList.add("hidden");
  } else {
    statusSpinner.classList.add("hidden");
    runBtn.disabled = false;
    csvBtn.disabled = false;
    if (type === "success") {
      statusText.className = "text-xs text-[#4ade80] text-right";
      apiDot.className = "inline-block h-2 w-2 rounded-full bg-[#4ade80]";
      if (errorAlertBanner) errorAlertBanner.classList.add("hidden");
    } else if (type === "error") {
      statusText.className = "text-xs text-[#f43f5e] text-right";
      apiDot.className = "inline-block h-2 w-2 rounded-full bg-[#f43f5e]";
      if (errorAlertBanner) {
        errorAlertBanner.textContent = `⚠ ${message}`;
        errorAlertBanner.classList.remove("hidden");
      }
    } else {
      statusText.className = "text-xs text-slate-400 text-right";
      if (errorAlertBanner) errorAlertBanner.classList.add("hidden");
    }
  }
  statusText.textContent = message;
}

function escapeHtml(raw) {
  return String(raw)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolveDecimals(data) {
  if (typeof data.price_decimals === "number") return data.price_decimals;
  const t = (data.yf_ticker || data.ticker || "").toUpperCase();
  if (t.endsWith(".JK")) return 0;
  if (t.endsWith("=X")) {
    if (t.includes("JPY")) return 3;
    if (t.includes("IDR")) return 2;
    return 5;
  }
  if (data.last_price !== undefined && data.last_price < 1) return 4;
  return 2;
}

function formatPrice(value, ticker, decimals = 2, yfTicker = "") {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  const t = (yfTicker || ticker || "").toUpperCase();
  const isIDX = t.endsWith(".JK");
  if (isIDX) {
    const formatted = Number(value).toLocaleString("id-ID", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return `Rp ${formatted}`;
  }
  return Number(value).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatNumberCompact(value, isIDX, decimals) {
  return Number(value).toLocaleString(isIDX ? "id-ID" : "en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatDiffPct(target, base) {
  if (!base || base === 0) return "-";
  const diff = ((target - base) / base) * 100;
  const sign = diff >= 0 ? "+" : "";
  return `${sign}${diff.toFixed(2)}% dari S₀`;
}

function formatDateShort(isoStr) {
  if (!isoStr) return "-";
  return String(isoStr).slice(0, 10);
}

function updateDataProvenance(data) {
  const meta = data.data_metadata || {};
  const source = meta.source || "Yahoo Finance (yfinance)";
  const startDate = formatDateShort(meta.actual_start_date);
  const endDate = formatDateShort(meta.actual_end_date);
  const candles = meta.candle_count || "-";
  const tf = data.timeframe || meta.timeframe || "1D";
  const fetched = meta.fetched_at ? new Date(meta.fetched_at).toLocaleString("id-ID") : "-";

  let extra = "";
  if (meta.detected_columns) {
    extra = ` | Kolom CSV: ${meta.detected_columns.join(", ")}`;
  } else if (meta.price_adjustment) {
    extra = ` | Adjusted Close`;
  }

  provenanceSimSource.innerHTML =
    `<strong class="text-slate-300">Data Historis Simulasi (on-demand, bukan streaming real-time):</strong> ${escapeHtml(source)} (${escapeHtml(data.yf_ticker || data.ticker)}, ${escapeHtml(tf)}) ` +
    `• Rentang aktual: <span class="font-mono text-slate-200">${escapeHtml(startDate)} s/d ${escapeHtml(endDate)}</span> (${escapeHtml(candles)} candle, ${escapeHtml(meta.return_observations ?? "-")} observasi return${escapeHtml(extra)}) • Diambil: ${escapeHtml(fetched)}`;

  const warnings = meta.warnings || [];
  if (warnings.length > 0) {
    provenanceWarnings.innerHTML = warnings
      .map((w) => `<div>⚠ ${escapeHtml(w)}</div>`)
      .join("");
    provenanceWarnings.classList.remove("hidden");
  } else {
    provenanceWarnings.innerHTML = "";
    provenanceWarnings.classList.add("hidden");
  }
}

function updateStatCards(data) {
  const { ticker, yf_ticker, last_price, percentiles, prob_profit_pct, annual_volatility_pct } = data;
  const decimals = resolveDecimals(data);

  statLastPrice.textContent = formatPrice(last_price, ticker, decimals, yf_ticker);
  statP5.textContent = formatPrice(percentiles.p5, ticker, decimals, yf_ticker);
  statP10.textContent = formatPrice(percentiles.p10, ticker, decimals, yf_ticker);
  statP50.textContent = formatPrice(percentiles.p50, ticker, decimals, yf_ticker);
  statP90.textContent = formatPrice(percentiles.p90, ticker, decimals, yf_ticker);
  statP95.textContent = formatPrice(percentiles.p95, ticker, decimals, yf_ticker);

  statP5Diff.textContent = formatDiffPct(percentiles.p5, last_price);
  statP10Diff.textContent = formatDiffPct(percentiles.p10, last_price);
  statP50Diff.textContent = formatDiffPct(percentiles.p50, last_price);
  statP90Diff.textContent = formatDiffPct(percentiles.p90, last_price);
  statP95Diff.textContent = formatDiffPct(percentiles.p95, last_price);

  statProbProfit.textContent = `${Number(prob_profit_pct).toFixed(2)}%`;
  statProbProfit.className =
    prob_profit_pct >= 50
      ? "text-base sm:text-lg font-bold font-mono text-[#4ade80] mt-1.5"
      : "text-base sm:text-lg font-bold font-mono text-[#f43f5e] mt-1.5";

  statVolatility.textContent = `${Number(annual_volatility_pct).toFixed(2)}%`;
  const annFactor = data.annualization_factor || 252;
  statVolFactor.textContent = `σ × √${annFactor}`;
}

function renderMonteCarloChart(data, totalSimulations) {
  const ctx = document.getElementById("mc-chart").getContext("2d");
  const decimals = resolveDecimals(data);
  const isIDX = (data.yf_ticker || data.ticker || "").toUpperCase().endsWith(".JK");
  const tfUnit = (data.timeframe_unit || "Hari").toLowerCase();

  if (mcChartInstance) mcChartInstance.destroy();

  const samplePaths = (data.sample_paths || []).slice(0, 100);
  const datasets = samplePaths.map((path, index) => ({
    label: `Simulasi #${index + 1}`,
    data: path,
    borderColor: "rgba(148, 163, 184, 0.16)",
    borderWidth: 1,
    pointRadius: 0,
    fill: false,
    tension: 0.15,
    order: 2,
  }));

  datasets.push({
    label: "Mean Path",
    data: data.mean_path,
    borderColor: "#38bdf8",
    backgroundColor: "#38bdf8",
    borderWidth: 3,
    pointRadius: 0,
    pointHoverRadius: 4,
    fill: false,
    tension: 0.15,
    order: 1,
  });

  const yfLabel = data.yf_ticker && data.yf_ticker !== data.ticker ? ` (${data.yf_ticker})` : "";
  chartSubtitle.textContent = `${data.ticker}${yfLabel} [${data.timeframe || "1D"}] • ${samplePaths.length} sampel dari ${totalSimulations.toLocaleString("id-ID")} iterasi (${data.labels.length - 1} ${tfUnit})`;

  mcChartInstance = new Chart(ctx, {
    type: "line",
    data: { labels: data.labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 300 },
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#0f172a",
          borderColor: "#334155",
          borderWidth: 1,
          titleColor: "#f8fafc",
          bodyColor: "#38bdf8",
          filter: (tooltipItem) => tooltipItem.dataset.label === "Mean Path",
          callbacks: {
            label: (context) =>
              `Mean Path: ${formatPrice(context.parsed.y, data.ticker, decimals, data.yf_ticker)}`,
          },
        },
      },
      scales: {
        x: {
          ticks: { color: "#94a3b8", maxTicksLimit: 10, font: { size: 11 } },
          grid: { color: "rgba(51, 65, 85, 0.45)" },
        },
        y: {
          ticks: {
            color: "#94a3b8",
            font: { size: 11 },
            callback: (val) => formatNumberCompact(val, isIDX, decimals),
          },
          grid: { color: "rgba(51, 65, 85, 0.45)" },
        },
      },
    },
  });
}

/**
 * Percentile Fan Chart (P5, P10, P50, P90, P95 per langkah proyeksi)
 */
function renderFanChart(data) {
  const ctx = document.getElementById("fan-chart").getContext("2d");
  const decimals = resolveDecimals(data);
  const isIDX = (data.yf_ticker || data.ticker || "").toUpperCase().endsWith(".JK");
  const pp = data.percentile_paths || {};

  if (fanChartInstance) fanChartInstance.destroy();

  fanChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: data.labels,
      datasets: [
        {
          label: "P95",
          data: pp.p95 || [],
          borderColor: "rgba(192, 132, 252, 0.7)",
          borderWidth: 1,
          borderDash: [4, 3],
          pointRadius: 0,
          fill: false,
          tension: 0.2,
        },
        {
          label: "P5",
          data: pp.p5 || [],
          borderColor: "rgba(244, 63, 94, 0.75)",
          backgroundColor: "rgba(192, 132, 252, 0.12)",
          borderWidth: 1,
          borderDash: [4, 3],
          pointRadius: 0,
          fill: "-1",
          tension: 0.2,
        },
        {
          label: "P90",
          data: pp.p90 || [],
          borderColor: "rgba(56, 189, 248, 0.75)",
          borderWidth: 1.5,
          pointRadius: 0,
          fill: false,
          tension: 0.2,
        },
        {
          label: "P10",
          data: pp.p10 || [],
          borderColor: "rgba(56, 189, 248, 0.75)",
          backgroundColor: "rgba(56, 189, 248, 0.18)",
          borderWidth: 1.5,
          pointRadius: 0,
          fill: "-1",
          tension: 0.2,
        },
        {
          label: "Median (P50)",
          data: pp.p50 || [],
          borderColor: "#4ade80",
          borderWidth: 2.5,
          pointRadius: 0,
          pointHoverRadius: 4,
          fill: false,
          tension: 0.2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 300 },
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#0f172a",
          borderColor: "#334155",
          borderWidth: 1,
          titleColor: "#f8fafc",
          bodyColor: "#e2e8f0",
          callbacks: {
            label: (ctxItem) =>
              `${ctxItem.dataset.label}: ${formatPrice(ctxItem.parsed.y, data.ticker, decimals, data.yf_ticker)}`,
          },
        },
      },
      scales: {
        x: {
          ticks: { color: "#94a3b8", maxTicksLimit: 10, font: { size: 11 } },
          grid: { color: "rgba(51, 65, 85, 0.4)" },
        },
        y: {
          ticks: {
            color: "#94a3b8",
            font: { size: 11 },
            callback: (val) => formatNumberCompact(val, isIDX, decimals),
          },
          grid: { color: "rgba(51, 65, 85, 0.4)" },
        },
      },
    },
  });
}

function renderHistogramChart(data) {
  const ctx = document.getElementById("hist-chart").getContext("2d");
  const decimals = resolveDecimals(data);
  const isIDX = (data.yf_ticker || data.ticker || "").toUpperCase().endsWith(".JK");
  const bins = data.histogram || [];

  if (histChartInstance) histChartInstance.destroy();

  const labels = bins.map((b) => formatNumberCompact((b.bin_min + b.bin_max) / 2, isIDX, decimals));
  const counts = bins.map((b) => b.count);
  const bgColors = bins.map((b) =>
    (b.bin_min + b.bin_max) / 2 >= data.last_price
      ? "rgba(56, 189, 248, 0.72)"
      : "rgba(244, 63, 94, 0.65)"
  );
  const borderColors = bins.map((b) =>
    (b.bin_min + b.bin_max) / 2 >= data.last_price ? "#38bdf8" : "#f43f5e"
  );

  histSubtitle.textContent = `Distribusi frekuensi harga akhir dari ${(data.simulations || (data.final_prices || []).length).toLocaleString("id-ID")} iterasi (${bins.length} bin)`;

  histChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Frekuensi Iterasi",
          data: counts,
          backgroundColor: bgColors,
          borderColor: borderColors,
          borderWidth: 1,
          borderRadius: 3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 300 },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#0f172a",
          borderColor: "#334155",
          borderWidth: 1,
          titleColor: "#f8fafc",
          bodyColor: "#e2e8f0",
          callbacks: {
            title: (items) => {
              const b = bins[items[0]?.dataIndex ?? 0];
              if (!b) return "";
              return `Rentang: ${formatPrice(b.bin_min, data.ticker, decimals, data.yf_ticker)} – ${formatPrice(b.bin_max, data.ticker, decimals, data.yf_ticker)}`;
            },
            label: (item) => {
              const b = bins[item.dataIndex];
              if (!b) return "";
              return `Frekuensi: ${b.count} iterasi (${b.pct.toFixed(2)}%)`;
            },
          },
        },
      },
      scales: {
        x: {
          ticks: { color: "#94a3b8", maxTicksLimit: 8, maxRotation: 0, font: { size: 10 } },
          grid: { display: false },
        },
        y: {
          beginAtZero: true,
          ticks: { color: "#94a3b8", font: { size: 11 } },
          grid: { color: "rgba(51, 65, 85, 0.45)" },
        },
      },
    },
  });
}

function initializeTargetCalculator(data) {
  const decimals = resolveDecimals(data);
  const defaultTarget = Number((data.last_price * 1.05).toFixed(decimals));
  targetPriceInput.step = decimals > 0 ? String(Math.pow(10, -decimals)) : "1";
  targetPriceInput.value = defaultTarget;
  recalculateTargetProbability();
}

function recalculateTargetProbability() {
  if (!currentSimulationData || !Array.isArray(currentSimulationData.final_prices)) return;
  const finalPrices = currentSimulationData.final_prices;
  const total = finalPrices.length;
  const target = Number(targetPriceInput.value);

  if (!total || Number.isNaN(target) || target <= 0) {
    targetDiffHint.textContent = "Masukkan target harga yang valid (> 0).";
    targetProbAbove.textContent = "-";
    targetProbBelow.textContent = "-";
    targetBarAbove.style.width = "0%";
    targetBarBelow.style.width = "0%";
    return;
  }

  const base = currentSimulationData.last_price;
  const diffPct = ((target - base) / base) * 100;
  targetDiffHint.textContent = `Selisih dari S₀: ${diffPct >= 0 ? "+" : ""}${diffPct.toFixed(2)}%`;

  let aboveCount = 0;
  for (let i = 0; i < total; i += 1) {
    if (finalPrices[i] >= target) aboveCount += 1;
  }
  const belowCount = total - aboveCount;
  const abovePct = (aboveCount / total) * 100;
  const belowPct = (belowCount / total) * 100;

  targetProbAbove.textContent = `${abovePct.toFixed(2)}% (${aboveCount}/${total} iterasi)`;
  targetProbBelow.textContent = `${belowPct.toFixed(2)}% (${belowCount}/${total} iterasi)`;
  targetBarAbove.style.width = `${abovePct.toFixed(1)}%`;
  targetBarBelow.style.width = `${belowPct.toFixed(1)}%`;
}

function updateMathParametersPanel(data) {
  const decimals = resolveDecimals(data);
  const tf = (data.timeframe || "1D").toUpperCase();
  const perCandle = (TIMEFRAME_META[tf] || TIMEFRAME_META["1D"]).perCandle;

  const m = Number(data.mean_log_return ?? data.mean_daily_return ?? 0);
  const sigma = Number(data.volatility_per_candle ?? data.daily_volatility ?? 0);
  const impliedArith = Number(data.implied_arithmetic_drift ?? m + 0.5 * sigma * sigma);
  const var95 = data.var_95 || { p5: 0, amount: 0, pct: 0 };
  const es95 = data.expected_shortfall_95 || { tail_mean_price: 0, amount: 0, pct: 0 };

  paramMeanLabel.textContent = `Mean Log Return (m, ${perCandle})`;
  paramVolLabel.textContent = `Volatilitas (σ, ${perCandle})`;

  paramMeanReturn.textContent = m.toFixed(6);
  paramMeanReturnPct.textContent = `${(m * 100).toFixed(4)}% ${perCandle}`;

  paramDailyVol.textContent = sigma.toFixed(6);
  paramDailyVolPct.textContent = `${(sigma * 100).toFixed(4)}% ${perCandle}`;

  const varAmtStr = formatPrice(var95.amount, data.ticker, decimals, data.yf_ticker);
  const p5Str = formatPrice(var95.p5, data.ticker, decimals, data.yf_ticker);
  const p5RetPct = var95.p5_return_pct !== undefined ? `${var95.p5_return_pct >= 0 ? "+" : ""}${Number(var95.p5_return_pct).toFixed(2)}%` : `-${Number(var95.pct).toFixed(2)}%`;
  paramVar95.textContent = `${varAmtStr} (${Number(var95.pct).toFixed(2)}%)`;
  paramVar95P5.textContent = `Return kuantil P5: ${p5RetPct} (P5: ${p5Str})`;

  const esAmtStr = formatPrice(es95.amount, data.ticker, decimals, data.yf_ticker);
  const esMeanStr = formatPrice(es95.tail_mean_price, data.ticker, decimals, data.yf_ticker);
  const esRetPct = es95.tail_mean_return_pct !== undefined ? `${es95.tail_mean_return_pct >= 0 ? "+" : ""}${Number(es95.tail_mean_return_pct).toFixed(2)}%` : `-${Number(es95.pct).toFixed(2)}%`;
  paramEs95.textContent = `${esAmtStr} (${Number(es95.pct).toFixed(2)}%)`;
  paramEs95Mean.textContent = `Mean return 5% terburuk: ${esRetPct} (${esMeanStr})`;

  paramImpliedDrift.textContent = `Implied Arithmetic Drift (m + ½σ²): ${impliedArith.toFixed(6)} (${data.annualization_note || ""})`;
  paramSeedBadge.textContent = data.seed !== null && data.seed !== undefined ? `Seed: ${data.seed}` : "Seed: Acak";
}

function updateAutoSummary(data, periodLabel) {
  const decimals = resolveDecimals(data);
  const s0 = formatPrice(data.last_price, data.ticker, decimals, data.yf_ticker);
  const p5 = formatPrice(data.percentiles.p5, data.ticker, decimals, data.yf_ticker);
  const p10 = formatPrice(data.percentiles.p10, data.ticker, decimals, data.yf_ticker);
  const p50 = formatPrice(data.percentiles.p50, data.ticker, decimals, data.yf_ticker);
  const p90 = formatPrice(data.percentiles.p90, data.ticker, decimals, data.yf_ticker);
  const p95 = formatPrice(data.percentiles.p95, data.ticker, decimals, data.yf_ticker);
  const varAmt = formatPrice(data.var_95.amount, data.ticker, decimals, data.yf_ticker);
  const varPct = Number(data.var_95.pct).toFixed(2);
  const esAmt = formatPrice(data.expected_shortfall_95.amount, data.ticker, decimals, data.yf_ticker);
  const esPct = Number(data.expected_shortfall_95.pct).toFixed(2);
  const totalSims = data.simulations || (data.final_prices || []).length;
  const horizon = data.horizon || data.days || (data.labels.length - 1);
  const tfUnit = (data.timeframe_unit || "Hari").toLowerCase();

  const biasText =
    data.prob_profit_pct >= 55
      ? "cenderung optimistis (bullish)"
      : data.prob_profit_pct <= 45
      ? "cenderung tertekan (bearish)"
      : "relatif netral";

  autoSummaryText.innerHTML =
    `Berdasarkan simulasi Monte Carlo (GBM diskret konsisten) sebanyak <strong class="text-white">${totalSims.toLocaleString("id-ID")} iterasi</strong> untuk <strong class="text-[#38bdf8]">${escapeHtml(data.ticker)}</strong> pada timeframe <strong class="text-white">${escapeHtml(data.timeframe || "1D")}</strong> (histori <strong class="text-white">${escapeHtml(periodLabel)}</strong>, horizon <strong class="text-white">${horizon} ${escapeHtml(tfUnit)}</strong>) dari harga awal <strong class="text-white">${s0}</strong>, volatilitas tahunan tercatat <strong class="text-[#38bdf8]">${Number(data.annual_volatility_pct).toFixed(2)}%</strong>. ` +
    `Probabilitas profit mencapai <strong class="text-[#4ade80]">${Number(data.prob_profit_pct).toFixed(2)}%</strong> (${biasText}), dengan median <strong class="text-[#4ade80]">P50 = ${p50}</strong>, rentang P10–P90 pada <strong class="text-[#f43f5e]">${p10}</strong> – <strong class="text-[#c084fc]">${p90}</strong>, dan rentang kuantil P5–P95 pada <strong class="text-rose-300">${p5}</strong> – <strong class="text-purple-300">${p95}</strong> (rentang kuantil simulasi, bukan jaminan harga aktual). ` +
    `Risiko ekor menunjukkan <strong class="text-[#f43f5e]">VaR 95% = -${varAmt} (-${varPct}%)</strong> dan <strong class="text-rose-400">Expected Shortfall 95% = -${esAmt} (-${esPct}%)</strong>.`;
}

function renderSampleIterationsTable(data) {
  const finalPrices = data.final_prices || [];
  const decimals = resolveDecimals(data);
  const base = data.last_price;
  const limit = Math.min(10, finalPrices.length);

  tableTotalBadge.textContent = `Menampilkan ${limit} dari ${finalPrices.length.toLocaleString("id-ID")} iterasi`;

  if (limit === 0) {
    sampleIterationsBody.innerHTML =
      '<tr><td colspan="5" class="px-4 py-4 text-center text-slate-400 font-sans">Tidak ada data iterasi.</td></tr>';
    return;
  }

  const s0Str = formatPrice(base, data.ticker, decimals, data.yf_ticker);
  const rowsHtml = [];
  for (let i = 0; i < limit; i += 1) {
    const endPrice = finalPrices[i];
    const endStr = formatPrice(endPrice, data.ticker, decimals, data.yf_ticker);
    const changePct = ((endPrice - base) / base) * 100;
    const isProfit = endPrice >= base;
    const pctColor = isProfit ? "text-[#4ade80]" : "text-[#f43f5e]";
    const badgeClass = isProfit
      ? "bg-[#4ade80]/15 text-[#4ade80] border border-[#4ade80]/40"
      : "bg-[#f43f5e]/15 text-[#f43f5e] border border-[#f43f5e]/40";

    rowsHtml.push(`
      <tr class="hover:bg-slate-800/50 transition">
        <td class="px-4 py-2.5 text-slate-300">#${i + 1}</td>
        <td class="px-4 py-2.5 text-slate-200">${s0Str}</td>
        <td class="px-4 py-2.5 text-white font-semibold">${endStr}</td>
        <td class="px-4 py-2.5 ${pctColor} font-semibold">${changePct >= 0 ? "+" : ""}${changePct.toFixed(2)}%</td>
        <td class="px-4 py-2.5">
          <span class="inline-block px-2 py-0.5 rounded-full text-[11px] font-sans font-semibold ${badgeClass}">
            ${isProfit ? "Profit" : "Loss"}
          </span>
        </td>
      </tr>
    `);
  }
  sampleIterationsBody.innerHTML = rowsHtml.join("");
}

function exportResultsToCsv() {
  if (!currentSimulationData) return;
  const d = currentSimulationData;
  const finalPrices = d.final_prices || [];
  const total = finalPrices.length;
  const horizon = d.horizon || d.days || (d.labels.length - 1);
  const meta = d.data_metadata || {};

  const lines = [
    "RINGKASAN STATISTIK SIMULASI MONTE CARLO (GBM)",
    `Ticker,${d.ticker}`,
    `Yahoo_Ticker,${d.yf_ticker || d.ticker}`,
    `Timeframe,${d.timeframe || "1D"}`,
    `Periode_Historis,${currentPeriodLabel}`,
    `Rentang_Aktual,${formatDateShort(meta.actual_start_date)} s/d ${formatDateShort(meta.actual_end_date)}`,
    `Horizon_Langkah,${horizon}`,
    `Jumlah_Simulasi,${total}`,
    `Random_Seed,${d.seed ?? "Acak"}`,
    `Harga_Terakhir_S0,${d.last_price}`,
    `Kuantil_P5,${d.percentiles.p5}`,
    `Skenario_Pesimis_P10,${d.percentiles.p10}`,
    `Median_Prediksi_P50,${d.percentiles.p50}`,
    `Skenario_Optimis_P90,${d.percentiles.p90}`,
    `Kuantil_P95,${d.percentiles.p95}`,
    `Probabilitas_Profit_Pct,${d.prob_profit_pct}`,
    `Volatilitas_Tahunan_Pct,${d.annual_volatility_pct}`,
    `Mean_Log_Return_Per_Candle,${d.mean_log_return}`,
    `Volatility_Per_Candle,${d.volatility_per_candle}`,
    `Implied_Arithmetic_Drift,${d.implied_arithmetic_drift}`,
    `VaR_95_Nominal,${d.var_95.amount}`,
    `VaR_95_Pct,${d.var_95.pct}`,
    `Expected_Shortfall_95_Nominal,${d.expected_shortfall_95.amount}`,
    `Expected_Shortfall_95_Pct,${d.expected_shortfall_95.pct}`,
    "",
    "DAFTAR HARGA AKHIR SELURUH ITERASI",
    "No_Iterasi,Harga_Awal_S0,Harga_Akhir_ST,Perubahan_Pct,Status",
  ];

  for (let i = 0; i < total; i += 1) {
    const endPrice = finalPrices[i];
    const changePct = (((endPrice - d.last_price) / d.last_price) * 100).toFixed(2);
    lines.push(`${i + 1},${d.last_price},${endPrice},${changePct},${endPrice >= d.last_price ? "Profit" : "Loss"}`);
  }

  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeTicker = (d.ticker || "SIMULASI").replace(/[^A-Z0-9._-]/gi, "_");
  link.href = url;
  link.download = `monte_carlo_${safeTicker}_${d.timeframe || "1D"}_${horizon}step_${total}iter.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Rolling-Window Out-of-Sample Backtesting (1Y vs 3Y vs 5Y)
 */
async function runBacktest() {
  const ticker = tickerInput.value.trim().toUpperCase() || "BBCA.JK";
  const timeframe = timeframeSelect.value || "1D";
  const horizon = Number(btHorizonInput.value) || 20;
  const seedRaw = seedInput.value.trim();
  const seed = seedRaw !== "" ? Number(seedRaw) : 42;

  runBacktestBtn.disabled = true;
  btSpinner.classList.remove("hidden");
  btStatusMsg.className = "text-xs text-[#38bdf8]";
  btStatusMsg.textContent = `Menjalankan rolling-window backtest out-of-sample untuk ${ticker} (${timeframe}, horizon ${horizon}) pada histori 1Y, 3Y, dan 5Y...`;

  try {
    const res = await fetch(`${API_BASE_URL}/api/backtest`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker, timeframe, horizon, simulations: 1000, seed }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      btStatusMsg.className = "text-xs text-[#f43f5e]";
      btStatusMsg.textContent = data.detail || `Backtest gagal (HTTP ${res.status}).`;
      return;
    }

    renderBacktestResults(data);
    btStatusMsg.className = "text-xs text-[#4ade80]";
    btStatusMsg.textContent = `Backtest ${data.ticker} (${data.timeframe}, horizon ${data.horizon} ${data.timeframe_unit.toLowerCase()}) selesai. ${data.methodology}`;
  } catch (err) {
    btStatusMsg.className = "text-xs text-[#f43f5e]";
    btStatusMsg.textContent = "Gagal terhubung ke server backend untuk backtesting.";
  } finally {
    runBacktestBtn.disabled = false;
    btSpinner.classList.add("hidden");
  }
}

function renderBacktestResults(data) {
  const comps = data.comparisons || {};
  const periods = ["1y", "3y", "5y"];
  const rows = [];
  let bestPeriodForChart = null;

  for (const per of periods) {
    const item = comps[per];
    if (!item || !item.available) {
      const reason = item?.reason || "Data tidak tersedia.";
      rows.push(`
        <tr class="text-slate-400">
          <td class="px-3.5 py-2.5 font-semibold text-white">${per.toUpperCase()}</td>
          <td colspan="7" class="px-3.5 py-2.5 font-sans text-amber-300">${escapeHtml(reason)}</td>
        </tr>
      `);
      continue;
    }

    if (!bestPeriodForChart) bestPeriodForChart = item;
    const covColor =
      item.coverage_p5_p95_pct >= 80 && item.coverage_p5_p95_pct <= 96
        ? "text-[#4ade80]"
        : "text-amber-300";
    const varColor =
      item.var_95_breach_rate_pct <= 8 ? "text-[#4ade80]" : "text-[#f43f5e]";

    rows.push(`
      <tr class="hover:bg-slate-800/50">
        <td class="px-3.5 py-2.5 font-semibold text-[#38bdf8]">${escapeHtml(item.period)}</td>
        <td class="px-3.5 py-2.5 text-slate-300">${formatDateShort(item.actual_start_date)} – ${formatDateShort(item.actual_end_date)} (${item.candle_count})</td>
        <td class="px-3.5 py-2.5">${item.windows_tested} <span class="text-[10px] text-slate-400">(~${item.non_overlapping_blocks || "?"} indep.)</span></td>
        <td class="px-3.5 py-2.5 font-semibold ${covColor}">${item.coverage_p5_p95_pct.toFixed(2)}%</td>
        <td class="px-3.5 py-2.5 font-semibold ${varColor}">${item.var_95_breach_rate_pct.toFixed(2)}%</td>
        <td class="px-3.5 py-2.5">${item.mae}</td>
        <td class="px-3.5 py-2.5">${item.mape_pct.toFixed(2)}%</td>
        <td class="px-3.5 py-2.5">${item.rmse}</td>
      </tr>
    `);
  }

  btTableBody.innerHTML = rows.join("");
  btResultsWrapper.classList.remove("hidden");

  if (bestPeriodForChart && Array.isArray(bestPeriodForChart.window_samples)) {
    renderBacktestChart(data, bestPeriodForChart);
  }
}

function renderBacktestChart(btData, periodResult) {
  const ctx = document.getElementById("bt-chart").getContext("2d");
  if (btChartInstance) btChartInstance.destroy();

  const samples = periodResult.window_samples || [];
  btChartTitle.textContent = `Backtest Out-of-Sample ${btData.ticker} (${periodResult.period} • ${btData.timeframe}): Harga Aktual vs Median P50 & Rentang P5–P95`;

  btChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: samples.map((s) => s.date),
      datasets: [
        {
          label: "P95",
          data: samples.map((s) => s.p95),
          borderColor: "rgba(192, 132, 252, 0.55)",
          borderWidth: 1,
          borderDash: [3, 3],
          pointRadius: 0,
          fill: false,
        },
        {
          label: "P5",
          data: samples.map((s) => s.p5),
          borderColor: "rgba(244, 63, 94, 0.55)",
          backgroundColor: "rgba(56, 189, 248, 0.12)",
          borderWidth: 1,
          borderDash: [3, 3],
          pointRadius: 0,
          fill: "-1",
        },
        {
          label: "Median Prediksi (P50)",
          data: samples.map((s) => s.p50),
          borderColor: "#38bdf8",
          borderWidth: 2,
          pointRadius: 2,
          fill: false,
        },
        {
          label: "Harga Aktual",
          data: samples.map((s) => s.actual_price),
          borderColor: "#4ade80",
          borderWidth: 2.5,
          pointRadius: 3,
          fill: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          labels: { color: "#cbd5e1", font: { size: 11 } },
        },
      },
      scales: {
        x: {
          ticks: { color: "#94a3b8", maxTicksLimit: 10, font: { size: 10 } },
          grid: { color: "rgba(51, 65, 85, 0.35)" },
        },
        y: {
          ticks: { color: "#94a3b8", font: { size: 11 } },
          grid: { color: "rgba(51, 65, 85, 0.35)" },
        },
      },
    },
  });
}

// --- AI Quant Analyst ---
function setAiControlsEnabled(enabled) {
  aiAnalyzeBtn.disabled = !enabled;
  aiSendBtn.disabled = !enabled;
  aiQuickPromptBtns.forEach((btn) => {
    btn.disabled = !enabled;
  });
}

function updateAiModeBadge(mode = null) {
  if (mode === "gemini") {
    aiModeBadge.textContent = "Live Gemini AI";
    aiModeBadge.className =
      "px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#a855f7]/20 border border-[#a855f7]/50 text-[#c084fc]";
    return;
  }
  if (mode === "offline_fallback") {
    aiModeBadge.textContent = "Offline Mode";
    aiModeBadge.className =
      "px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 border border-amber-500/40 text-amber-300";
    return;
  }
  if (serverHasGeminiKey) {
    aiModeBadge.textContent = "Live Gemini AI (Siap)";
    aiModeBadge.className =
      "px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#a855f7]/20 border border-[#a855f7]/50 text-[#c084fc]";
  } else {
    aiModeBadge.textContent = "Offline Mode";
    aiModeBadge.className =
      "px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-800 border border-[#334155] text-slate-300";
  }
}

async function checkServerAiStatus() {
  try {
    const res = await fetch(`${API_BASE_URL}/api/health`);
    const info = await res.json().catch(() => ({}));
    serverHasGeminiKey = Boolean(info.ai_configured);
    updateAiModeBadge();
  } catch (err) {
    serverHasGeminiKey = false;
  }
}

function formatInlineMarkdown(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
    .replace(/\*(.+?)\*/g, '<em class="text-slate-200 italic">$1</em>')
    .replace(
      /`(.+?)`/g,
      '<code class="px-1.5 py-0.5 rounded bg-slate-800 text-[#38bdf8] font-mono text-xs">$1</code>'
    );
}

function renderAiMarkdown(markdownText) {
  const lines = String(markdownText || "").split(/\r?\n/);
  const htmlParts = [];
  let inList = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inList) {
        htmlParts.push("</ul>");
        inList = false;
      }
      continue;
    }
    if (/^[-*•]\s+/.test(line)) {
      if (!inList) {
        htmlParts.push('<ul class="list-disc pl-5 space-y-1.5 text-slate-200">');
        inList = true;
      }
      htmlParts.push(`<li>${formatInlineMarkdown(line.replace(/^[-*•]\s+/, ""))}</li>`);
    } else if (/^#{1,3}\s+/.test(line)) {
      if (inList) {
        htmlParts.push("</ul>");
        inList = false;
      }
      htmlParts.push(`<h3 class="text-sm font-semibold text-[#38bdf8] pt-1">${formatInlineMarkdown(line.replace(/^#{1,3}\s+/, ""))}</h3>`);
    } else {
      if (inList) {
        htmlParts.push("</ul>");
        inList = false;
      }
      htmlParts.push(`<p class="text-slate-200">${formatInlineMarkdown(line)}</p>`);
    }
  }
  if (inList) htmlParts.push("</ul>");
  return htmlParts.join("");
}

async function runAiAnalysis(question = "") {
  if (!currentSimulationData) {
    aiOutput.innerHTML =
      '<p class="text-xs text-[#f43f5e]">Jalankan simulasi terlebih dahulu sebelum meminta analisis AI.</p>';
    return;
  }

  const payload = {
    simulation_data: {
      ticker: currentSimulationData.ticker,
      yf_ticker: currentSimulationData.yf_ticker,
      timeframe: currentSimulationData.timeframe,
      timeframe_unit: currentSimulationData.timeframe_unit,
      price_decimals: currentSimulationData.price_decimals,
      last_price: currentSimulationData.last_price,
      days: currentSimulationData.days,
      horizon: currentSimulationData.horizon,
      simulations: currentSimulationData.simulations,
      annual_volatility_pct: currentSimulationData.annual_volatility_pct,
      annualization_note: currentSimulationData.annualization_note,
      prob_profit_pct: currentSimulationData.prob_profit_pct,
      percentiles: currentSimulationData.percentiles,
      mean_log_return: currentSimulationData.mean_log_return,
      volatility_per_candle: currentSimulationData.volatility_per_candle,
      implied_arithmetic_drift: currentSimulationData.implied_arithmetic_drift,
      var_95: currentSimulationData.var_95,
      expected_shortfall_95: currentSimulationData.expected_shortfall_95,
      data_metadata: currentSimulationData.data_metadata,
    },
    question: question || null,
  };

  aiLoading.classList.remove("hidden");
  setAiControlsEnabled(false);

  try {
    const response = await fetch(`${API_BASE_URL}/api/ai-analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      aiOutput.innerHTML = `<p class="text-xs text-[#f43f5e]">${escapeHtml(
        data.detail || `Gagal menjalankan AI Quant Analyst (HTTP ${response.status}).`
      )}</p>`;
      return;
    }
    updateAiModeBadge(data.mode);
    aiOutput.innerHTML = renderAiMarkdown(data.analysis || "Tidak ada respons analisis.");
  } catch (err) {
    updateAiModeBadge("offline_fallback");
    aiOutput.innerHTML =
      '<p class="text-xs text-[#f43f5e]">Gagal terhubung ke server backend (port 8000). Pastikan FastAPI sudah berjalan.</p>';
  } finally {
    aiLoading.classList.add("hidden");
    setAiControlsEnabled(Boolean(currentSimulationData));
  }
}

function applySimulationResults(data, totalSimulations, periodLabel) {
  currentSimulationData = data;
  currentPeriodLabel = periodLabel;
  exportCsvBtn.disabled = false;
  setAiControlsEnabled(true);

  updateDataProvenance(data);
  updateStatCards(data);
  renderMonteCarloChart(data, totalSimulations);
  renderFanChart(data);
  renderHistogramChart(data);
  initializeTargetCalculator(data);
  updateMathParametersPanel(data);
  updateAutoSummary(data, periodLabel);
  renderSampleIterationsTable(data);
}

async function runTickerSimulation() {
  const ticker = tickerInput.value.trim().toUpperCase() || "BBCA.JK";
  const timeframe = timeframeSelect.value || "1D";
  const period = periodSelect.value || "1y";
  const days = Number(daysInput.value) || 30;
  const simulations = Number(simulationsInput.value) || 1000;
  const seedRaw = seedInput.value.trim();
  const seed = seedRaw !== "" ? Number(seedRaw) : null;
  const periodLabel = PERIOD_LABELS[period] || period;

  tickerInput.value = ticker;
  updateActiveChip(ticker);
  updateHorizonLabel();
  renderTradingViewWidget(ticker, timeframe);
  setStatus("loading", `Menjalankan ${simulations.toLocaleString("id-ID")} simulasi ${ticker} (${timeframe}, ${periodLabel})...`);

  const startTime = performance.now();

  try {
    const response = await fetch(`${API_BASE_URL}/api/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker, period, timeframe, days, simulations, seed }),
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      setStatus("error", data.detail || `Simulasi gagal (HTTP ${response.status}).`);
      return;
    }

    const elapsedMs = Math.round(performance.now() - startTime);
    applySimulationResults(data, simulations, periodLabel);
    setStatus(
      "success",
      `Simulasi ${data.ticker} (${data.timeframe}) selesai (${simulations.toLocaleString("id-ID")} iterasi, ${elapsedMs} ms).`
    );
  } catch (err) {
    setStatus(
      "error",
      "Gagal terhubung ke server backend (port 8000). Pastikan FastAPI sudah berjalan."
    );
  }
}

async function runCsvSimulation(file) {
  if (!file) return;
  const days = Number(daysInput.value) || 30;
  const simulations = Number(simulationsInput.value) || 1000;
  const timeframe = timeframeSelect.value || "1D";
  const seedRaw = seedInput.value.trim();

  setStatus("loading", `Memproses CSV "${file.name}" (${simulations.toLocaleString("id-ID")} iterasi)...`);

  const formData = new FormData();
  formData.append("file", file);
  formData.append("days", String(days));
  formData.append("simulations", String(simulations));
  formData.append("timeframe", timeframe);
  if (seedRaw !== "") formData.append("seed", seedRaw);

  const startTime = performance.now();

  try {
    const response = await fetch(`${API_BASE_URL}/api/simulate-csv`, {
      method: "POST",
      body: formData,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setStatus("error", data.detail || `Gagal memproses CSV (HTTP ${response.status}).`);
      return;
    }

    const elapsedMs = Math.round(performance.now() - startTime);
    applySimulationResults(data, simulations, `CSV (${file.name})`);
    setStatus(
      "success",
      `Simulasi CSV "${file.name}" selesai (${simulations.toLocaleString("id-ID")} iterasi, ${elapsedMs} ms).`
    );
  } catch (err) {
    setStatus(
      "error",
      "Gagal terhubung ke server backend (port 8000). Pastikan FastAPI sudah berjalan."
    );
  } finally {
    csvFileInput.value = "";
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  runTickerSimulation();
});

timeframeSelect.addEventListener("change", () => {
  updateHorizonLabel();
});

presetChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    const symbol = chip.dataset.symbol;
    if (symbol) {
      tickerInput.value = symbol;
      runTickerSimulation();
    }
  });
});

targetPriceInput.addEventListener("input", () => recalculateTargetProbability());

targetPresetBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!currentSimulationData) return;
    const pct = Number(btn.dataset.targetPct || 0);
    const decimals = resolveDecimals(currentSimulationData);
    targetPriceInput.value = Number((currentSimulationData.last_price * (1 + pct / 100)).toFixed(decimals));
    recalculateTargetProbability();
  });
});

exportCsvBtn.addEventListener("click", () => exportResultsToCsv());
runBacktestBtn.addEventListener("click", () => runBacktest());

csvBtn.addEventListener("click", () => csvFileInput.click());
csvFileInput.addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (file) runCsvSimulation(file);
});

aiAnalyzeBtn.addEventListener("click", () => runAiAnalysis(""));

aiQuickPromptBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const prompt = btn.dataset.aiPrompt || "";
    if (prompt) {
      aiQuestionInput.value = prompt;
      runAiAnalysis(prompt);
    }
  });
});

aiQuestionForm.addEventListener("submit", (event) => {
  event.preventDefault();
  runAiAnalysis(aiQuestionInput.value.trim());
});

window.addEventListener("DOMContentLoaded", () => {
  updateHorizonLabel();
  updateAiModeBadge();
  checkServerAiStatus();
  runTickerSimulation();
});
