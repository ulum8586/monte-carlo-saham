from __future__ import annotations

import time
import unittest

import numpy as np

from simulator import (
    DataAvailabilityError,
    InsufficientDataError,
    MissingCloseColumnError,
    evaluate_rolling_backtest,
    normalize_yfinance_ticker,
    parse_csv_ohlcv,
    run_monte_carlo_gbm,
    validate_timeframe_and_period,
)


class TestGBMSimulatorMath(unittest.TestCase):
    def setUp(self) -> None:
        # Synthetic deterministic series ONLY for mathematical unit tests
        rng = np.random.default_rng(12345)
        log_ret = 0.0005 + 0.02 * rng.standard_normal(250)
        self.prices = 1000.0 * np.exp(np.concatenate([[0.0], np.cumsum(log_ret)]))

    def test_gbm_no_double_volatility_drag(self) -> None:
        """Mean of ln(S_T / S_0) must converge to m * T (not (m - 0.5*sigma^2) * T)."""
        log_returns = np.log(self.prices[1:] / self.prices[:-1])
        expected_m = float(np.mean(log_returns))
        expected_sigma = float(np.std(log_returns, ddof=1))

        horizon = 30
        res = run_monte_carlo_gbm(
            self.prices,
            ticker="TEST",
            days=horizon,
            simulations=10000,
            seed=99,
        )
        self.assertAlmostEqual(res["mean_log_return"], expected_m, places=6)
        self.assertAlmostEqual(res["volatility_per_candle"], expected_sigma, places=6)
        self.assertAlmostEqual(
            res["implied_arithmetic_drift"],
            expected_m + 0.5 * (expected_sigma ** 2),
            places=6,
        )

        # Empirical mean of terminal log-return ln(S_T / S_0)
        terminal = np.array(res["final_prices"], dtype=np.float64)
        emp_mean_log_ret = float(np.mean(np.log(terminal / res["last_price"])))
        target = expected_m * horizon
        wrong_double_drag = (expected_m - 0.5 * expected_sigma ** 2) * horizon
        # Standard error of emp_mean_log_ret is sigma * sqrt(horizon / N)
        se = expected_sigma * np.sqrt(horizon / 10000.0)
        self.assertLess(abs(emp_mean_log_ret - target), 3.5 * se)
        self.assertLess(abs(emp_mean_log_ret - target), abs(emp_mean_log_ret - wrong_double_drag))

    def test_random_seed_reproducibility(self) -> None:
        r1 = run_monte_carlo_gbm(self.prices, ticker="TEST", days=20, simulations=500, seed=42)
        r2 = run_monte_carlo_gbm(self.prices, ticker="TEST", days=20, simulations=500, seed=42)
        r3 = run_monte_carlo_gbm(self.prices, ticker="TEST", days=20, simulations=500, seed=7)
        self.assertEqual(r1["final_prices"], r2["final_prices"])
        self.assertEqual(r1["mean_path"], r2["mean_path"])
        self.assertNotEqual(r1["final_prices"], r3["final_prices"])

    def test_initial_price_positive_and_dimensions(self) -> None:
        horizon = 25
        sims = 1000
        res = run_monte_carlo_gbm(self.prices, ticker="BBCA.JK", days=horizon, simulations=sims, seed=10)
        s0 = res["last_price"]
        self.assertAlmostEqual(s0, round(float(self.prices[-1]), 2), places=2)
        self.assertEqual(len(res["final_prices"]), sims)
        self.assertEqual(len(res["mean_path"]), horizon + 1)
        self.assertEqual(len(res["labels"]), horizon + 1)
        self.assertEqual(len(res["sample_paths"]), 100)
        self.assertEqual(res["mean_path"][0], s0)
        for path in res["sample_paths"]:
            self.assertEqual(len(path), horizon + 1)
            self.assertEqual(path[0], s0)
            self.assertTrue(all(p > 0 for p in path))
        self.assertTrue(all(p > 0 for p in res["final_prices"]))
        for k in ("p5", "p10", "p50", "p90", "p95"):
            self.assertEqual(len(res["percentile_paths"][k]), horizon + 1)

    def test_percentiles_var_and_expected_shortfall(self) -> None:
        res = run_monte_carlo_gbm(self.prices, ticker="AAPL", days=30, simulations=2000, seed=21)
        p = res["percentiles"]
        self.assertLessEqual(p["p5"], p["p10"])
        self.assertLessEqual(p["p10"], p["p50"])
        self.assertLessEqual(p["p50"], p["p90"])
        self.assertLessEqual(p["p90"], p["p95"])

        var95 = res["var_95"]
        es95 = res["expected_shortfall_95"]
        self.assertAlmostEqual(var95["p5"], p["p5"], places=2)
        self.assertGreaterEqual(var95["amount"], 0.0)
        # Expected Shortfall (tail average <= P5) must be >= VaR 95%
        self.assertGreaterEqual(es95["amount"], var95["amount"] - 1e-6)
        self.assertLessEqual(es95["tail_mean_price"], var95["p5"] + 1e-6)

    def test_performance_10000_simulations(self) -> None:
        t0 = time.perf_counter()
        res = run_monte_carlo_gbm(self.prices, ticker="BBCA.JK", days=30, simulations=10000, seed=1)
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        self.assertEqual(len(res["final_prices"]), 10000)
        self.assertLess(elapsed_ms, 500.0, f"10,000 sims too slow: {elapsed_ms:.1f} ms")


