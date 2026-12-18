const API_BASE_URL = (() => {
  if (typeof window !== "undefined" && window.__QUANTARA_API_BASE__) {
    return window.__QUANTARA_API_BASE__;
  }
  const savedBase =
    typeof localStorage !== "undefined" ? localStorage.getItem("quantara_api_base") : null;
  if (savedBase && /^https?:\/\//i.test(savedBase)) {
    return savedBase.replace(/\/+$/, "");
  }
  const proto = window.location.protocol;
  if (
    proto === "file:" ||
    proto === "capacitor:" ||
    proto === "ionic:" ||
    ((window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost") &&
      window.location.port === "5500")
  ) {
    return "http://127.0.0.1:8080";
  }
  return window.location.origin;
})();

// --- Navigation & Layout Elements ---
const sidebar = document.getElementById("sidebar");
const mobileSidebarBackdrop = document.getElementById("mobile-sidebar-backdrop");
const mobileMenuBtn = document.getElementById("mobile-menu-btn");
const closeSidebarBtn = document.getElementById("close-sidebar-btn");
const navItems = document.querySelectorAll(".nav-item[data-page]");
const pageViews = document.querySelectorAll(".page-view");
const gotoPageBtns = document.querySelectorAll("[data-goto-page]");
const pageTitleEl = document.getElementById("page-title");
const pageSubtitleEl = document.getElementById("page-subtitle");
const sidebarQuickRunBtn = document.getElementById("sidebar-quick-run-btn");
const sidebarHistoryBadge = document.getElementById("sidebar-history-badge");

const mcTabBtns = document.querySelectorAll(".mc-tab-btn[data-mc-tab]");
const mcTabPanels = document.querySelectorAll(".mc-tab-panel");

// --- Simulation Form & Core Controls ---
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

// --- Dashboard 5 Metric Cards & Quick Summary ---
const dashCurrentPrice = document.getElementById("dash-current-price");
const dashSymbolSub = document.getElementById("dash-symbol-sub");
const dashExpectedPrice = document.getElementById("dash-expected-price");
const dashExpectedSub = document.getElementById("dash-expected-sub");
const dashExpectedReturn = document.getElementById("dash-expected-return");
const dashProbSub = document.getElementById("dash-prob-sub");
const dashVolatility = document.getElementById("dash-volatility");
const dashVolSub = document.getElementById("dash-vol-sub");
const dashRiskLevel = document.getElementById("dash-risk-level");
const dashRiskSub = document.getElementById("dash-risk-sub");
const dashRangeP10P90 = document.getElementById("dash-range-p10-p90");
const dashRangeP5P95 = document.getElementById("dash-range-p5-p95");
const dashMaxDd = document.getElementById("dash-max-dd");
const dashCvar95 = document.getElementById("dash-cvar95");

// --- Overview Quantile Strip ---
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

// --- Risk Cards (Tab 4 & Risk Page) ---
const tabRiskVar = document.getElementById("tab-risk-var");
const tabRiskVarSub = document.getElementById("tab-risk-var-sub");
const tabRiskCvar = document.getElementById("tab-risk-cvar");
const tabRiskCvarSub = document.getElementById("tab-risk-cvar-sub");
const tabRiskDd = document.getElementById("tab-risk-dd");
const tabRiskDdSub = document.getElementById("tab-risk-dd-sub");
const tabRiskLoss = document.getElementById("tab-risk-loss");
const tabRiskCi = document.getElementById("tab-risk-ci");

const riskPageVar = document.getElementById("risk-page-var");
const riskPageVarSub = document.getElementById("risk-page-var-sub");
const riskPageCvar = document.getElementById("risk-page-cvar");
const riskPageCvarSub = document.getElementById("risk-page-cvar-sub");
const riskPageDd = document.getElementById("risk-page-dd");
const riskPageDdSub = document.getElementById("risk-page-dd-sub");
const riskPageLoss = document.getElementById("risk-page-loss");
const riskPageCi = document.getElementById("risk-page-ci");

// --- Summary, Target Calculator & GBM Params ---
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

// --- Backtesting Elements ---
const btHorizonInput = document.getElementById("bt-horizon-input");
const runBacktestBtn = document.getElementById("run-backtest-btn");
const btSpinner = document.getElementById("bt-spinner");
const btStatusMsg = document.getElementById("bt-status-msg");
const btResultsWrapper = document.getElementById("bt-results-wrapper");
const btTableBody = document.getElementById("bt-table-body");
const btChartTitle = document.getElementById("bt-chart-title");

const sampleIterationsBody = document.getElementById("sample-iterations-body");
const tableTotalBadge = document.getElementById("table-total-badge");

// --- AI Quant Analyst Elements ---
const aiModeBadge = document.getElementById("ai-mode-badge");
const aiCtxSymbol = document.getElementById("ai-ctx-symbol");
const aiCtxS0 = document.getElementById("ai-ctx-s0");
const aiCtxP50 = document.getElementById("ai-ctx-p50");
const aiCtxProb = document.getElementById("ai-ctx-prob");
const aiCtxVar = document.getElementById("ai-ctx-var");
const aiAnalyzeBtn = document.getElementById("ai-analyze-btn");
const aiQuickPromptBtns = document.querySelectorAll(".ai-quick-prompt");
const aiQuestionForm = document.getElementById("ai-question-form");
const aiQuestionInput = document.getElementById("ai-question-input");
const aiSendBtn = document.getElementById("ai-send-btn");
const aiLoading = document.getElementById("ai-loading");
const aiOutput = document.getElementById("ai-output");

// --- Simulation History Elements ---
const historyTableBody = document.getElementById("history-table-body");
const clearHistoryBtn = document.getElementById("clear-history-btn");

// --- Chart Instances & State ---
let mcChartInstance = null;
let fanChartInstance = null;
let histVsSimChartInstance = null;
let histChartInstance = null;
let percentileBarChartInstance = null;
let drawdownChartInstance = null;
let btChartInstance = null;

let currentSimulationData = null;
let currentPeriodLabel = "1 Tahun";
let currentPeriodCode = "1y";
let serverHasGeminiKey = false;
let activePage = "dashboard";
let activeMcTab = "overview";

const HISTORY_STORAGE_KEY = "quantara_sim_history";

const PAGE_META = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Ringkasan metrik utama, pergerakan pasar, dan status simulasi Monte Carlo",
  },
  settings: {
    title: "Pengaturan Simulasi",
    subtitle: "Konfigurasi instrumen, timeframe, data historis Yahoo Finance / CSV, dan parameter GBM",
  },
  results: {
    title: "Simulasi Monte Carlo",
    subtitle: "Atur parameter simulasi dan eksplorasi hasil Monte Carlo (5 tab) dalam satu layar terpadu",
  },
  risk: {
    title: "AI Quant Analyst",
    subtitle: "Asisten riset kuantitatif AI untuk interpretasi simulasi Monte Carlo, risiko ekor, dan presentasi",
  },
  history: {
    title: "Riwayat Simulasi",
    subtitle: "Daftar simulasi tersimpan di perangkat untuk perbandingan dan muat ulang cepat",
  },
};

