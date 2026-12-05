class IndicatorsEngine {
    static ema(values, period) {
        if (!Array.isArray(values) || values.length === 0) return 0;
        const k = 2 / (period + 1);
        let current = values[0];
        for (let i = 1; i < values.length; i++) {
            current = values[i] * k + current * (1 - k);
        }
        return current;
    }

    static emaSeries(values, period) {
        if (!Array.isArray(values) || values.length === 0) return [];
        const k = 2 / (period + 1);
        const out = [values[0]];
        for (let i = 1; i < values.length; i++) {
            out.push(values[i] * k + out[i - 1] * (1 - k));
        }
        return out;
    }

    static rsi(closes, period = 14) {
        if (!Array.isArray(closes) || closes.length < period + 1) return 50;
        let gains = 0;
        let losses = 0;
        const start = closes.length - period;
        for (let i = start; i < closes.length; i++) {
            const diff = closes[i] - closes[i - 1];
            if (diff > 0) gains += diff;
            else losses += Math.abs(diff);
        }
        const avgGain = gains / period;
        const avgLoss = losses / period;
        if (avgLoss === 0) return avgGain === 0 ? 50 : 100;
        const rs = avgGain / avgLoss;
        return Number((100 - (100 / (1 + rs))).toFixed(1));
    }

    // MACD (12, 26, 9) using EMA series
    static macd(closes, fast = 12, slow = 26, signalPeriod = 9) {
        if (!Array.isArray(closes) || closes.length < slow + signalPeriod) {
            return { macdLine: 0, signalLine: 0, histogram: 0, prevHistogram: 0, bullishCross: false, bearishCross: false };
        }
        const fastSeries = this.emaSeries(closes, fast);
        const slowSeries = this.emaSeries(closes, slow);
        const macdSeries = closes.map((_, idx) => fastSeries[idx] - slowSeries[idx]);
        const signalSeries = this.emaSeries(macdSeries, signalPeriod);
        const histSeries = macdSeries.map((m, idx) => m - signalSeries[idx]);

        const n = histSeries.length;
        const macdLine = macdSeries[n - 1];
        const signalLine = signalSeries[n - 1];
        const histogram = histSeries[n - 1];
        const prevHistogram = histSeries[n - 2] ?? 0;

        const bullishCross = prevHistogram <= 0 && histogram > 0;
        const bearishCross = prevHistogram >= 0 && histogram < 0;

        return { macdLine, signalLine, histogram, prevHistogram, bullishCross, bearishCross };
    }

    // ATR (14) on OHLC candles: [{ high, low, close }]
    static atr(candles, period = 14) {
        if (!Array.isArray(candles) || candles.length < 2) return 0.001;
        const trs = [];
        for (let i = 1; i < candles.length; i++) {
            const cur = candles[i];
            const prevClose = candles[i - 1].close;
            const tr = Math.max(
                cur.high - cur.low,
                Math.abs(cur.high - prevClose),
                Math.abs(cur.low - prevClose)
            );
            trs.push(tr);
        }
        const slice = trs.slice(-period);
        const sum = slice.reduce((a, b) => a + b, 0);
        return sum / Math.max(1, slice.length);
    }

    // ADX (14) on OHLC candles
    static adx(candles, period = 14) {
        if (!Array.isArray(candles) || candles.length < period + 2) return 22.0;
        const plusDM = [];
        const minusDM = [];
        const trList = [];

        for (let i = 1; i < candles.length; i++) {
            const upMove = candles[i].high - candles[i - 1].high;
            const downMove = candles[i - 1].low - candles[i].low;
            plusDM.push(upMove > downMove && upMove > 0 ? upMove : 0);
            minusDM.push(downMove > upMove && downMove > 0 ? downMove : 0);
            trList.push(Math.max(
                candles[i].high - candles[i].low,
                Math.abs(candles[i].high - candles[i - 1].close),
                Math.abs(candles[i].low - candles[i - 1].close)
            ));
        }

        const dxValues = [];
        for (let i = period - 1; i < trList.length; i++) {
            const start = i - (period - 1);
            const trSum = trList.slice(start, i + 1).reduce((a, b) => a + b, 0) || 1;
            const pSum = plusDM.slice(start, i + 1).reduce((a, b) => a + b, 0);
            const mSum = minusDM.slice(start, i + 1).reduce((a, b) => a + b, 0);
            const pdi = (pSum / trSum) * 100;
            const mdi = (mSum / trSum) * 100;
            const denom = pdi + mdi;
            dxValues.push(denom > 0 ? (Math.abs(pdi - mdi) / denom) * 100 : 0);
        }

        const adxVal = dxValues.slice(-period).reduce((a, b) => a + b, 0) / Math.max(1, dxValues.slice(-period).length);
        return Number(adxVal.toFixed(1));
    }

    // Position Size Calculation:
    // Forex/Commodities: Lots = (Balance * Risk%) / (SL_Pips * PipValuePerLot)
    // Stocks/Crypto: Units = (Balance * Risk%) / SL_Price_Distance (plus equivalent lot display)
    static calculatePositionSize({ asset, accountBalance, riskPct, slDistance, entryPrice, accountCurrency, usdToKesRate }) {
        const riskAmountBase = Math.max(0, accountBalance * (riskPct / 100));
        const safeSlDist = Math.max(slDistance, asset.pipSize || 0.0001);

        if (asset.assetClass === 'forex' || asset.assetClass === 'commodities') {
            const slPips = Math.max(1, safeSlDist / asset.pipSize);
            let pipValuePerLotUsd = asset.pipValuePerLotUsd || 10;

            // Convert quote currency pip value to USD if quote isn't USD (e.g., USD/JPY where 1 pip on 100k = 1000 JPY)
            if (asset.quoteCurrency === 'JPY' && entryPrice > 0) {
                pipValuePerLotUsd = (1000 / entryPrice);
            } else if (asset.quoteCurrency && asset.quoteCurrency !== 'USD' && asset.usdPerQuote) {
                pipValuePerLotUsd = (100000 * asset.pipSize) * asset.usdPerQuote;
            }

            const pipValuePerLotAccount = accountCurrency === 'KES'
                ? pipValuePerLotUsd * usdToKesRate
                : pipValuePerLotUsd;

            const rawLots = riskAmountBase / (slPips * Math.max(0.01, pipValuePerLotAccount));
            const lots = Number(Math.max(0.01, Math.min(50, rawLots)).toFixed(2));
            const displayRisk = accountCurrency === 'KES' ? riskAmountBase * usdToKesRate : riskAmountBase;

            return {
                mode: 'lots',
                primaryText: `${lots.toFixed(2)} Lots`,
                slPips: Number(slPips.toFixed(1)),
                riskAmountAccount: displayRisk,
                currencySymbol: accountCurrency === 'KES' ? 'KSh ' : '$'
            };
        } else {
            // Stocks & Crypto: direct unit sizing from dollar risk / price stop distance
            const rawUnits = riskAmountBase / safeSlDist;
            const units = asset.assetClass === 'stocks'
                ? Math.max(1, Math.floor(rawUnits))
                : Number(Math.max(0.001, rawUnits).toFixed(3));
            const displayRisk = accountCurrency === 'KES' ? riskAmountBase * usdToKesRate : riskAmountBase;

            return {
                mode: 'units',
                primaryText: asset.assetClass === 'stocks' ? `${units} Shares` : `${units} ${asset.baseSymbol}`,
                slPips: Number((safeSlDist / asset.pipSize).toFixed(1)),
                riskAmountAccount: displayRisk,
                currencySymbol: accountCurrency === 'KES' ? 'KSh ' : '$'
            };
        }
    }
}