class TestValidationAndCSV(unittest.TestCase):
    def test_timeframe_period_validation(self) -> None:
        self.assertEqual(validate_timeframe_and_period("1D", "5y")[0], "1D")
        self.assertEqual(validate_timeframe_and_period("1H", "1y")[0], "1H")
        with self.assertRaises(DataAvailabilityError):
            validate_timeframe_and_period("1H", "3y")
        with self.assertRaises(DataAvailabilityError):
            validate_timeframe_and_period("1H", "5y")
        with self.assertRaises(DataAvailabilityError):
            validate_timeframe_and_period("4H", "1y")

    def test_empty_or_invalid_prices_rejected(self) -> None:
        with self.assertRaises(InsufficientDataError):
            run_monte_carlo_gbm(np.array([100.0, 101.0]), ticker="TEST")
        with self.assertRaises(InsufficientDataError):
            run_monte_carlo_gbm(np.array([100.0] * 10 + [-5.0]), ticker="TEST")

    def test_csv_ohlcv_validation_sorting_dedup(self) -> None:
        # Unsorted + duplicate + NaN + negative price
        rows = [
            "time,open,high,low,close,volume",
            "2025-01-12,110,115,108,112,1000",
            "2025-01-01,100,105,98,101,900",
            "2025-01-01,100,105,98,102,950",  # duplicate timestamp
            "2025-01-02,102,106,100,103,800",
            "2025-01-03,103,107,101,104,800",
            "2025-01-04,104,108,102,105,800",
            "2025-01-05,105,109,103,106,800",
            "2025-01-06,106,110,104,107,800",
            "2025-01-07,107,111,105,108,800",
            "2025-01-08,108,112,106,109,800",
            "2025-01-09,109,113,107,110,800",
            "2025-01-10,110,114,108,111,800",
            "2025-01-11,111,115,109,-50,800",  # invalid negative
        ]
        closes, timestamps, meta = parse_csv_ohlcv("\n".join(rows).encode(), expected_timeframe="1D")
        self.assertEqual(len(closes), 11)
        self.assertTrue(meta["was_unsorted"])
        self.assertEqual(meta["duplicates_removed"], 1)
        self.assertEqual(meta["dropped_invalid_prices"], 1)
        self.assertTrue(meta["has_timestamp"])
        self.assertEqual(meta["inferred_timeframe"], "1D")
        self.assertEqual(closes[0], 102.0)  # kept last duplicate for 2025-01-01
        self.assertEqual(closes[-1], 112.0)

    def test_csv_without_timestamp_warns(self) -> None:
        csv_bytes = b"close\n" + b"\n".join(f"{100 + i}".encode() for i in range(15))
        closes, timestamps, meta = parse_csv_ohlcv(csv_bytes)
        self.assertEqual(len(closes), 15)
        self.assertEqual(timestamps, [])
        self.assertFalse(meta["has_timestamp"])
        self.assertFalse(meta["timeframe_verified"])
        self.assertTrue(any("tidak memiliki kolom waktu" in w.lower() for w in meta["warnings"]))

    def test_csv_missing_close_raises(self) -> None:
        with self.assertRaises(MissingCloseColumnError):
            parse_csv_ohlcv(b"date,open,high,low\n2025-01-01,100,105,95\n")

    def test_rolling_backtest_out_of_sample_no_lookahead(self) -> None:
        rng = np.random.default_rng(7)
        prices = 5000.0 * np.exp(np.cumsum(0.0002 + 0.015 * rng.standard_normal(120)))
        dates = [f"2025-01-{i+1:03d}" for i in range(120)]
        bt1 = evaluate_rolling_backtest(prices, dates, horizon=10, simulations=500, seed=42, yf_ticker="BBCA.JK")
        self.assertTrue(bt1["available"])
        self.assertGreater(bt1["windows_tested"], 10)
        self.assertGreaterEqual(bt1["coverage_p5_p95_pct"], 0.0)
        self.assertLessEqual(bt1["coverage_p5_p95_pct"], 100.0)
        self.assertGreaterEqual(bt1["mape_pct"], 0.0)

        # Mutate prices strictly in the future (after first evaluation window cutoff)
        # First window cutoff is min_est = max(20, int(120 * 0.45)) = 54
        mutated = prices.copy()
        mutated[55:] = mutated[55:] * 3.0
        bt2 = evaluate_rolling_backtest(mutated, dates, horizon=10, simulations=500, seed=42, yf_ticker="BBCA.JK")
        # Both should be available, and the earliest window predictions (if included) or a short slice must not leak
        bt_short_1 = evaluate_rolling_backtest(prices[:70], dates[:70], horizon=10, simulations=500, seed=42, yf_ticker="BBCA.JK")
        mut_short = prices[:70].copy()
        mut_short[32:] = mut_short[32:] * 3.0  # cutoff for n=70 is int(70*0.45)=31
        bt_short_2 = evaluate_rolling_backtest(mut_short, dates[:70], horizon=10, simulations=500, seed=42, yf_ticker="BBCA.JK")
        self.assertEqual(bt_short_1["window_samples"][0]["p5"], bt_short_2["window_samples"][0]["p5"])
        self.assertEqual(bt_short_1["window_samples"][0]["p50"], bt_short_2["window_samples"][0]["p50"])
        self.assertEqual(bt_short_1["window_samples"][0]["p95"], bt_short_2["window_samples"][0]["p95"])

    def test_ticker_normalization(self) -> None:
        self.assertEqual(normalize_yfinance_ticker("IDX:BBCA"), "BBCA.JK")
        self.assertEqual(normalize_yfinance_ticker("AAPL"), "AAPL")
        self.assertEqual(normalize_yfinance_ticker("XAUUSD"), "GC=F")
        self.assertEqual(normalize_yfinance_ticker("EURUSD"), "EURUSD=X")
        self.assertEqual(normalize_yfinance_ticker("BTCUSD"), "BTC-USD")


if __name__ == "__main__":
    unittest.main()