const PERIOD_LABELS = {
  "6mo": "6 Bulan",
  "1y": "1 Tahun",
  "2y": "2 Tahun",
  "3y": "3 Tahun",
  "5y": "5 Tahun",
  "10y": "10 Tahun",
  "max": "Maksimal (IPO)",
  "custom": "Custom",
};

const customDateRow = document.getElementById("custom-date-row");
const startDateInput = document.getElementById("start-date-input");
const endDateInput = document.getElementById("end-date-input");
const dashTfSelect = document.getElementById("dash-tf-select");
const dashPeriodSelect = document.getElementById("dash-period-select");
const dashCustomDateRow = document.getElementById("dash-custom-date-row");
const dashStartDate = document.getElementById("dash-start-date");
const dashEndDate = document.getElementById("dash-end-date");
const dashApplyBtn = document.getElementById("dash-apply-btn");

function initDefaultCustomDates() {
  const today = new Date();
  const twoYearsAgo = new Date();
  twoYearsAgo.setFullYear(today.getFullYear() - 2);
  const fmt = (d) => d.toISOString().slice(0, 10);
  const startDef = fmt(twoYearsAgo);
  const endDef = fmt(today);
  if (startDateInput && !startDateInput.value) startDateInput.value = startDef;
  if (endDateInput && !endDateInput.value) endDateInput.value = endDef;
  if (dashStartDate && !dashStartDate.value) dashStartDate.value = startDef;
  if (dashEndDate && !dashEndDate.value) dashEndDate.value = endDef;
}

function syncPeriodAndTfControls(source = "main") {
  if (source === "dash") {
    if (dashTfSelect) timeframeSelect.value = dashTfSelect.value;
    if (dashPeriodSelect) periodSelect.value = dashPeriodSelect.value;
    if (dashStartDate && startDateInput) startDateInput.value = dashStartDate.value;
    if (dashEndDate && endDateInput) endDateInput.value = dashEndDate.value;
  } else {
    if (dashTfSelect) dashTfSelect.value = timeframeSelect.value;
    if (dashPeriodSelect) dashPeriodSelect.value = periodSelect.value;
    if (dashStartDate && startDateInput) dashStartDate.value = startDateInput.value;
    if (dashEndDate && endDateInput) dashEndDate.value = endDateInput.value;
  }
  const isCustom = periodSelect.value === "custom";
  if (customDateRow) customDateRow.classList.toggle("hidden", !isCustom);
  if (dashCustomDateRow) dashCustomDateRow.classList.toggle("hidden", !isCustom);
  updateHorizonLabel();
}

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

// --- Sidebar & Tab Routing ---
function openMobileSidebar() {
  if (!sidebar) return;
  sidebar.classList.remove("-translate-x-full");
  if (mobileSidebarBackdrop) mobileSidebarBackdrop.classList.remove("hidden");
}

function closeMobileSidebar() {
  if (!sidebar) return;
  sidebar.classList.add("-translate-x-full");
  if (mobileSidebarBackdrop) mobileSidebarBackdrop.classList.add("hidden");
}

function getZoomPluginConfig() {
  return {
    zoom: {
      wheel: { enabled: true },
      pinch: { enabled: true },
      mode: "xy",
    },
    pan: {
      enabled: true,
      mode: "xy",
    },
  };
}

function resizeVisibleCharts() {
  requestAnimationFrame(() => {
    [
      mcChartInstance,
      fanChartInstance,
      histVsSimChartInstance,
      histChartInstance,
      percentileBarChartInstance,
      drawdownChartInstance,
      btChartInstance,
    ].forEach((inst) => {
      if (inst && typeof inst.resize === "function") {
        try {
          inst.resize();
        } catch (_) {}
      }
    });
  });
}

function switchPage(pageId) {
  if (pageId === "settings") pageId = "results";
  if (!PAGE_META[pageId]) pageId = "dashboard";
  activePage = pageId;

  pageViews.forEach((sec) => {
    sec.classList.toggle("hidden", sec.id !== `page-${pageId}`);
  });

  navItems.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.page === pageId);
  });

  if (pageTitleEl) pageTitleEl.textContent = PAGE_META[pageId].title;
  if (pageSubtitleEl) pageSubtitleEl.textContent = PAGE_META[pageId].subtitle;

  closeMobileSidebar();
  window.scrollTo({ top: 0, behavior: "instant" });
  resizeVisibleCharts();
}

function switchMcTab(tabId) {
  activeMcTab = tabId;
  mcTabBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mcTab === tabId);
  });
  mcTabPanels.forEach((panel) => {
    panel.classList.toggle("hidden", panel.id !== `mc-tab-${tabId}`);
  });
  resizeVisibleCharts();
}

// --- TradingView & Symbol Normalization ---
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
  if (!container) return;
  container.innerHTML = "";

  if (tvSymbolLabel) tvSymbolLabel.textContent = `${tvSymbol} • ${tf}`;
  if (activeSymbolBadge) activeSymbolBadge.textContent = `${tvSymbol} • ${tf}`;
  if (provenanceChartSource) {
    provenanceChartSource.innerHTML = `<strong class="text-slate-300">Visualisasi Chart:</strong> TradingView Widget (${escapeHtml(tvSymbol)}, interval ${escapeHtml(tf)}) — hanya visualisasi, terpisah dari data komputasi`;
  }

  if (typeof TradingView === "undefined") {
    container.innerHTML =
      '<div class="h-full min-h-[440px] flex items-center justify-center text-sm text-slate-400 p-4 text-center">Widget TradingView tidak dapat dimuat. Periksa koneksi internet Anda.</div>';
    return;
  }

  const widgetDiv = document.createElement("div");
  widgetDiv.id = "tv-widget-inner";
  widgetDiv.style.height = "100%";
  widgetDiv.style.minHeight = "460px";
  container.appendChild(widgetDiv);

  new TradingView.widget({
    autosize: true,
    symbol: tvSymbol,
    interval: tvInterval,
    timezone: "Asia/Jakarta",
    theme: "dark",
    style: "1",
    locale: "id",
    toolbar_bg: "#111827",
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
    statusText.className = "truncate text-[#38bdf8]";
    runBtn.disabled = true;
    csvBtn.disabled = true;
    if (sidebarQuickRunBtn) sidebarQuickRunBtn.disabled = true;
    if (errorAlertBanner) errorAlertBanner.classList.add("hidden");
  } else {
    statusSpinner.classList.add("hidden");
    runBtn.disabled = false;
    csvBtn.disabled = false;
    if (sidebarQuickRunBtn) sidebarQuickRunBtn.disabled = false;
    if (type === "success") {
      statusText.className = "truncate text-emerald-400";
      apiDot.className = "inline-block h-2 w-2 rounded-full bg-emerald-400";
      if (errorAlertBanner) errorAlertBanner.classList.add("hidden");
    } else if (type === "error") {
      statusText.className = "truncate text-rose-400";
      apiDot.className = "inline-block h-2 w-2 rounded-full bg-rose-400";
      if (errorAlertBanner) {
        errorAlertBanner.textContent = `⚠ ${message}`;
        errorAlertBanner.classList.remove("hidden");
      }
    } else {
      statusText.className = "truncate text-slate-400";
      if (errorAlertBanner) errorAlertBanner.classList.add("hidden");
    }
  }
  statusText.textContent = message;
  statusText.title = message;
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
    `<strong class="text-slate-200">Data Historis Simulasi (on-demand, bukan streaming real-time):</strong> ${escapeHtml(source)} (${escapeHtml(data.yf_ticker || data.ticker)}, ${escapeHtml(tf)}) ` +
    `• Rentang aktual: <span class="font-mono text-slate-200">${escapeHtml(startDate)} s/d ${escapeHtml(endDate)}</span> (${escapeHtml(candles)} candle, ${escapeHtml(meta.return_observations ?? "-")} observasi return${escapeHtml(extra)}) • Diambil: ${escapeHtml(fetched)}`;

  const warnings = meta.warnings || [];
  if (warnings.length > 0) {
    provenanceWarnings.innerHTML = warnings.map((w) => `<div>⚠ ${escapeHtml(w)}</div>`).join("");
    provenanceWarnings.classList.remove("hidden");
  } else {
    provenanceWarnings.innerHTML = "";
    provenanceWarnings.classList.add("hidden");
  }
}

