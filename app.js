const USD_TO_KES_RATE = 129.5;

const ASSETS_UNIVERSE = [
    // FOREX (5)
    { symbol: 'EUR/USD', name: 'Euro / US Dollar',      assetClass: 'forex',       baseSymbol: 'EUR', quoteCurrency: 'USD', pipSize: 0.0001, pipValuePerLotUsd: 10,   spread: 0.00012, decimals: 5, seed: 1.08420, tv: 'FX:EURUSD', bias: 'LONG' },
    { symbol: 'GBP/USD', name: 'British Pound / USD',   assetClass: 'forex',       baseSymbol: 'GBP', quoteCurrency: 'USD', pipSize: 0.0001, pipValuePerLotUsd: 10,   spread: 0.00015, decimals: 5, seed: 1.27150, tv: 'FX:GBPUSD', bias: 'LONG' },
    { symbol: 'USD/JPY', name: 'US Dollar / Yen',       assetClass: 'forex',       baseSymbol: 'USD', quoteCurrency: 'JPY', pipSize: 0.01,   pipValuePerLotUsd: 6.65, spread: 0.014,   decimals: 3, seed: 150.350, tv: 'FX:USDJPY', bias: 'LONG' },
    { symbol: 'GBP/JPY', name: 'Pound / Japanese Yen',  assetClass: 'forex',       baseSymbol: 'GBP', quoteCurrency: 'JPY', pipSize: 0.01,   pipValuePerLotUsd: 6.65, spread: 0.022,   decimals: 3, seed: 191.120, tv: 'FX:GBPJPY', bias: 'SHORT' },
    { symbol: 'AUD/USD', name: 'Aussie / US Dollar',    assetClass: 'forex',       baseSymbol: 'AUD', quoteCurrency: 'USD', pipSize: 0.0001, pipValuePerLotUsd: 10,   spread: 0.00014, decimals: 5, seed: 0.65820, tv: 'FX:AUDUSD', bias: 'LONG' },

    // COMMODITIES (3)
    { symbol: 'XAU/USD', name: 'Gold Spot',             assetClass: 'commodities', baseSymbol: 'XAU', quoteCurrency: 'USD', pipSize: 0.1,    pipValuePerLotUsd: 10,   spread: 0.25,    decimals: 2, seed: 2645.80, tv: 'OANDA:XAUUSD', bias: 'LONG' },
    { symbol: 'XAG/USD', name: 'Silver Spot',           assetClass: 'commodities', baseSymbol: 'XAG', quoteCurrency: 'USD', pipSize: 0.01,   pipValuePerLotUsd: 50,   spread: 0.03,    decimals: 3, seed: 31.140,  tv: 'OANDA:XAGUSD', bias: 'LONG' },
    { symbol: 'WTI/USD', name: 'US Crude Oil',          assetClass: 'commodities', baseSymbol: 'WTI', quoteCurrency: 'USD', pipSize: 0.01,   pipValuePerLotUsd: 10,   spread: 0.03,    decimals: 2, seed: 71.45,   tv: 'TVC:USOIL',    bias: 'SHORT' },

    // STOCKS (4)
    { symbol: 'AAPL',    name: 'Apple Inc.',            assetClass: 'stocks',      baseSymbol: 'AAPL',quoteCurrency: 'USD', pipSize: 0.01,   pipValuePerLotUsd: 1,    spread: 0.04,    decimals: 2, seed: 234.60,  tv: 'NASDAQ:AAPL', bias: 'LONG' },
    { symbol: 'MSFT',    name: 'Microsoft Corp.',       assetClass: 'stocks',      baseSymbol: 'MSFT',quoteCurrency: 'USD', pipSize: 0.01,   pipValuePerLotUsd: 1,    spread: 0.06,    decimals: 2, seed: 428.20,  tv: 'NASDAQ:MSFT', bias: 'LONG' },
    { symbol: 'NVDA',    name: 'NVIDIA Corp.',          assetClass: 'stocks',      baseSymbol: 'NVDA',quoteCurrency: 'USD', pipSize: 0.01,   pipValuePerLotUsd: 1,    spread: 0.08,    decimals: 2, seed: 138.40,  tv: 'NASDAQ:NVDA', bias: 'LONG' },
    { symbol: 'TSLA',    name: 'Tesla Inc.',            assetClass: 'stocks',      baseSymbol: 'TSLA',quoteCurrency: 'USD', pipSize: 0.01,   pipValuePerLotUsd: 1,    spread: 0.10,    decimals: 2, seed: 252.90,  tv: 'NASDAQ:TSLA', bias: 'SHORT' },

    // CRYPTO (3)
    { symbol: 'BTC/USD', name: 'Bitcoin',               assetClass: 'crypto',      baseSymbol: 'BTC', quoteCurrency: 'USD', pipSize: 1.0,    pipValuePerLotUsd: 1,    spread: 14.0,    decimals: 2, seed: 96420.00, tv: 'BINANCE:BTCUSDT', bias: 'LONG' },
    { symbol: 'ETH/USD', name: 'Ethereum',              assetClass: 'crypto',      baseSymbol: 'ETH', quoteCurrency: 'USD', pipSize: 0.1,    pipValuePerLotUsd: 1,    spread: 1.2,     decimals: 2, seed: 3620.50,  tv: 'BINANCE:ETHUSDT', bias: 'LONG' },
    { symbol: 'SOL/USD', name: 'Solana',                assetClass: 'crypto',      baseSymbol: 'SOL', quoteCurrency: 'USD', pipSize: 0.01,   pipValuePerLotUsd: 1,    spread: 0.15,    decimals: 2, seed: 224.80,   tv: 'BINANCE:SOLUSDT', bias: 'LONG' }
];