// --- Dashboard 5 Metric Cards + Risk Cards + Overview Strip ---
function updateStatCards(data) {
  const { ticker, yf_ticker, last_price, percentiles, prob_profit_pct, annual_volatility_pct } = data;
  const decimals = resolveDecimals(data);
  const meanPath = data.mean_path || [];
  const expectedFinal = meanPath.length ? meanPath[meanPath.length - 1] : percentiles.p50;
  const expectedReturnPct = last_price > 0 ? ((expectedFinal - last_price) / last_price) * 100 : 0;
  const probLossPct = Math.max(0, 100 - Number(prob_profit_pct));
  const annVol = Number(annual_volatility_pct);
  const var95 = data.var_95 || { amount: 0, pct: 0, p5: percentiles.p5 };
  const es95 = data.expected_shortfall_95 || { amount: 0, pct: 0, tail_mean_price: percentiles.p5 };
  const maxDd = data.max_drawdown || { median_pct: 0, p95_worst_pct: 0 };

  const s0Str = formatPrice(last_price, ticker, decimals, yf_ticker);
  const expStr = formatPrice(expectedFinal, ticker, decimals, yf_ticker);
  const p5Str = formatPrice(percentiles.p5, ticker, decimals, yf_ticker);
  const p10Str = formatPrice(percentiles.p10, ticker, decimals, yf_ticker);
  const p50Str = formatPrice(percentiles.p50, ticker, decimals, yf_ticker);
  const p90Str = formatPrice(percentiles.p90, ticker, decimals, yf_ticker);
  const p95Str = formatPrice(percentiles.p95, ticker, decimals, yf_ticker);

  // 1. Dashboard 5 KPI Cards
  dashCurrentPrice.textContent = s0Str;
  dashSymbolSub.textContent = `${ticker} • ${data.timeframe || "1D"} (${data.horizon || data.days} ${(data.timeframe_unit || "Hari").toLowerCase()})`;

  dashExpectedPrice.textContent = expStr;
  dashExpectedSub.textContent = `Median P50: ${p50Str}`;

  const retSign = expectedReturnPct >= 0 ? "+" : "";
  dashExpectedReturn.textContent = `${retSign}${expectedReturnPct.toFixed(2)}%`;
  dashExpectedReturn.className =
    expectedReturnPct >= 0
      ? "text-lg sm:text-xl font-bold font-mono tabular-nums text-emerald-400 mt-2 truncate"
      : "text-lg sm:text-xl font-bold font-mono tabular-nums text-rose-400 mt-2 truncate";
  dashProbSub.textContent = `Prob. Profit: ${Number(prob_profit_pct).toFixed(2)}%`;

  dashVolatility.textContent = `${annVol.toFixed(2)}%`;
  const annFactor = data.annualization_factor || 252;
  dashVolSub.textContent = `σ × √${annFactor}`;

  let riskText = "Rendah";
  let riskBadgeClass = "inline-block px-2.5 py-0.5 rounded-md text-sm font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30";
  if (annVol >= 35 || Number(var95.pct) >= 20) {
    riskText = "Tinggi";
    riskBadgeClass = "inline-block px-2.5 py-0.5 rounded-md text-sm font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30";
  } else if (annVol >= 18 || Number(var95.pct) >= 10) {
    riskText = "Sedang";
    riskBadgeClass = "inline-block px-2.5 py-0.5 rounded-md text-sm font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30";
  }
  dashRiskLevel.textContent = riskText;
  dashRiskLevel.className = riskBadgeClass;
  dashRiskSub.textContent = `VaR 95%: -${Number(var95.pct).toFixed(2)}%`;

  // Dashboard Quick Summary
  dashRangeP10P90.textContent = `${p10Str} – ${p90Str}`;
  dashRangeP5P95.textContent = `${p5Str} – ${p95Str}`;
  dashMaxDd.textContent = `-${Number(maxDd.median_pct).toFixed(2)}% / -${Number(maxDd.p95_worst_pct).toFixed(2)}%`;
  dashCvar95.textContent = `${formatPrice(es95.amount, ticker, decimals, yf_ticker)} (-${Number(es95.pct).toFixed(2)}%)`;

  // 2. Overview Quantile Strip
  statLastPrice.textContent = s0Str;
  statP5.textContent = p5Str;
  statP10.textContent = p10Str;
  statP50.textContent = p50Str;
  statP90.textContent = p90Str;
  statP95.textContent = p95Str;

  statP5Diff.textContent = formatDiffPct(percentiles.p5, last_price);
  statP10Diff.textContent = formatDiffPct(percentiles.p10, last_price);
  statP50Diff.textContent = formatDiffPct(percentiles.p50, last_price);
  statP90Diff.textContent = formatDiffPct(percentiles.p90, last_price);
  statP95Diff.textContent = formatDiffPct(percentiles.p95, last_price);

  statProbProfit.textContent = `${Number(prob_profit_pct).toFixed(2)}%`;
  statProbProfit.className =
    prob_profit_pct >= 50
      ? "text-sm sm:text-base font-semibold font-mono tabular-nums text-emerald-400 mt-1 truncate"
      : "text-sm sm:text-base font-semibold font-mono tabular-nums text-rose-400 mt-1 truncate";

  statVolatility.textContent = `${annVol.toFixed(2)}%`;
  statVolFactor.textContent = `σ × √${annFactor}`;

  // 3. Risk Cards (both Monte Carlo Tab 4 and Risk Page)
  const varValText = `${formatPrice(var95.amount, ticker, decimals, yf_ticker)} (${Number(var95.pct).toFixed(2)}%)`;
  const varSubText = `Batas Kuantil P5: ${p5Str}`;
  const cvarValText = `${formatPrice(es95.amount, ticker, decimals, yf_ticker)} (${Number(es95.pct).toFixed(2)}%)`;
  const cvarSubText = `Mean 5% terburuk: ${formatPrice(es95.tail_mean_price, ticker, decimals, yf_ticker)}`;
  const ddValText = `-${Number(maxDd.median_pct).toFixed(2)}%`;
  const ddSubText = `P95 Terburuk: -${Number(maxDd.p95_worst_pct).toFixed(2)}%`;
  const lossValText = `${probLossPct.toFixed(2)}%`;
  const ciValText = `${p5Str} – ${p95Str}`;

  [
    [tabRiskVar, varValText],
    [tabRiskVarSub, varSubText],
    [tabRiskCvar, cvarValText],
    [tabRiskCvarSub, cvarSubText],
    [tabRiskDd, ddValText],
    [tabRiskDdSub, ddSubText],
    [tabRiskLoss, lossValText],
    [tabRiskCi, ciValText],
    [aiCtxSymbol, `${ticker} • ${data.timeframe || "1D"} (${data.horizon || data.days} ${(data.timeframe_unit || "Hari").toLowerCase()})`],
    [aiCtxS0, s0Str],
    [aiCtxP50, p50Str],
    [aiCtxProb, `${Number(prob_profit_pct).toFixed(2)}%`],
    [aiCtxVar, `-${Number(var95.pct).toFixed(2)}%`],
    [riskPageVar, varValText],
    [riskPageVarSub, varSubText],
    [riskPageCvar, cvarValText],
    [riskPageCvarSub, cvarSubText],
    [riskPageDd, ddValText],
    [riskPageDdSub, ddSubText],
    [riskPageLoss, lossValText],
    [riskPageCi, ciValText],
  ].forEach(([el, val]) => {
    if (el) el.textContent = val;
  });
}

// --- Charts ---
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
    borderWidth: 2.5,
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
      animation: { duration: 250 },
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: true,
          labels: {
            color: "#cbd5e1",
            boxWidth: 12,
            font: { size: 11 },
            generateLabels: () => [
              {
                text: "Mean Path",
                fillStyle: "#38bdf8",
                strokeStyle: "#38bdf8",
                lineWidth: 2.5,
                hidden: false,
                datasetIndex: datasets.length - 1,
              },
              {
                text: `Sampel Jalur (${samplePaths.length})`,
                fillStyle: "rgba(148, 163, 184, 0.45)",
                strokeStyle: "rgba(148, 163, 184, 0.45)",
                lineWidth: 1,
                hidden: false,
                datasetIndex: 0,
              },
            ],
          },
        },
        zoom: getZoomPluginConfig(),
        tooltip: {
          backgroundColor: "#0a0f1c",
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
          grid: { color: "rgba(30, 41, 59, 0.7)" },
        },
        y: {
          ticks: {
            color: "#94a3b8",
            font: { size: 11 },
            callback: (val) => formatNumberCompact(val, isIDX, decimals),
          },
          grid: { color: "rgba(30, 41, 59, 0.7)" },
        },
      },
    },
  });
}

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
          borderColor: "rgba(129, 140, 248, 0.75)",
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
          backgroundColor: "rgba(129, 140, 248, 0.12)",
          borderWidth: 1,
          borderDash: [4, 3],
          pointRadius: 0,
          fill: "-1",
          tension: 0.2,
        },
        {
          label: "P90",
          data: pp.p90 || [],
          borderColor: "rgba(56, 189, 248, 0.8)",
          borderWidth: 1.5,
          pointRadius: 0,
          fill: false,
          tension: 0.2,
        },
        {
          label: "P10",
          data: pp.p10 || [],
          borderColor: "rgba(56, 189, 248, 0.8)",
          backgroundColor: "rgba(14, 165, 233, 0.18)",
          borderWidth: 1.5,
          pointRadius: 0,
          fill: "-1",
          tension: 0.2,
        },
        {
          label: "Median (P50)",
          data: pp.p50 || [],
          borderColor: "#34d399",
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
      animation: { duration: 250 },
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: true,
          labels: { color: "#cbd5e1", boxWidth: 12, font: { size: 11 } },
        },
        zoom: getZoomPluginConfig(),
        tooltip: {
          backgroundColor: "#0a0f1c",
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
          grid: { color: "rgba(30, 41, 59, 0.7)" },
        },
        y: {
          ticks: {
            color: "#94a3b8",
            font: { size: 11 },
            callback: (val) => formatNumberCompact(val, isIDX, decimals),
          },
          grid: { color: "rgba(30, 41, 59, 0.7)" },
        },
      },
    },
  });
}