let selectedAssetClass = 'all';
let activeSymbol = ASSETS_UNIVERSE[0].symbol;
let activeTimeframe = '60';
let marketCandles = {};
let evaluatedSetups = {};

function buildSeedCandles(asset, count = 225) {
    const candles = [];
    let price = asset.seed * (asset.bias === 'LONG' ? 0.965 : 1.035);
    const drift = asset.bias === 'LONG' ? asset.pipSize * 1.15 : -asset.pipSize * 1.15;
    const vol = asset.pipSize * 14;

    for (let i = 0; i < count; i++) {
        const wave = Math.sin(i * 0.22) * vol * 0.7;
        const noise = (Math.random() - 0.48) * vol;
        const open = price;
        const close = Math.max(asset.pipSize * 5, open + drift * 0.45 + wave * 0.15 + noise * 0.35);
        const high = Math.max(open, close) + Math.abs(noise) * 0.65;
        const low = Math.min(open, close) - Math.abs(noise) * 0.65;
        candles.push({ open, high, low, close });
        price = close;
    }
    return candles;
}

function getEatSessionStatus() {
    const now = new Date();
    const eatParts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Nairobi',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    }).formatToParts(now);

    const hh = parseInt(eatParts.find(p => p.type === 'hour')?.value || '12', 10);
    const mm = parseInt(eatParts.find(p => p.type === 'minute')?.value || '0', 10);
    const mins = hh * 60 + mm;

    // London/NY Overlap prime window: 16:00 - 20:00 EAT; London: 10:00 - 19:00 EAT; NY: 15:00 - 24:00 EAT
    const isLondonNyOverlap = mins >= 16 * 60 && mins <= 20 * 60;
    const isActiveSession = mins >= 10 * 60 && mins <= 23 * 60;

    return {
        label: isLondonNyOverlap
            ? `PRIME OVERLAP (${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')} EAT)`
            : isActiveSession
                ? `ACTIVE SESSION (${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')} EAT)`
                : `OFF-PEAK (${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')} EAT)`,
        isPrime: isLondonNyOverlap || isActiveSession
    };
}