function renderHistoricalVsSimulatedChart(data) {
  const canvas = document.getElementById("hist-vs-sim-chart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const decimals = resolveDecimals(data);
  const isIDX = (data.yf_ticker || data.ticker || "").toUpperCase().endsWith(".JK");

  if (histVsSimChartInstance) histVsSimChartInstance.destroy();

  const histTail = Array.isArray(data.historical_tail) && data.historical_tail.length
    ? data.historical_tail
    : [data.last_price];
  const simLabels = (data.labels || []).slice(1);
  const histLabels = histTail.map((_, idx) => {
    const offset = histTail.length - 1 - idx;
    return offset === 0 ? "T0 (S₀)" : `T-${offset}`;
  });
  const combinedLabels = [...histLabels, ...simLabels];

  const histSeries = [...histTail, ...Array(simLabels.length).fill(null)];
  const padNulls = Array(Math.max(0, histTail.length - 1)).fill(null);
  const meanSeries = [...padNulls, ...(data.mean_path || [])];
  const p90Series = [...padNulls, ...((data.percentile_paths && data.percentile_paths.p90) || [])];
  const p10Series = [...padNulls, ...((data.percentile_paths && data.percentile_paths.p10) || [])];

  histVsSimChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: combinedLabels,
      datasets: [
        {
          label: "Harga Historis Aktual",
          data: histSeries,
          borderColor: "#f8fafc",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.15,
        },
        {
          label: "Proyeksi P90",
          data: p90Series,
          borderColor: "rgba(56, 189, 248, 0.55)",
          borderWidth: 1,
          borderDash: [4, 3],
          pointRadius: 0,
          fill: false,
          tension: 0.2,
        },
        {
          label: "Proyeksi P10",
          data: p10Series,
          borderColor: "rgba(56, 189, 248, 0.55)",
          backgroundColor: "rgba(14, 165, 233, 0.14)",
          borderWidth: 1,
          borderDash: [4, 3],
          pointRadius: 0,
          fill: "-1",
          tension: 0.2,
        },
        {
          label: "Simulasi Mean Path",
          data: meanSeries,
          borderColor: "#38bdf8",
          borderWidth: 2.5,
          pointRadius: 0,
          tension: 0.2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 250 },
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: true,
          labels: { color: "#cbd5e1", boxWidth: 12, font: { size: 11 } },
        },
        zoom: getZoomPluginConfig(),
        tooltip: {
          backgroundColor: "#0a0f1c",
          borderColor: "#334155",
          borderWidth: 1,
          titleColor: "#f8fafc",
          bodyColor: "#e2e8f0",
          callbacks: {
            label: (ctxItem) =>
              ctxItem.parsed.y !== null
                ? `${ctxItem.dataset.label}: ${formatPrice(ctxItem.parsed.y, data.ticker, decimals, data.yf_ticker)}`
                : "",
          },
        },
      },
      scales: {
        x: {
          ticks: { color: "#94a3b8", maxTicksLimit: 12, font: { size: 10 } },
          grid: { color: "rgba(30, 41, 59, 0.6)" },
        },
        y: {
          ticks: {
            color: "#94a3b8",
            font: { size: 11 },
            callback: (val) => formatNumberCompact(val, isIDX, decimals),
          },
          grid: { color: "rgba(30, 41, 59, 0.6)" },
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
      ? "rgba(56, 189, 248, 0.7)"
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
          borderRadius: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 250 },
      plugins: {
        legend: { display: false },
        zoom: getZoomPluginConfig(),
        tooltip: {
          backgroundColor: "#0a0f1c",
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
          grid: { color: "rgba(30, 41, 59, 0.7)" },
        },
      },
    },
  });
}

function renderPercentileBarChart(data) {
  const canvas = document.getElementById("percentile-bar-chart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const decimals = resolveDecimals(data);
  const isIDX = (data.yf_ticker || data.ticker || "").toUpperCase().endsWith(".JK");
  const p = data.percentiles || {};

  if (percentileBarChartInstance) percentileBarChartInstance.destroy();

  const labels = ["P5 (Ekstrem Bawah)", "P10 (Pesimis)", "Harga Awal (S₀)", "P50 (Median)", "P90 (Optimis)", "P95 (Ekstrem Atas)"];
  const values = [p.p5, p.p10, data.last_price, p.p50, p.p90, p.p95];
  const colors = [
    "rgba(244, 63, 94, 0.75)",
    "rgba(251, 113, 133, 0.75)",
    "rgba(148, 163, 184, 0.75)",
    "rgba(52, 211, 153, 0.8)",
    "rgba(56, 189, 248, 0.8)",
    "rgba(129, 140, 248, 0.8)",
  ];

  percentileBarChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Harga Proyeksi",
          data: values,
          backgroundColor: colors,
          borderRadius: 6,
          barThickness: 26,
        },
      ],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 250 },
      plugins: {
        legend: { display: false },
        zoom: getZoomPluginConfig(),
        tooltip: {
          backgroundColor: "#0a0f1c",
          borderColor: "#334155",
          borderWidth: 1,
          callbacks: {
            label: (item) => {
              const val = item.parsed.x;
              const diff = data.last_price > 0 ? ((val - data.last_price) / data.last_price) * 100 : 0;
              return `${formatPrice(val, data.ticker, decimals, data.yf_ticker)} (${diff >= 0 ? "+" : ""}${diff.toFixed(2)}%)`;
            },
          },
        },
      },
      scales: {
        x: {
          ticks: {
            color: "#94a3b8",
            font: { size: 11 },
            callback: (val) => formatNumberCompact(val, isIDX, decimals),
          },
          grid: { color: "rgba(30, 41, 59, 0.7)" },
        },
        y: {
          ticks: { color: "#cbd5e1", font: { size: 11 } },
          grid: { display: false },
        },
      },
    },
  });
}

function renderDrawdownChart(data) {
  const canvas = document.getElementById("drawdown-chart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const dd = data.max_drawdown || {};

  if (drawdownChartInstance) drawdownChartInstance.destroy();

  drawdownChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: data.labels || [],
      datasets: [
        {
          label: "Median Drawdown (%)",
          data: dd.median_path_pct || [],
          borderColor: "#38bdf8",
          backgroundColor: "rgba(56, 189, 248, 0.12)",
          borderWidth: 2,
          pointRadius: 0,
          fill: true,
          tension: 0.2,
        },
        {
          label: "P95 Worst-Case Drawdown (%)",
          data: dd.p95_path_pct || [],
          borderColor: "#f43f5e",
          backgroundColor: "rgba(244, 63, 94, 0.14)",
          borderWidth: 2,
          borderDash: [4, 3],
          pointRadius: 0,
          fill: true,
          tension: 0.2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 250 },
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: true,
          labels: { color: "#cbd5e1", boxWidth: 12, font: { size: 11 } },
        },
        zoom: getZoomPluginConfig(),
        tooltip: {
          backgroundColor: "#0a0f1c",
          borderColor: "#334155",
          borderWidth: 1,
          callbacks: {
            label: (item) => `${item.dataset.label}: ${Number(item.parsed.y).toFixed(2)}%`,
          },
        },
      },
      scales: {
        x: {
          ticks: { color: "#94a3b8", maxTicksLimit: 10, font: { size: 11 } },
          grid: { color: "rgba(30, 41, 59, 0.7)" },
        },
        y: {
          max: 0,
          ticks: {
            color: "#94a3b8",
            font: { size: 11 },
            callback: (val) => `${val}%`,
          },
          grid: { color: "rgba(30, 41, 59, 0.7)" },
        },
      },
    },
  });
}

// --- Target Calculator & Math Parameters ---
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
  const p5RetPct = var95.p5_return_pct !== undefined
    ? `${var95.p5_return_pct >= 0 ? "+" : ""}${Number(var95.p5_return_pct).toFixed(2)}%`
    : `-${Number(var95.pct).toFixed(2)}%`;
  paramVar95.textContent = `${varAmtStr} (${Number(var95.pct).toFixed(2)}%)`;
  paramVar95P5.textContent = `Return kuantil P5: ${p5RetPct} (P5: ${p5Str})`;

  const esAmtStr = formatPrice(es95.amount, data.ticker, decimals, data.yf_ticker);
  const esMeanStr = formatPrice(es95.tail_mean_price, data.ticker, decimals, data.yf_ticker);
  const esRetPct = es95.tail_mean_return_pct !== undefined
    ? `${es95.tail_mean_return_pct >= 0 ? "+" : ""}${Number(es95.tail_mean_return_pct).toFixed(2)}%`
    : `-${Number(es95.pct).toFixed(2)}%`;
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
  const volNum = Number(data.annual_volatility_pct);
  const volLevel = volNum < 15 ? "rendah" : volNum < 30 ? "sedang" : "tinggi";

  const isBull = data.prob_profit_pct >= 55;
  const isBear = data.prob_profit_pct <= 45;
  const biasBadge = isBull
    ? '<span class="px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">Cenderung Naik (Bullish)</span>'
    : isBear
    ? '<span class="px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-rose-500/15 text-rose-400 border border-rose-500/30">Cenderung Tertekan (Bearish)</span>'
    : '<span class="px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-slate-700/40 text-slate-200 border border-slate-600/50">Relatif Netral</span>';

  const probColor = data.prob_profit_pct >= 50 ? "text-emerald-400" : "text-rose-400";

  autoSummaryText.innerHTML = `
    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#1e293b]">
        <p class="text-sm text-slate-200">
          Simulasi <strong class="text-white">${escapeHtml(data.ticker)}</strong>
          (${escapeHtml(data.timeframe || "1D")}, histori ${escapeHtml(periodLabel)}) selama
          <strong class="text-white">${horizon} ${escapeHtml(tfUnit)}</strong> ke depan
          dari harga <strong class="font-mono text-white">${s0}</strong>
          (${totalSims.toLocaleString("id-ID")} skenario):
        </p>
        ${biasBadge}
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div class="sub-card rounded-lg p-3 space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">1. Peluang &amp; Volatilitas</div>
          <p class="text-slate-300 leading-relaxed">
            Peluang harga naik di atas ${s0}: <strong class="font-mono ${probColor}">${Number(data.prob_profit_pct).toFixed(2)}%</strong>.
          </p>
          <p class="text-slate-400 leading-relaxed">
            Volatilitas tahunan <strong class="font-mono text-slate-200">${volNum.toFixed(2)}%</strong> (tergolong <strong class="text-slate-200">${volLevel}</strong>).
          </p>
        </div>

        <div class="sub-card rounded-lg p-3 space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">2. Perkiraan Rentang Harga</div>
          <p class="text-slate-300 leading-relaxed">
            Nilai tengah (Median P50): <strong class="font-mono text-emerald-400">${p50}</strong>.
          </p>
          <p class="text-slate-400 leading-relaxed">
            Rentang wajar (P10–P90): <strong class="font-mono text-slate-200">${p10}</strong> – <strong class="font-mono text-slate-200">${p90}</strong><br />
            Rentang lebar (P5–P95): <strong class="font-mono text-slate-300">${p5}</strong> – <strong class="font-mono text-slate-300">${p95}</strong>
          </p>
        </div>

        <div class="sub-card rounded-lg p-3 space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">3. Batas Risiko (95%)</div>
          <p class="text-slate-300 leading-relaxed">
            VaR 95%: potensi turun maks. <strong class="font-mono text-rose-400">${varAmt} (${varPct}%)</strong>.
          </p>
          <p class="text-slate-400 leading-relaxed">
            Jika 5% kondisi terburuk terjadi (CVaR 95%), rata-rata kerugian mencapai <strong class="font-mono text-rose-400">${esAmt} (${esPct}%)</strong>.
          </p>
        </div>
      </div>

      <p class="text-[11px] text-slate-500">
        Catatan: Rentang P5–P95 adalah kuantil hasil simulasi statistik (bukan jaminan harga pasar aktual) dan bukan saran investasi.
      </p>
    </div>
  `;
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
    const pctColor = isProfit ? "text-emerald-400" : "text-rose-400";
    const badgeClass = isProfit
      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/35"
      : "bg-rose-500/15 text-rose-400 border border-rose-500/35";

    rowsHtml.push(`
      <tr class="hover:bg-slate-800/40 transition">
        <td class="px-3 py-2 text-slate-400">#${i + 1}</td>
        <td class="px-3 py-2 text-slate-300">${s0Str}</td>
        <td class="px-3 py-2 text-white font-semibold">${endStr}</td>
        <td class="px-3 py-2 ${pctColor} font-semibold">${changePct >= 0 ? "+" : ""}${changePct.toFixed(2)}%</td>
        <td class="px-3 py-2">
          <span class="inline-block px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold ${badgeClass}">
            ${isProfit ? "Profit" : "Loss"}
          </span>
        </td>
      </tr>
    `);
  }
  sampleIterationsBody.innerHTML = rowsHtml.join("");
}

// --- Simulation History (localStorage) ---
function loadSimulationHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function saveSimulationHistoryEntry(data, periodCode, periodLabel) {
  try {
    const list = loadSimulationHistory();
    const decimals = resolveDecimals(data);
    const entry = {
      id: Date.now(),
      timestamp: new Date().toLocaleString("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
      ticker: data.ticker,
      yf_ticker: data.yf_ticker || data.ticker,
      timeframe: data.timeframe || "1D",
      periodCode: periodCode || "1y",
      periodLabel: periodLabel || "1 Tahun",
      days: data.horizon || data.days || 30,
      simulations: data.simulations || 1000,
      seed: data.seed ?? "",
      s0Str: formatPrice(data.last_price, data.ticker, decimals, data.yf_ticker),
      p50Str: formatPrice(data.percentiles.p50, data.ticker, decimals, data.yf_ticker),
      probProfitPct: Number(data.prob_profit_pct).toFixed(2),
      var95Pct: Number(data.var_95?.pct ?? 0).toFixed(2),
      isCsv: String(periodLabel || "").startsWith("CSV"),
    };
    list.unshift(entry);
    const trimmed = list.slice(0, 30);
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
    renderSimulationHistory();
  } catch (_) {}
}

function renderSimulationHistory() {
  const list = loadSimulationHistory();
  if (sidebarHistoryBadge) sidebarHistoryBadge.textContent = String(list.length);
  if (!historyTableBody) return;

  if (list.length === 0) {
    historyTableBody.innerHTML =
      '<tr><td colspan="9" class="px-4 py-6 text-center text-slate-500 font-sans">Belum ada riwayat simulasi tersimpan.</td></tr>';
    return;
  }

  historyTableBody.innerHTML = list
    .map((item) => {
      const probColor = Number(item.probProfitPct) >= 50 ? "text-emerald-400" : "text-rose-400";
      const reloadBtn = item.isCsv
        ? '<span class="text-[11px] text-slate-500 font-sans">CSV Lokal</span>'
        : `<button type="button" data-history-id="${item.id}" class="history-reload-btn rounded-md bg-[#0ea5e9]/15 hover:bg-[#0ea5e9]/25 border border-[#38bdf8]/40 text-[#38bdf8] px-2.5 py-1 text-[11px] font-sans font-medium cursor-pointer transition">Muat &amp; Jalankan</button>`;
      return `
        <tr class="hover:bg-slate-800/40 transition">
          <td class="px-3.5 py-2.5 text-slate-400">${escapeHtml(item.timestamp)}</td>
          <td class="px-3.5 py-2.5 font-semibold text-white">${escapeHtml(item.ticker)}</td>
          <td class="px-3.5 py-2.5 text-slate-300">${escapeHtml(item.timeframe)} / ${escapeHtml(item.periodLabel)}</td>
          <td class="px-3.5 py-2.5 text-slate-300">${item.days} / ${Number(item.simulations).toLocaleString("id-ID")}</td>
          <td class="px-3.5 py-2.5 text-slate-200">${escapeHtml(item.s0Str)}</td>
          <td class="px-3.5 py-2.5 text-emerald-400 font-semibold">${escapeHtml(item.p50Str)}</td>
          <td class="px-3.5 py-2.5 ${probColor} font-semibold">${escapeHtml(item.probProfitPct)}%</td>
          <td class="px-3.5 py-2.5 text-rose-400">-${escapeHtml(item.var95Pct)}%</td>
          <td class="px-3.5 py-2.5 text-right">${reloadBtn}</td>
        </tr>
      `;
    })
    .join("");

  document.querySelectorAll(".history-reload-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.historyId);
      const found = loadSimulationHistory().find((x) => x.id === id);
      if (!found) return;
      tickerInput.value = found.ticker;
      timeframeSelect.value = found.timeframe;
      if (PERIOD_LABELS[found.periodCode]) periodSelect.value = found.periodCode;
      daysInput.value = found.days;
      simulationsInput.value = found.simulations;
      seedInput.value = found.seed !== "" && found.seed !== null ? found.seed : "";
      updateHorizonLabel();
      switchPage("results");
      runTickerSimulation();
    });
  });
}