function evaluateAsset(asset) {
    const candles = marketCandles[asset.symbol];
    const closes = candles.map(c => c.close);
    const lastCandle = candles[candles.length - 1];
    const entryPrice = lastCandle.close;

    const ema200 = IndicatorsEngine.ema(closes, 200);
    const rsi14 = IndicatorsEngine.rsi(closes, 14);
    const macd = IndicatorsEngine.macd(closes, 12, 26, 9);
    const atr14 = IndicatorsEngine.atr(candles, 14);
    const adx14 = IndicatorsEngine.adx(candles, 14);

    const minAdx = parseFloat(document.getElementById('min-adx')?.value) || 20;
    const checkSpreadGate = document.getElementById('filter-spread-gate')?.checked ?? true;
    const checkSessionOnly = document.getElementById('filter-session-only')?.checked ?? false;
    const session = getEatSessionStatus();

    const aboveEma200 = entryPrice > ema200;
    const belowEma200 = entryPrice < ema200;

    // Directional bias from 200 EMA + MACD/RSI alignment
    let direction = aboveEma200 ? 'LONG' : 'SHORT';
    if (aboveEma200 && macd.histogram < 0 && rsi14 < 45) direction = 'SHORT';
    if (belowEma200 && macd.histogram > 0 && rsi14 > 55) direction = 'LONG';

    const emaAligned = (direction === 'LONG' && aboveEma200) || (direction === 'SHORT' && belowEma200);
    const momentumAligned = direction === 'LONG'
        ? (macd.histogram >= 0 || macd.bullishCross || (rsi14 >= 48 && rsi14 <= 72))
        : (macd.histogram <= 0 || macd.bearishCross || (rsi14 >= 28 && rsi14 <= 52));

    const adxPass = adx14 >= minAdx;
    const spreadRatio = atr14 > 0 ? asset.spread / atr14 : 1;
    const spreadPass = !checkSpreadGate || spreadRatio <= 0.20;
    const sessionPass = !checkSessionOnly || session.isPrime;

    const isValidSetup = emaAligned && momentumAligned && adxPass && spreadPass && sessionPass;

    // Exits: Stop-Loss = 1.5 * ATR, Take-Profit = 3.0 * ATR (1:2 R:R)
    const slDistance = Math.max(asset.pipSize * 2, 1.5 * atr14);
    const tpDistance = 3.0 * atr14;

    const stopLoss = direction === 'LONG' ? entryPrice - slDistance : entryPrice + slDistance;
    const takeProfit = direction === 'LONG' ? entryPrice + tpDistance : entryPrice - tpDistance;

    const accountBalance = parseFloat(document.getElementById('acct-balance')?.value) || 10000;
    const riskPct = parseFloat(document.getElementById('risk-pct')?.value) || 1.0;
    const accountCurrency = document.getElementById('account-currency')?.value || 'USD';

    const sizing = IndicatorsEngine.calculatePositionSize({
        asset,
        accountBalance,
        riskPct,
        slDistance,
        entryPrice,
        accountCurrency,
        usdToKesRate: USD_TO_KES_RATE
    });

    let blockReason = 'READY';
    if (!adxPass) blockReason = `ADX ${adx14} < ${minAdx}`;
    else if (!emaAligned) blockReason = '200 EMA MISMATCH';
    else if (!spreadPass) blockReason = `SPREAD ${(spreadRatio * 100).toFixed(0)}% ATR`;
    else if (!momentumAligned) blockReason = 'MACD/RSI NEUTRAL';
    else if (!sessionPass) blockReason = 'SESSION FILTER';

    return {
        asset,
        direction,
        entryPrice,
        stopLoss,
        takeProfit,
        slDistance,
        tpDistance,
        ema200,
        rsi14,
        macd,
        atr14,
        adx14,
        spreadRatio,
        sizing,
        isValidSetup,
        blockReason
    };
}

function formatPrice(val, decimals) {
    return Number(val).toFixed(decimals);
}

function renderScannerList() {
    const container = document.getElementById('scanner-rows');
    const validBadge = document.getElementById('valid-setups-count');
    if (!container) return;

    const list = selectedAssetClass === 'all'
        ? ASSETS_UNIVERSE
        : ASSETS_UNIVERSE.filter(a => a.assetClass === selectedAssetClass);

    let readyCount = 0;
    container.innerHTML = '';

    list.forEach(asset => {
        const res = evaluateAsset(asset);
        evaluatedSetups[asset.symbol] = res;
        if (res.isValidSetup) readyCount++;

        const isSelected = asset.symbol === activeSymbol;
        const dirColor = res.direction === 'LONG' ? 'text-fxgreen' : 'text-rose-400';
        const statusPill = res.isValidSetup
            ? '<span class="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 text-fxgreen border border-fxgreen/40 font-bold">SIGNAL</span>'
            : `<span class="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">${res.blockReason}</span>`;

        const row = document.createElement('div');
        row.onclick = () => selectAsset(asset.symbol);
        row.className = `cursor-pointer p-2.5 rounded-xl border transition ${
            isSelected
                ? 'bg-emerald-950/50 border-fxgreen shadow-[0_0_12px_rgba(0,255,136,0.2)]'
                : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
        }`;

        row.innerHTML = `
            <div class="flex justify-between items-center">
                <div>
                    <span class="font-black text-xs text-white">${asset.symbol}</span>
                    <span class="text-[9px] uppercase text-cyan-400 ml-1.5">${asset.assetClass}</span>
                </div>
                ${statusPill}
            </div>
            <div class="flex justify-between items-center text-[10px] mt-1.5">
                <span class="${dirColor} font-bold">${res.direction} @ ${formatPrice(res.entryPrice, asset.decimals)}</span>
                <span class="text-gold font-bold">${res.sizing.primaryText}</span>
            </div>
            <div class="flex justify-between text-[9px] text-slate-400 mt-0.5">
                <span>SL: ${formatPrice(res.stopLoss, asset.decimals)}</span>
                <span>TP: ${formatPrice(res.takeProfit, asset.decimals)}</span>
                <span>ADX: ${res.adx14}</span>
            </div>
        `;
        container.appendChild(row);
    });

    if (validBadge) {
        validBadge.innerText = `${readyCount} / ${list.length} Ready`;
    }
}