// --- Export CSV ---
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
    `Max_Drawdown_Median_Pct,${d.max_drawdown?.median_pct ?? 0}`,
    `Max_Drawdown_P95_Pct,${d.max_drawdown?.p95_worst_pct ?? 0}`,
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

// --- Rolling-Window Out-of-Sample Backtesting ---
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
      btStatusMsg.className = "text-xs text-rose-400";
      btStatusMsg.textContent = data.detail || `Backtest gagal (HTTP ${res.status}).`;
      return;
    }

    renderBacktestResults(data);
    btStatusMsg.className = "text-xs text-emerald-400";
    btStatusMsg.textContent = `Backtest ${data.ticker} (${data.timeframe}, horizon ${data.horizon} ${data.timeframe_unit.toLowerCase()}) selesai. ${data.methodology}`;
  } catch (err) {
    btStatusMsg.className = "text-xs text-rose-400";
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
        ? "text-emerald-400"
        : "text-amber-300";
    const varColor =
      item.var_95_breach_rate_pct <= 8 ? "text-emerald-400" : "text-rose-400";

    rows.push(`
      <tr class="hover:bg-slate-800/40">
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
          borderColor: "rgba(129, 140, 248, 0.55)",
          borderWidth: 1,
          borderDash: [3, 3],
          pointRadius: 0,
          fill: false,
        },
        {
          label: "P5",
          data: samples.map((s) => s.p5),
          borderColor: "rgba(244, 63, 94, 0.55)",
          backgroundColor: "rgba(14, 165, 233, 0.12)",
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
          borderColor: "#34d399",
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
        legend: { labels: { color: "#cbd5e1", font: { size: 11 } } },
      },
      scales: {
        x: {
          ticks: { color: "#94a3b8", maxTicksLimit: 10, font: { size: 10 } },
          grid: { color: "rgba(30, 41, 59, 0.6)" },
        },
        y: {
          ticks: { color: "#94a3b8", font: { size: 11 } },
          grid: { color: "rgba(30, 41, 59, 0.6)" },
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
    aiModeBadge.textContent = "Gemini Live";
    aiModeBadge.className =
      "px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 border border-emerald-500/30 text-emerald-400";
    return;
  }
  if (mode === "offline_fallback") {
    aiModeBadge.textContent = "Offline Mode";
    aiModeBadge.className =
      "px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/10 border border-amber-500/30 text-amber-300";
    return;
  }
  if (serverHasGeminiKey) {
    aiModeBadge.textContent = "Gemini Ready";
    aiModeBadge.className =
      "px-2 py-0.5 rounded text-[10px] font-mono bg-[#0ea5e9]/15 border border-[#38bdf8]/40 text-[#38bdf8]";
  } else {
    aiModeBadge.textContent = "Offline Mode";
    aiModeBadge.className =
      "px-2 py-0.5 rounded text-[10px] font-mono bg-[#0a0f1c] border border-[#1e293b] text-slate-400";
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
      '<p class="text-xs text-rose-400">Jalankan simulasi terlebih dahulu sebelum meminta analisis AI.</p>';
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
      aiOutput.innerHTML = `<p class="text-xs text-rose-400">${escapeHtml(
        data.detail || `Gagal menjalankan AI Quant Analyst (HTTP ${response.status}).`
      )}</p>`;
      return;
    }
    updateAiModeBadge(data.mode);
    aiOutput.innerHTML = renderAiMarkdown(data.analysis || "Tidak ada respons analisis.");
  } catch (err) {
    updateAiModeBadge("offline_fallback");
    aiOutput.innerHTML =
      '<p class="text-xs text-rose-400">Gagal terhubung ke server backend. Pastikan FastAPI sudah berjalan.</p>';
  } finally {
    aiLoading.classList.add("hidden");
    setAiControlsEnabled(Boolean(currentSimulationData));
  }
}

// --- Apply Simulation Results Across All Pages & Tabs ---
function applySimulationResults(data, totalSimulations, periodLabel, periodCode = "1y") {
  currentSimulationData = data;
  currentPeriodLabel = periodLabel;
  currentPeriodCode = periodCode;
  exportCsvBtn.disabled = false;
  setAiControlsEnabled(true);

  updateDataProvenance(data);
  updateStatCards(data);
  renderMonteCarloChart(data, totalSimulations);
  renderFanChart(data);
  renderHistoricalVsSimulatedChart(data);
  renderHistogramChart(data);
  renderPercentileBarChart(data);
  renderDrawdownChart(data);
  initializeTargetCalculator(data);
  updateMathParametersPanel(data);
  updateAutoSummary(data, periodLabel);
  renderSampleIterationsTable(data);
  saveSimulationHistoryEntry(data, periodCode, periodLabel);
  resizeVisibleCharts();
}

async function runTickerSimulation() {
  const ticker = tickerInput.value.trim().toUpperCase() || "BBCA.JK";
  const timeframe = timeframeSelect.value || "1D";
  const period = periodSelect.value || "1y";
  const days = Number(daysInput.value) || 30;
  const simulations = Number(simulationsInput.value) || 1000;
  const seedRaw = seedInput.value.trim();
  const seed = seedRaw !== "" ? Number(seedRaw) : null;
  const startDate = period === "custom" && startDateInput ? startDateInput.value : null;
  const endDate = period === "custom" && endDateInput ? endDateInput.value : null;
  const periodLabel =
    period === "custom" && startDate && endDate
      ? `Custom (${startDate} s/d ${endDate})`
      : PERIOD_LABELS[period] || period;

  tickerInput.value = ticker;
  updateActiveChip(ticker);
  syncPeriodAndTfControls("main");
  renderTradingViewWidget(ticker, timeframe);
  setStatus("loading", `Menjalankan ${simulations.toLocaleString("id-ID")} simulasi ${ticker} (${timeframe}, ${periodLabel})...`);

  const startTime = performance.now();

  try {
    const reqBody = { ticker, period, timeframe, days, simulations, seed };
    if (period === "custom") {
      reqBody.start_date = startDate;
      reqBody.end_date = endDate;
    }
    const response = await fetch(`${API_BASE_URL}/api/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reqBody),
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      setStatus("error", data.detail || `Simulasi gagal (HTTP ${response.status}).`);
      return;
    }

    const elapsedMs = Math.round(performance.now() - startTime);
    applySimulationResults(data, simulations, periodLabel, period);
    setStatus(
      "success",
      `Selesai: ${data.ticker} (${data.timeframe}) • ${simulations.toLocaleString("id-ID")} iterasi (${elapsedMs} ms)`
    );
  } catch (err) {
    setStatus("error", "Gagal terhubung ke server backend. Pastikan FastAPI sudah berjalan.");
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
    applySimulationResults(data, simulations, `CSV (${file.name})`, "csv");
    setStatus(
      "success",
      `CSV "${file.name}" selesai (${simulations.toLocaleString("id-ID")} iterasi, ${elapsedMs} ms)`
    );
    switchPage("results");
  } catch (err) {
    setStatus("error", "Gagal terhubung ke server backend. Pastikan FastAPI sudah berjalan.");
  } finally {
    csvFileInput.value = "";
  }
}

// --- Event Listeners ---
navItems.forEach((btn) => {
  btn.addEventListener("click", () => switchPage(btn.dataset.page));
});

gotoPageBtns.forEach((btn) => {
  btn.addEventListener("click", () => switchPage(btn.dataset.gotoPage));
});

mcTabBtns.forEach((btn) => {
  btn.addEventListener("click", () => switchMcTab(btn.dataset.mcTab));
});

if (mobileMenuBtn) mobileMenuBtn.addEventListener("click", openMobileSidebar);
if (closeSidebarBtn) closeSidebarBtn.addEventListener("click", closeMobileSidebar);
if (mobileSidebarBackdrop) mobileSidebarBackdrop.addEventListener("click", closeMobileSidebar);

if (sidebarQuickRunBtn) {
  sidebarQuickRunBtn.addEventListener("click", () => {
    closeMobileSidebar();
    runTickerSimulation();
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  runTickerSimulation().then(() => {
    if (activePage === "settings" && currentSimulationData) {
      switchPage("results");
    }
  });
});

timeframeSelect.addEventListener("change", () => syncPeriodAndTfControls("main"));
periodSelect.addEventListener("change", () => syncPeriodAndTfControls("main"));
if (startDateInput) startDateInput.addEventListener("change", () => syncPeriodAndTfControls("main"));
if (endDateInput) endDateInput.addEventListener("change", () => syncPeriodAndTfControls("main"));

if (dashTfSelect) dashTfSelect.addEventListener("change", () => syncPeriodAndTfControls("dash"));
if (dashPeriodSelect) dashPeriodSelect.addEventListener("change", () => syncPeriodAndTfControls("dash"));
if (dashStartDate) dashStartDate.addEventListener("change", () => syncPeriodAndTfControls("dash"));
if (dashEndDate) dashEndDate.addEventListener("change", () => syncPeriodAndTfControls("dash"));
if (dashApplyBtn) {
  dashApplyBtn.addEventListener("click", () => {
    syncPeriodAndTfControls("dash");
    runTickerSimulation();
  });
}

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

if (clearHistoryBtn) {
  clearHistoryBtn.addEventListener("click", () => {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
    renderSimulationHistory();
  });
}

const provenanceToggleBtn = document.getElementById("provenance-toggle-btn");
const dataProvenanceBar = document.getElementById("data-provenance-bar");
if (provenanceToggleBtn && dataProvenanceBar) {
  provenanceToggleBtn.addEventListener("click", () => {
    const isHidden = dataProvenanceBar.classList.toggle("hidden");
    provenanceToggleBtn.innerHTML = isHidden ? "Sumber Data &#9662;" : "Sumber Data &#9652;";
  });
}

// Per-Chart Reset Zoom
document.querySelectorAll(".chart-reset-zoom-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.resetZoom;
    const chartMap = {
      mc: mcChartInstance,
      fan: fanChartInstance,
      histVsSim: histVsSimChartInstance,
      hist: histChartInstance,
      percentile: percentileBarChartInstance,
      drawdown: drawdownChartInstance,
    };
    const inst = chartMap[key];
    if (inst && typeof inst.resetZoom === "function") {
      inst.resetZoom();
    }
  });
});

// Per-Chart Fullscreen Toggle
document.querySelectorAll(".chart-fullscreen-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const card = btn.closest(".chart-card");
    if (!card) return;
    if (document.fullscreenElement === card) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      card.requestFullscreen?.().catch(() => {});
    }
  });
});

document.addEventListener("fullscreenchange", () => resizeVisibleCharts());

// PWA Install, App Fullscreen, Offline Banner & Service Worker
let deferredInstallPrompt = null;
const pwaInstallBtn = document.getElementById("pwa-install-btn");
const fullscreenBtn = document.getElementById("fullscreen-btn");
const offlineBanner = document.getElementById("offline-banner");

function syncOfflineBanner() {
  if (!offlineBanner) return;
  offlineBanner.classList.toggle("hidden", navigator.onLine);
}

window.addEventListener("online", syncOfflineBanner);
window.addEventListener("offline", syncOfflineBanner);

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  if (pwaInstallBtn) {
    pwaInstallBtn.classList.remove("hidden");
    pwaInstallBtn.classList.add("inline-flex");
  }
});

if (pwaInstallBtn) {
  pwaInstallBtn.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    pwaInstallBtn.classList.add("hidden");
    pwaInstallBtn.classList.remove("inline-flex");
  });
}

if (fullscreenBtn) {
  fullscreenBtn.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });
}

window.addEventListener("DOMContentLoaded", () => {
  syncOfflineBanner();
  if (
    "serviceWorker" in navigator &&
    (window.location.protocol === "https:" || window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost")
  ) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  initDefaultCustomDates();
  syncPeriodAndTfControls("main");
  updateAiModeBadge();
  renderSimulationHistory();
  checkServerAiStatus();
  runTickerSimulation();
});