function renderActiveTicket() {
    const res = evaluatedSetups[activeSymbol];
    if (!res) return;
    const { asset, sizing } = res;

    document.getElementById('sig-symbol').innerText = asset.symbol;
    document.getElementById('sig-class-badge').innerText = asset.assetClass.toUpperCase();

    const biasEl = document.getElementById('sig-bias');
    biasEl.innerText = res.direction === 'LONG' ? 'LONG (BUY)' : 'SHORT (SELL)';
    biasEl.className = res.direction === 'LONG'
        ? 'text-xs font-black px-2.5 py-0.5 rounded bg-emerald-500 text-slate-950'
        : 'text-xs font-black px-2.5 py-0.5 rounded bg-rose-500 text-white';

    const verdictEl = document.getElementById('sig-gate-verdict');
    verdictEl.innerText = res.isValidSetup
        ? 'CONFLUENCE PASSED • ENTRY & EXIT READY'
        : `FILTERED (${res.blockReason}) • REVIEW CONFLUENCE`;
    verdictEl.className = res.isValidSetup ? 'text-xs font-black text-fxgreen' : 'text-xs font-black text-gold';

    document.getElementById('sig-entry').innerText = formatPrice(res.entryPrice, asset.decimals);
    document.getElementById('sig-spread-info').innerText = `Spread: ${formatPrice(asset.spread, asset.decimals)} (${(res.spreadRatio * 100).toFixed(0)}% ATR)`;

    document.getElementById('sig-sl').innerText = formatPrice(res.stopLoss, asset.decimals);
    document.getElementById('sig-sl-dist').innerText = `Dist: ${sizing.slPips} pips (${formatPrice(res.slDistance, asset.decimals)})`;

    document.getElementById('sig-tp').innerText = formatPrice(res.takeProfit, asset.decimals);
    document.getElementById('sig-tp-dist').innerText = `R:R 1:2.0 • ${formatPrice(res.tpDistance, asset.decimals)}`;

    document.getElementById('sig-size').innerText = sizing.primaryText;
    document.getElementById('sig-risk-amt').innerText = `Max Risk: ${sizing.currencySymbol}${sizing.riskAmountAccount.toFixed(2)}`;

    const emaEl = document.getElementById('ind-ema200');
    emaEl.innerText = res.entryPrice >= res.ema200 ? 'ABOVE 200' : 'BELOW 200';
    emaEl.className = `font-bold mt-0.5 ${
        (res.direction === 'LONG' && res.entryPrice >= res.ema200) || (res.direction === 'SHORT' && res.entryPrice <= res.ema200)
            ? 'text-fxgreen'
            : 'text-rose-400'
    }`;

    const histSign = res.macd.histogram >= 0 ? '+' : '';
    document.getElementById('ind-macd').innerText = `${histSign}${res.macd.histogram.toFixed(asset.decimals)}`;
    document.getElementById('ind-rsi').innerText = `${res.rsi14}`;
    document.getElementById('ind-atr').innerText = `${formatPrice(res.atr14, asset.decimals)}`;

    const adxEl = document.getElementById('ind-adx');
    adxEl.innerText = `${res.adx14} ${res.adx14 >= 20 ? 'TREND' : 'CHOP'}`;
    adxEl.className = `font-bold mt-0.5 ${res.adx14 >= 20 ? 'text-fxgreen' : 'text-rose-400'}`;

    const summary = `${asset.symbol} ${res.direction} | Entry: ${formatPrice(res.entryPrice, asset.decimals)} | SL: ${formatPrice(res.stopLoss, asset.decimals)} | TP: ${formatPrice(res.takeProfit, asset.decimals)} | Size: ${sizing.primaryText}`;
    document.getElementById('sig-summary-line').innerText = summary;
    document.getElementById('tv-chart-heading').innerText = `Chart: ${asset.symbol} (${asset.name}) • TF ${activeTimeframe}`;
}

function loadTradingViewChart(asset) {
    const target = document.getElementById('tv_chart_container');
    if (!target || typeof TradingView === 'undefined') return;
    target.innerHTML = '';
    new TradingView.widget({
        width: '100%',
        height: '100%',
        symbol: asset.tv,
        interval: activeTimeframe,
        timezone: 'Africa/Nairobi',
        theme: 'dark',
        style: '1',
        locale: 'en',
        container_id: 'tv_chart_container'
    });
}

function selectAsset(symbol) {
    activeSymbol = symbol;
    const asset = ASSETS_UNIVERSE.find(a => a.symbol === symbol);
    if (!asset) return;
    renderScannerList();
    renderActiveTicket();
    loadTradingViewChart(asset);
}

function setAssetClass(cls) {
    selectedAssetClass = cls;
    ['all', 'forex', 'commodities', 'stocks', 'crypto'].forEach(key => {
        const btn = document.getElementById(`tab-${key}`);
        if (!btn) return;
        btn.className = key === cls
            ? 'bg-emerald-500 text-slate-950 font-black py-1.5 rounded-lg'
            : 'bg-slate-900 text-slate-300 border border-slate-800 py-1.5 rounded-lg';
    });
    const visible = cls === 'all' ? ASSETS_UNIVERSE : ASSETS_UNIVERSE.filter(a => a.assetClass === cls);
    if (visible.length > 0 && !visible.some(a => a.symbol === activeSymbol)) {
        activeSymbol = visible[0].symbol;
    }
    recalculateAllSetups();
    const currentAsset = ASSETS_UNIVERSE.find(a => a.symbol === activeSymbol);
    if (currentAsset) loadTradingViewChart(currentAsset);
}

function changeScanTimeframe(tf) {
    activeTimeframe = tf;
    const currentAsset = ASSETS_UNIVERSE.find(a => a.symbol === activeSymbol);
    if (currentAsset) loadTradingViewChart(currentAsset);
}

function recalculateAllSetups() {
    const session = getEatSessionStatus();
    const badge = document.getElementById('session-status-badge');
    if (badge) {
        badge.innerText = session.label;
        badge.className = session.isPrime
            ? 'px-2.5 py-1 rounded-lg bg-emerald-950/80 border border-fxgreen/40 text-fxgreen font-bold'
            : 'px-2.5 py-1 rounded-lg bg-amber-950/80 border border-gold/40 text-gold font-bold';
    }
    renderScannerList();
    renderActiveTicket();
}

function forceScanRefresh() {
    ASSETS_UNIVERSE.forEach(asset => {
        const list = marketCandles[asset.symbol];
        const prev = list[list.length - 1];
        const step = (Math.random() - 0.48) * asset.pipSize * 4;
        const close = Math.max(asset.pipSize * 5, prev.close + step);
        const high = Math.max(prev.close, close) + Math.abs(step) * 0.6;
        const low = Math.min(prev.close, close) - Math.abs(step) * 0.6;
        list.push({ open: prev.close, high, low, close });
        if (list.length > 240) list.shift();
    });
    recalculateAllSetups();
}

function copyActiveAlert() {
    const res = evaluatedSetups[activeSymbol];
    if (!res) return;
    const { asset, sizing } = res;
    const text = [
        `${asset.symbol} (${asset.assetClass.toUpperCase()}) — ${res.direction}`,
        `Entry Price: ${formatPrice(res.entryPrice, asset.decimals)}`,
        `Stop-Loss (1.5× ATR): ${formatPrice(res.stopLoss, asset.decimals)} (${sizing.slPips} pips)`,
        `Take-Profit (3.0× ATR): ${formatPrice(res.takeProfit, asset.decimals)} (1:2 R:R)`,
        `Position Size: ${sizing.primaryText} (Risk: ${sizing.currencySymbol}${sizing.riskAmountAccount.toFixed(2)})`,
        `Indicators: 200 EMA ${formatPrice(res.ema200, asset.decimals)} | MACD Hist ${res.macd.histogram.toFixed(asset.decimals)} | RSI(14) ${res.rsi14} | ADX(14) ${res.adx14}`
    ].join('\n');

    navigator.clipboard?.writeText(text);
    alert(`Copied Trade Setup:\n\n${text}`);
}

function initScanner() {
    ASSETS_UNIVERSE.forEach(asset => {
        marketCandles[asset.symbol] = buildSeedCandles(asset, 225);
    });
    recalculateAllSetups();
    const initialAsset = ASSETS_UNIVERSE.find(a => a.symbol === activeSymbol);
    if (initialAsset) loadTradingViewChart(initialAsset);
    setInterval(forceScanRefresh, 4000);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initScanner);
} else {
    initScanner();
}
