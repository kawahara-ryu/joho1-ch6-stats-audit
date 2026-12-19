/* ============================================================================
   ねこ税務署 お小遣い帳の査察 (main.js)
   情報I 第6章：ソート・抽出・絶対参照・代表値・ヒストグラム・箱ひげ図・分散・標準偏差
   ============================================================================ */

(() => {
    'use strict';

    const $id = (id) => document.getElementById(id);
    const setText = (id, text) => { const el = $id(id); if (el) el.textContent = text; };
    const setHtml = (id, html) => { const el = $id(id); if (el) el.innerHTML = html; };

    function showFeedback(id, html, isOk) {
        const el = $id(id);
        if (!el) return;
        el.innerHTML = html;
        el.className = `feedback-box show ${isOk ? 'ok' : 'ng'}`;
    }

    function hideFeedback(id) {
        const el = $id(id);
        if (!el) return;
        el.className = 'feedback-box';
        el.innerHTML = '';
    }

    /* ===== 選択肢シャッフル ＆ 昇進試験・均等分散バランス配置 ===== */
    function shuffleArray(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function buildBalancedSlots(count, optionCount = 4) {
        const slots = [];
        const fullSets = Math.floor(count / optionCount);
        const rem = count % optionCount;
        for (let s = 0; s < fullSets; s++) {
            for (let k = 0; k < optionCount; k++) slots.push(k);
        }
        if (rem > 0) {
            const extra = shuffleArray(Array.from({ length: optionCount }, (_, k) => k)).slice(0, rem);
            slots.push(...extra);
        }
        return shuffleArray(slots);
    }

    function buildBalancedExamOptions(q, targetSlot) {
        const correctText = q.opts[q.ans];
        const distractors = shuffleArray(q.opts.filter((_, idx) => idx !== q.ans));
        const ordered = distractors.slice();
        ordered.splice(targetSlot, 0, correctText);
        return { ordered, ansIdx: targetSlot };
    }

    /* ===== オーディオエンジン（魔王魂BGM初期OFF / Web Audio SE独立ON） ===== */
    class TaxAudio {
        constructor() {
            this.ctx = null;
            this.bgmEnabled = false; // デフォルトOFF厳守
            this.seEnabled = true;
            this.currentTrack = null;
            this.bgmTitle = this._makeAudio('./bgm_title.mp3', 0.24);
            this.bgmMain = this._makeAudio('./bgm_main.mp3', 0.22);
        }

        _makeAudio(src, vol) {
            try {
                const a = new Audio(src);
                a.loop = true;
                a.volume = vol;
                return a;
            } catch (e) {
                return null;
            }
        }

        ensureCtx() {
            if (!this.ctx) {
                const Ctx = window.AudioContext || window.webkitAudioContext;
                if (Ctx) this.ctx = new Ctx();
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        }

        tone(freq, dur = 0.11, type = 'triangle', gainVal = 0.14, delay = 0) {
            if (!this.seEnabled) return;
            const ctx = this.ensureCtx();
            if (!ctx) return;
            try {
                const t = ctx.currentTime + delay;
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freq, t);
                g.gain.setValueAtTime(gainVal, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + dur);
                osc.connect(g);
                g.connect(ctx.destination);
                osc.start(t);
                osc.stop(t + dur);
            } catch (e) {}
        }

        syncBgm(scene) {
            const target = scene === 'title' ? this.bgmTitle : this.bgmMain;
            if (!this.bgmEnabled) {
                this.stopAllBgm();
                return;
            }
            if (!target) return;
            if (this.currentTrack === target && !target.paused) return;
            this.stopAllBgm();
            this.currentTrack = target;
            target.play().catch(() => {});
        }

        stopAllBgm() {
            [this.bgmTitle, this.bgmMain].forEach(a => {
                if (a && !a.paused) a.pause();
            });
        }

        toggleBgm(btn, scene) {
            this.bgmEnabled = !this.bgmEnabled;
            if (btn) {
                btn.textContent = this.bgmEnabled ? '🎵 BGM: ON' : '🎵 BGM: OFF';
                btn.classList.toggle('is-on', this.bgmEnabled);
                btn.setAttribute('aria-pressed', String(this.bgmEnabled));
            }
            this.syncBgm(scene);
        }

        toggleSe(btn) {
            this.seEnabled = !this.seEnabled;
            if (btn) {
                btn.textContent = this.seEnabled ? '🔊 SE: ON' : '🔇 SE: OFF';
                btn.classList.toggle('is-on', this.seEnabled);
                btn.setAttribute('aria-pressed', String(this.seEnabled));
            }
            if (this.seEnabled) this.playAbacus();
        }

        playAbacus() { this.tone(920, 0.045, 'triangle', 0.13); }
        playStamp() {
            // 朱肉ハンコ「ドスン！」音
            this.tone(125, 0.14, 'triangle', 0.26, 0);
            this.tone(520, 0.08, 'sine', 0.12, 0.04);
        }
        playSuccess() {
            [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.13, 'triangle', 0.16, i * 0.06));
        }
        playWrong() {
            this.tone(205, 0.15, 'sawtooth', 0.15, 0);
            this.tone(155, 0.22, 'sawtooth', 0.15, 0.12);
        }
        playFanfare() {
            [
                { f: 523.25, t: 0.00, d: 0.14 },
                { f: 659.25, t: 0.13, d: 0.14 },
                { f: 783.99, t: 0.26, d: 0.14 },
                { f: 1046.5, t: 0.40, d: 0.45 }
            ].forEach(n => this.tone(n.f, n.d, 'triangle', 0.18, n.t));
        }
    }

    const audio = new TaxAudio();

    /* ===== 特大朱肉スタンプ演出 ===== */
    let hankoTimer = null;
    function flashHanko(label = '摘発完了') {
        const ov = $id('hanko-overlay');
        if (!ov) return;
        setText('hanko-label', label);
        audio.playStamp();
        ov.classList.add('show');
        if (hankoTimer) clearTimeout(hankoTimer);
        hankoTimer = setTimeout(() => ov.classList.remove('show'), 950);
    }

    /* ===== 全体状態 ===== */
    const state = {
        currentScreen: 'title',
        unlocked: { audit1: true, audit2: false, audit3: false, audit4: false, audit5: false },
        completed: { audit1: false, audit2: false, audit3: false, audit4: false, audit5: false },
        examPerfect: false
    };

    function updateStepper() {
        document.querySelectorAll('#audit-stepper .step-pill').forEach(pill => {
            const key = pill.dataset.step;
            pill.disabled = !state.unlocked[key];
            pill.classList.toggle('active', state.currentScreen === key);
            pill.classList.toggle('done', !!state.completed[key] && state.currentScreen !== key);
        });
    }

    function hideHanko() {
        const ov = $id('hanko-overlay');
        if (ov) ov.classList.remove('show');
        if (hankoTimer) {
            clearTimeout(hankoTimer);
            hankoTimer = null;
        }
    }

    function showScreen(name) {
        hideHanko();
        state.currentScreen = name;
        document.querySelectorAll('.screen').forEach(sec => {
            sec.classList.toggle('active', sec.id === `screen-${name}`);
        });
        updateStepper();
        audio.syncBgm(name);
        window.scrollTo({ top: 0, behavior: 'smooth' });

        if (name === 'audit2') drawAudit2Hist();
        if (name === 'audit3') {
            drawAudit3Boxplot();
            drawAudit3MatchSet();
        }
        if (name === 'audit4') {
            drawAudit4Spread();
            drawAudit4Cap();
        }
    }

    /* ===== 虎の巻モーダル（LegoUI活用） ===== */
    const TORA_TABS = [
        {
            label: '🔍 ソート・絶対参照',
            html: `
                <div class="tora-card">
                    <h4>並べ替え（ソート）と抽出（フィルタ）の違い</h4>
                    <ul>
                        <li><strong>並べ替え（ソート）</strong>：昇順（小→大）・降順（大→小）に順番を入れ替える。<strong>表示件数は変わらない</strong>。</li>
                        <li><strong>抽出（フィルタ）</strong>：条件に合う行だけを表示する。<strong>件数が絞り込まれる</strong>。</li>
                    </ul>
                </div>
                <div class="tora-card">
                    <h4>相対参照・絶対参照・複合参照</h4>
                    <p>数式をコピーするとズレるのが相対参照（<code>B7</code>）。<code>$</code> を付けて固定する<strong>絶対参照（<code>$B$7</code>）</strong>や、縦コピーで行だけ固定する<strong>複合参照（<code>B$7</code>）</strong>を使うと税率セルがズレない！</p>
                </div>
            `
        },
        {
            label: '📊 代表値・ヒスト',
            html: `
                <div class="tora-card">
                    <h4>3つの代表値の使い分け（2026本試 p.6頻出！）</h4>
                    <ul>
                        <li><strong>平均値</strong>：合計÷個数。<strong>極端な外れ値に大きく引っ張られる</strong>弱点がある。</li>
                        <li><strong>中央値（メジアン）</strong>：大きさ順に並べた真ん中の値。<strong>外れ値の影響を受けにくい</strong>！</li>
                        <li><strong>最頻値（モード）</strong>：最も多く出現する値（階級）。偏った分布で最も多い層を代表させる初期値選びなどに便利。</li>
                    </ul>
                </div>
            `
        },
        {
            label: '📦 箱ひげ図・IQR',
            html: `
                <div class="tora-card">
                    <h4>箱ひげ図の読み方とヒストグラムとの対応</h4>
                    <ul>
                        <li>左から <strong>最小値・Q1（第1四分位数）・Q2（中央値）・Q3（第3四分位数）・最大値</strong>。</li>
                        <li><strong>四分位範囲（IQR）</strong> = <span class="tora-formula">Q3 - Q1</span>（真ん中約50%の散らばり。外れ値に強い！）。</li>
                        <li><strong>右に裾が長いヒストグラム</strong>では、箱と中央値が左に寄り、右ひげが長く、<strong>平均値 &gt; 中央値</strong> になりやすい！</li>
                    </ul>
                </div>
            `
        },
        {
            label: '📐 分散・標準偏差',
            html: `
                <div class="tora-card">
                    <h4>偏差 → 分散 → 標準偏差（2025プレ模試 p.37頻出！）</h4>
                    <ul>
                        <li><strong>偏差</strong> = <span class="tora-formula">各データ - 平均値</span>（単純合計はプラマイ相殺で必ず <strong>0</strong>）。</li>
                        <li><strong>分散</strong> = <strong>偏差を2乗した値の平均</strong>（単位が2乗になる）。</li>
                        <li><strong>標準偏差</strong> = <span class="tora-formula">√分散</span>（分散の正の平方根。元のデータと同じ単位でばらつきを比較できる！）。</li>
                        <li><strong>上限打ち切り（売り切れ等）の解除</strong>でデータが外側へ広がると、散らばりが増えて<strong>標準偏差は大きくなる</strong>！</li>
                    </ul>
                </div>
            `
        }
    ];

    let toraModal = null;
    if (window.LegoUI) {
        toraModal = window.LegoUI.createToraModal({
            modalId: 'tax-tora-modal',
            title: '📘 ねこ税務署 査察官の虎の巻（情報I 第6章 記述統計まとめ）',
            tabs: TORA_TABS
        });
    }

    /* ========================================================================
       査察①：ソート・抽出 ＆ 絶対参照（$B$7 / B$7）追徴ラボ
       ======================================================================== */
    const LEDGER_ROWS = [
        { date: '05/01', name: 'カリカリ業務用袋', cat: '通常経費', price: 1200, shady: false },
        { date: '05/05', name: '【裏】密輸特製またたび', cat: '裏取引', price: 95000, shady: true },
        { date: '05/06', name: '会議用緑茶パック', cat: '通常経費', price: 800, shady: false },
        { date: '05/10', name: '【裏】極秘またたびオイル', cat: '裏取引', price: 68000, shady: true },
        { date: '05/12', name: '伝票用バインダー', cat: '通常経費', price: 2400, shady: false },
        { date: '05/15', name: '【裏】黄金またたび原石', cat: '裏取引', price: 120000, shady: true }
    ];

    const a1 = {
        filter: 'all',
        sort: 'date',
        formulaMode: 'rel',
        done: false
    };

    function renderAudit1Ledger() {
        let rows = [...LEDGER_ROWS];
        if (a1.filter !== 'all') rows = rows.filter(r => r.cat === a1.filter);
        if (a1.sort === 'priceDesc') rows.sort((a, b) => b.price - a.price);
        else if (a1.sort === 'priceAsc') rows.sort((a, b) => a.price - b.price);
        else rows.sort((a, b) => a.date.localeCompare(b.date));

        const tbody = $id('a1-ledger-tbody');
        if (tbody) {
            tbody.innerHTML = rows.map(r => `
                <tr class="${r.shady && a1.filter === '裏取引' ? 'row-shady' : ''}">
                    <td>${r.date}</td>
                    <td style="text-align:left;">${r.name}</td>
                    <td>${r.cat}</td>
                    <td style="font-family:var(--font-mono); font-weight:900;">¥${r.price.toLocaleString()}</td>
                </tr>
            `).join('');
        }

        const ready = a1.filter === '裏取引' && a1.sort === 'priceDesc';
        const seizeBtn = $id('btn-a1-seize');
        if (seizeBtn) {
            seizeBtn.disabled = !ready;
            seizeBtn.classList.toggle('pulse-cta', ready);
        }

        const total = rows.reduce((s, r) => s + r.price, 0);
        setHtml('a1-status-bar', ready
            ? `✅ <strong>ロックオン完了！</strong> 抽出で3件へ絞り込み、降順ソートで高額順（12万→9.5万→6.8万／計¥${total.toLocaleString()}）に整列したニャ！下のボタンで押収しよう！`
            : `🎯 <strong>任務A：</strong>「🚨 裏取引のみ」に抽出し、さらに「💰 金額降順 (大→小)」へ並べ替えよう！（現在：${rows.length}件表示・合計¥${total.toLocaleString()}）`
        );
    }

    function renderAudit1TaxTable() {
        const tbody = $id('a1-tax-tbody');
        if (!tbody) return;
        const m = a1.formulaMode;
        const isOk = (m === 'abs' || m === 'mix');

        const f2 = m === 'abs' ? '=B2*$B$7' : (m === 'mix' ? '=B2*B$7' : (m === 'bad' ? '=$B$2*B7' : '=B2*B7'));
        const f3 = m === 'abs' ? '=B3*$B$7' : (m === 'mix' ? '=B3*B$7' : (m === 'bad' ? '=$B$2*B8 (ズレ!)' : '=B3*B8 (ズレ!)'));
        const f4 = m === 'abs' ? '=B4*$B$7' : (m === 'mix' ? '=B4*B$7' : (m === 'bad' ? '=$B$2*B9 (ズレ!)' : '=B4*B9 (ズレ!)'));

        const c3Val = isOk ? '¥4,500' : '¥0 (脱税!)';
        const c4Val = isOk ? '¥5,000' : '¥0 (脱税!)';
        const cCls = isOk ? 'cell-ok' : 'cell-ng';

        tbody.innerHTML = `
            <tr><td>2</td><td>5月期売上</td><td>¥30,000</td><td class="cell-ok">¥3,000</td><td><code>${f2}</code></td></tr>
            <tr><td>3</td><td>6月期売上</td><td>¥45,000</td><td class="${cCls}">${c3Val}</td><td><code>${f3}</code></td></tr>
            <tr><td>4</td><td>7月期売上</td><td>¥50,000</td><td class="${cCls}">${c4Val}</td><td><code>${f4}</code></td></tr>
            <tr style="background:var(--gold-soft);"><td><strong>7</strong></td><td><strong>消費税率</strong></td><td><strong>0.10 (10%)</strong></td><td colspan="2">← この <strong>B7セル</strong> の行を固定したい！</td></tr>
        `;

        const collectBtn = $id('btn-a1-collect');
        if (collectBtn && !a1.done) {
            collectBtn.disabled = !isOk;
            collectBtn.classList.toggle('pulse-cta', isOk);
        }
    }

    function initAudit1() {
        document.querySelectorAll('#a1-filter-group .seg-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                a1.filter = btn.dataset.filter;
                document.querySelectorAll('#a1-filter-group .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
                audio.playAbacus();
                renderAudit1Ledger();
            });
        });

        document.querySelectorAll('#a1-sort-group .seg-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                a1.sort = btn.dataset.sort;
                document.querySelectorAll('#a1-sort-group .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
                audio.playAbacus();
                renderAudit1Ledger();
            });
        });

        const seizeBtn = $id('btn-a1-seize');
        if (seizeBtn) {
            seizeBtn.addEventListener('click', () => {
                flashHanko('裏取引押収');
                setText('a1-sub-badge', 'STEP 2/2：絶対参照で消費税追徴');
                const areaA = $id('a1-stepA-area');
                const areaB = $id('a1-stepB-area');
                if (areaA) areaA.style.display = 'none';
                if (areaB) areaB.style.display = 'block';
                const talk = $id('a1-talk');
                if (talk) talk.className = 'talk-strip boss';
                const av = $id('a1-avatar');
                if (av) av.src = './avatar_tanuki.jpg';
                setText('a1-speaker', '💰 成金タヌキ社長 ポン太');
                setHtml('a1-line', 'グヌヌ…だが消費税シートは相対参照のままコピーしたから6月・7月は0円じゃ！追徴できるものならしてみい！');
                renderAudit1TaxTable();
            });
        }

        document.querySelectorAll('#a1-formula-group .seg-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (a1.done) return;
                a1.formulaMode = btn.dataset.mode;
                document.querySelectorAll('#a1-formula-group .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
                audio.playAbacus();
                renderAudit1TaxTable();
            });
        });

        const collectBtn = $id('btn-a1-collect');
        if (collectBtn) {
            collectBtn.addEventListener('click', () => {
                if (a1.done) return;
                a1.done = true;
                collectBtn.disabled = true;
                collectBtn.classList.remove('pulse-cta');
                flashHanko('追徴完了');
                audio.playSuccess();

                const isMix = a1.formulaMode === 'mix';
                const praise = isMix
                    ? '今回は下方向（縦）へのコピーなので、行番号7だけ固定する<strong>複合参照（<code>=B2*B$7</code>）</strong>でも完璧に大正解！もちろん列も行も固定する<strong>絶対参照（<code>=B2*$B$7</code>）</strong>でも同じく正解になります！'
                    : '列も行も完全固定する<strong>絶対参照（<code>=B2*$B$7</code>）</strong>で大正解！なお、今回は下方向（縦）へのコピーなので、行番号7だけ固定する<strong>複合参照（<code>=B2*B$7</code>）</strong>でも同じく正解になります！';
                showFeedback('a1-feedback', `✅ <strong>査察① 摘発完了！</strong> ${praise} 消えた消費税 9,500円（4,500円＋5,000円）を全額追徴したニャ！`, true);
                state.completed.audit1 = true;
                state.unlocked.audit2 = true;
                updateStepper();
                const nr = $id('a1-next-row');
                if (nr) nr.style.display = 'flex';
            });
        }

        renderAudit1Ledger();
    }

    /* ========================================================================
       査察②：代表値（平均・中央・最頻値）＆ ヒストグラムの偏り（2026本試 p.6型）
       ======================================================================== */
    const STAFF_PAYS = [18, 20, 20, 20, 22, 22, 24, 24, 26, 28]; // 10名（合計224万）
    const a2 = {
        bossPay: 20,
        unlockedQuiz: false,
        qIdx: 0,
        done: false
    };

    const A2_QUIZZES = [
        {
            prompt: '📝 <strong>鑑識Q1/2：</strong>社員10人は18〜28万円なのに、ポン太社長1人だけ300万円（外れ値）のとき、一般社員の標準的な月給を表すのに最も適した代表値は？',
            opts: [
                { text: '中央値（22.0万円：外れ値1人増えてもほとんど影響を受けない！）', ok: true },
                { text: '平均値（47.6万円：全員の合計を割っているので常に実態を表す）', ok: false },
                { text: '最大値（300万円：トップの額を見れば会社の実力がわかる）', ok: false }
            ],
            okMsg: '✅ <strong>外れ値トリック論破！</strong> 社長が300万円に跳ね上がっても、真ん中（6番目）の中央値22万円はびくともしません！'
        },
        {
            prompt: '📝 <strong>鑑識Q2/2（2026年 共通テスト本試験 p.6 応用）：</strong>会員登録フォームで「生年」のヒストグラムが1985年付近に大きな山を作って偏っているとき、最も多くの利用者が修正なしでそのまま使えて便利な「初期値」に向いている代表値は？',
            opts: [
                { text: '最頻値（最も度数が多い値・階級なので一番多くの人に一致する！）', ok: true },
                { text: '範囲（最大値 − 最小値）を2で割っただけの値', ok: false },
                { text: '標準偏差（データの散らばりの大きさ）', ok: false }
            ],
            okMsg: '✅ <strong>査察② 摘発完了！</strong> 外れ値対策は<strong>中央値</strong>、最も多くの人が集中する山を選ぶなら<strong>最頻値</strong>！分布の形を見て代表値を使い分けよう！'
        }
    ];

    function calcAudit2Stats() {
        const arr = [...STAFF_PAYS, a2.bossPay].sort((a, b) => a - b);
        const mean = arr.reduce((s, v) => s + v, 0) / arr.length;
        const med = arr[5]; // 11人なので6番目（index 5）
        // 最頻値
        const freq = {};
        arr.forEach(v => { freq[v] = (freq[v] || 0) + 1; });
        let mode = 20, bestF = 0;
        Object.keys(freq).forEach(k => {
            if (freq[k] > bestF) { bestF = freq[k]; mode = Number(k); }
        });
        return { arr, mean, med, mode };
    }

    function drawAudit2Hist() {
        const canvas = $id('canvas-a2-hist');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const padL = 42, padR = 22, padT = 40, padB = 46;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;

        const { arr, mean, med, mode } = calcAudit2Stats();
        setText('a2-boss-val', `${a2.bossPay}万円`);
        setText('a2-mean-val', `${mean.toFixed(1)}万`);
        setText('a2-med-val', `${med.toFixed(1)}万`);
        setText('a2-mode-val', `${mode.toFixed(1)}万`);

        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#fffdf8';
        ctx.fillRect(0, 0, W, H);

        const maxVal = 320;
        const vToX = (v) => padL + (v / maxVal) * plotW;

        // 20万円刻みのヒストグラム（16階級：0-20, 20-40, ..., 300-320）
        const binSize = 20;
        const bins = new Array(16).fill(0);
        arr.forEach(v => {
            const idx = Math.min(15, Math.floor(v / binSize));
            bins[idx]++;
        });
        const maxCount = 11;

        // グリッド
        for (let c = 0; c <= 10; c += 2) {
            const y = padT + plotH - (c / maxCount) * plotH;
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(padL, y);
            ctx.lineTo(W - padR, y);
            ctx.stroke();

            ctx.fillStyle = '#475569';
            ctx.font = 'bold 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`${c}人`, padL - 6, y + 3.5);
        }

        // 棒描画
        for (let i = 0; i < 16; i++) {
            const cnt = bins[i];
            if (cnt <= 0) continue;
            const x1 = vToX(i * binSize);
            const x2 = vToX((i + 1) * binSize);
            const bh = (cnt / maxCount) * plotH;
            const isOutlierBin = i * binSize >= 60;
            ctx.fillStyle = isOutlierBin ? '#c81e1e' : '#16a34a';
            ctx.globalAlpha = 0.78;
            ctx.fillRect(x1 + 1, padT + plotH - bh, x2 - x1 - 2, bh);
            ctx.globalAlpha = 1;
            ctx.strokeStyle = '#132a20';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x1 + 1, padT + plotH - bh, x2 - x1 - 2, bh);

            if (isOutlierBin) {
                ctx.fillStyle = '#c81e1e';
                ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`社長(${a2.bossPay}万)`, (x1 + x2) / 2, padT + plotH - bh - 6);
            }
        }

        // 縦線：中央値（緑）・平均値（赤）
        const xMed = vToX(med);
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(xMed, padT);
        ctx.lineTo(xMed, padT + plotH);
        ctx.stroke();

        const xMean = vToX(mean);
        ctx.strokeStyle = '#c81e1e';
        ctx.lineWidth = 3;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(xMean, padT - 6);
        ctx.lineTo(xMean, padT + plotH);
        ctx.stroke();

        // 上部ラベル（重なり回避）
        ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
        ctx.fillStyle = '#15803d';
        ctx.textAlign = 'left';
        ctx.fillText(`中央値 ${med}万`, padL + 4, 16);
        ctx.fillStyle = '#c81e1e';
        ctx.textAlign = 'left';
        ctx.fillText(`平均値 ${mean.toFixed(1)}万 →`, Math.min(W - 115, Math.max(padL + 95, xMean - 10)), 30);

        // X軸
        ctx.strokeStyle = '#132a20';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, padT + plotH);
        ctx.lineTo(W - padR, padT + plotH);
        ctx.stroke();

        for (let v = 0; v <= 300; v += 60) {
            const x = vToX(v);
            ctx.fillStyle = '#334155';
            ctx.font = 'bold 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${v}万`, x, H - padB + 15);
        }
        ctx.fillStyle = '#132a20';
        ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('月給の階級（万円）', padL + plotW / 2, H - 8);
    }

    function renderAudit2Quiz() {
        const q = A2_QUIZZES[a2.qIdx];
        if (!q) return;
        setHtml('a2-quiz-prompt', q.prompt);
        const wrap = $id('a2-quiz-opts');
        if (!wrap) return;
        wrap.innerHTML = '';

        shuffleArray(q.opts).forEach(o => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (o.ok) {
                    audio.playSuccess();
                    b.classList.add('correct');
                    wrap.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    showFeedback('a2-feedback', q.okMsg, true);
                    a2.qIdx++;
                    if (a2.qIdx < A2_QUIZZES.length) {
                        const nxt = document.createElement('button');
                        nxt.type = 'button';
                        nxt.className = 'btn-emerald';
                        nxt.style.marginTop = '8px';
                        nxt.textContent = '鑑識Q2/2（2026本試型）へ →';
                        nxt.addEventListener('click', () => {
                            audio.playAbacus();
                            hideFeedback('a2-feedback');
                            renderAudit2Quiz();
                        });
                        wrap.appendChild(nxt);
                    } else {
                        a2.done = true;
                        flashHanko('偽装論破');
                        state.completed.audit2 = true;
                        state.unlocked.audit3 = true;
                        updateStepper();
                        const nr = $id('a2-next-row');
                        if (nr) nr.style.display = 'flex';
                    }
                } else {
                    audio.playWrong();
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('a2-feedback', '❌ ヒストグラムの赤線（平均値）と緑線（中央値）、そして山のピーク（最頻値）の違いを確認しよう！', false);
                }
            });
            wrap.appendChild(b);
        });
    }

    function initAudit2() {
        const sl = $id('slider-boss-pay');
        if (sl) {
            sl.addEventListener('input', () => {
                a2.bossPay = parseInt(sl.value, 10);
                drawAudit2Hist();
                if (a2.bossPay >= 250 && !a2.unlockedQuiz) {
                    a2.unlockedQuiz = true;
                    audio.playSuccess();
                    const hint = $id('a2-mission-hint');
                    if (hint) hint.style.display = 'none';
                    const qw = $id('a2-quiz-wrap');
                    if (qw) qw.style.display = 'block';
                    const talk = $id('a2-talk');
                    if (talk) talk.className = 'talk-strip';
                    const av = $id('a2-avatar');
                    if (av) av.src = './avatar_marusa.jpg';
                    setText('a2-speaker', '🕵️ マルサ査察官ねこ');
                    setText('a2-line', '見たか！社長1人が300万円になっただけで平均値だけ倍以上に跳ね上がったのに、中央値22万円は一切動いていないニャ！');
                    renderAudit2Quiz();
                }
            });
        }
        drawAudit2Hist();
    }

    /* ========================================================================
       査察③：箱ひげ図・四分位数 ＆ ヒストグラム対応鑑定
       ======================================================================== */
    const a3 = {
        scanned: false,
        arrested: false,
        q1Done: false,
        matchDone: false
    };

    function drawAudit3Boxplot() {
        const canvas = $id('canvas-a3-box');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const padL = 56, padR = 56;
        const plotW = W - padL - padR;
        const valToX = (v) => padL + (v / 16000) * plotW;

        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#fffdf8';
        ctx.fillRect(0, 0, W, H);

        const cy = 86, boxH = 46;
        const minV = 500, q1V = 1500, q2V = 2500, q3V = 3500, maxV = 5000, outV = 15000;

        // 軸と目盛り
        ctx.strokeStyle = '#132a20';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(valToX(0), 148);
        ctx.lineTo(valToX(16000), 148);
        ctx.stroke();

        for (let t = 0; t <= 16000; t += 2000) {
            const x = valToX(t);
            ctx.beginPath();
            ctx.moveTo(x, 143);
            ctx.lineTo(x, 153);
            ctx.stroke();
            ctx.fillStyle = '#475569';
            ctx.font = 'bold 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(t.toLocaleString(), x, 170);
        }

        // ひげ
        ctx.strokeStyle = '#132a20';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(valToX(minV), cy);
        ctx.lineTo(valToX(q1V), cy);
        ctx.moveTo(valToX(q3V), cy);
        ctx.lineTo(valToX(maxV), cy);
        [minV, maxV].forEach(v => {
            ctx.moveTo(valToX(v), cy - 14);
            ctx.lineTo(valToX(v), cy + 14);
        });
        ctx.stroke();

        // 箱（Q1〜Q3）
        const x1 = valToX(q1V);
        const x3 = valToX(q3V);
        ctx.fillStyle = a3.scanned ? '#bae6fd' : '#fef3c7';
        ctx.fillRect(x1, cy - boxH / 2, x3 - x1, boxH);
        ctx.strokeStyle = '#132a20';
        ctx.lineWidth = 3;
        ctx.strokeRect(x1, cy - boxH / 2, x3 - x1, boxH);

        // 中央値 Q2
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(valToX(q2V), cy - boxH / 2);
        ctx.lineTo(valToX(q2V), cy + boxH / 2);
        ctx.stroke();

        // 外れ値（● 15,000）
        const ox = valToX(outV);
        ctx.beginPath();
        ctx.arc(ox, cy, a3.arrested ? 12 : 9, 0, Math.PI * 2);
        ctx.fillStyle = a3.arrested ? '#15803d' : '#c81e1e';
        ctx.fill();
        ctx.strokeStyle = '#132a20';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // ラベル（重ならないよう上下振り分け）
        ctx.font = 'bold 12px "M PLUS Rounded 1c", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#132a20';
        ctx.fillText('最小:500', valToX(minV), cy - 30);
        ctx.fillText('ひげ端:5,000', valToX(maxV) + 18, cy - 30);

        if (a3.scanned) {
            ctx.fillStyle = '#0369a1';
            ctx.fillText('Q1:1,500', x1 - 14, cy + 42);
            ctx.fillText('Q3:3,500', x3 + 14, cy + 42);
            ctx.fillStyle = '#15803d';
            ctx.fillText('Q2(中央):2,500', valToX(q2V), cy - 34);
            ctx.fillStyle = '#0f3d2e';
            ctx.fillText('← 中央約50% (IQR = 2,000円) →', (x1 + x3) / 2, 24);
        }

        ctx.fillStyle = a3.arrested ? '#15803d' : '#c81e1e';
        ctx.fillText(a3.arrested ? '✅ 外れ値 15,000円 検挙済！' : '🚨 外れ値 15,000円 ●', ox - 36, cy - 22);
    }

    function drawAudit3MatchSet() {
        // 右に裾が長いヒストグラム（正の歪み）
        const hc = $id('canvas-a3-hist');
        if (hc) {
            const ctx = hc.getContext('2d');
            const W = hc.width, H = hc.height;
            ctx.clearRect(0, 0, W, H);
            ctx.fillStyle = '#fffdf8';
            ctx.fillRect(0, 0, W, H);
            const heights = [28, 92, 68, 42, 24, 15, 10, 6, 4];
            const padL = 36, padR = 20, padT = 26, padB = 30;
            const bw = (W - padL - padR) / heights.length;
            heights.forEach((v, i) => {
                const bh = (v / 100) * (H - padT - padB);
                const x = padL + i * bw;
                ctx.fillStyle = '#0f766e';
                ctx.fillRect(x + 2, H - padB - bh, bw - 4, bh);
                ctx.strokeStyle = '#132a20';
                ctx.lineWidth = 1.8;
                ctx.strokeRect(x + 2, H - padB - bh, bw - 4, bh);
            });
            ctx.strokeStyle = '#132a20';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(padL, padT);
            ctx.lineTo(padL, H - padB);
            ctx.lineTo(W - padR, H - padB);
            ctx.stroke();
            ctx.fillStyle = '#132a20';
            ctx.font = 'bold 12px "M PLUS Rounded 1c", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('左側に山が集中し、右側に長い裾が伸びる売上ヒストグラム', W / 2, 16);
            ctx.font = 'bold 10px "JetBrains Mono", monospace';
            ctx.fillText('小 ────────────────────────── 大', W / 2, H - 10);
        }

        // ミニ箱ひげ図描画ヘルパー
        const drawMiniBox = (id, spec) => {
            const c = $id(id);
            if (!c) return;
            const ctx = c.getContext('2d');
            const W = c.width, H = c.height;
            ctx.clearRect(0, 0, W, H);
            ctx.fillStyle = '#fffdf8';
            ctx.fillRect(0, 0, W, H);
            const xOf = (p) => 18 + p * (W - 36);
            const cy = 44;

            ctx.strokeStyle = '#132a20';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(xOf(spec.min), cy); ctx.lineTo(xOf(spec.q1), cy);
            ctx.moveTo(xOf(spec.q3), cy);  ctx.lineTo(xOf(spec.max), cy);
            ctx.moveTo(xOf(spec.min), cy - 10); ctx.lineTo(xOf(spec.min), cy + 10);
            ctx.moveTo(xOf(spec.max), cy - 10); ctx.lineTo(xOf(spec.max), cy + 10);
            ctx.stroke();

            ctx.fillStyle = '#bae6fd';
            ctx.fillRect(xOf(spec.q1), cy - 16, xOf(spec.q3) - xOf(spec.q1), 32);
            ctx.strokeRect(xOf(spec.q1), cy - 16, xOf(spec.q3) - xOf(spec.q1), 32);

            ctx.strokeStyle = '#c81e1e';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(xOf(spec.med), cy - 16);
            ctx.lineTo(xOf(spec.med), cy + 16);
            ctx.stroke();

            // 平均値 ×
            const mx = xOf(spec.mean);
            ctx.strokeStyle = '#6d28d9';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(mx - 5, cy - 5); ctx.lineTo(mx + 5, cy + 5);
            ctx.moveTo(mx + 5, cy - 5); ctx.lineTo(mx - 5, cy + 5);
            ctx.stroke();
        };

        drawMiniBox('canvas-a3-optA', { min: 0.12, q1: 0.34, med: 0.50, q3: 0.66, max: 0.88, mean: 0.50 });
        drawMiniBox('canvas-a3-optB', { min: 0.05, q1: 0.15, med: 0.25, q3: 0.42, max: 0.94, mean: 0.35 });
        drawMiniBox('canvas-a3-optC', { min: 0.06, q1: 0.58, med: 0.75, q3: 0.85, max: 0.95, mean: 0.65 });
    }

    function initAudit3() {
        const scanBtn = $id('btn-a3-scan');
        const arrestBtn = $id('btn-a3-arrest');
        const boxCanvas = $id('canvas-a3-box');

        const doArrest = () => {
            if (!a3.scanned || a3.arrested) return;
            a3.arrested = true;
            if (arrestBtn) {
                arrestBtn.disabled = true;
                arrestBtn.classList.remove('pulse-cta');
                arrestBtn.textContent = '✅ 外れ値（15,000円）を検挙済み！';
            }
            flashHanko('外れ値検挙');
            drawAudit3Boxplot();
            renderAudit3Q1();
        };

        if (scanBtn) {
            scanBtn.addEventListener('click', () => {
                if (a3.scanned) return;
                a3.scanned = true;
                audio.playSuccess();
                scanBtn.disabled = true;
                scanBtn.classList.remove('pulse-cta');
                scanBtn.textContent = '✅ 四分位数（Q1〜Q3）スキャン完了！';
                if (arrestBtn) {
                    arrestBtn.disabled = false;
                    arrestBtn.classList.add('pulse-cta');
                }
                drawAudit3Boxplot();
            });
        }

        if (arrestBtn) arrestBtn.addEventListener('click', doArrest);

        if (boxCanvas) {
            boxCanvas.addEventListener('click', (ev) => {
                if (!a3.scanned || a3.arrested) return;
                const rect = boxCanvas.getBoundingClientRect();
                const cx = (ev.clientX - rect.left) * (boxCanvas.width / rect.width);
                const cy = (ev.clientY - rect.top) * (boxCanvas.height / rect.height);
                const ox = 56 + (15000 / 16000) * (boxCanvas.width - 112);
                if (Math.hypot(cx - ox, cy - 86) <= 28) doArrest();
            });
        }

        document.querySelectorAll('#a3-match-grid .match-card-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (a3.matchDone) return;
                const choice = btn.dataset.choice;
                if (choice === 'B') {
                    a3.matchDone = true;
                    btn.classList.add('correct');
                    document.querySelectorAll('#a3-match-grid .match-card-btn').forEach(x => { x.disabled = true; });
                    flashHanko('対応一致');
                    audio.playSuccess();
                    showFeedback('a3-feedback', '✅ <strong>査察③ 完全摘発！</strong> 左側にデータが密集して右に長い裾があるヒストグラムでは、<strong>箱と中央値が左寄り・右ひげが長く・平均値（×）が中央値より右</strong>の<strong>候補B</strong>が対応します！', true);
                    state.completed.audit3 = true;
                    state.unlocked.audit4 = true;
                    updateStepper();
                    const nr = $id('a3-next-row');
                    if (nr) nr.style.display = 'flex';
                } else {
                    audio.playWrong();
                    btn.classList.add('wrong');
                    btn.disabled = true;
                    showFeedback('a3-feedback', '❌ ヒストグラムの山の位置（左寄り）と長い裾の向き（右へ伸びる）を箱ひげ図と照らし合わせてみよう！', false);
                }
            });
        });
    }

    function renderAudit3Q1() {
        const wrap = $id('a3-q1-wrap');
        const optsEl = $id('a3-q1-opts');
        if (!wrap || !optsEl) return;
        wrap.style.display = 'block';
        optsEl.innerHTML = '';

        const opts = shuffleArray([
            { text: '四分位範囲：2,000円（3,500 − 1,500） ／ 箱の中に全体の約50%', ok: true },
            { text: '四分位範囲：4,500円（5,000 − 500） ／ 箱の中に全体の約75%', ok: false },
            { text: '四分位範囲：14,500円（15,000 − 500） ／ 箱の中に全体の約25%', ok: false }
        ]);

        opts.forEach(o => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (a3.q1Done) return;
                if (o.ok) {
                    a3.q1Done = true;
                    audio.playSuccess();
                    b.classList.add('correct');
                    optsEl.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    showFeedback('a3-feedback', '✅ <strong>正解！</strong> 四分位範囲は <code>Q3 − Q1 = 2,000円</code>、箱の中に真ん中50%が収まります！続いて STEP 2/2「ヒストグラム⇔箱ひげ図マッチング」へ！', true);
                    const nextStepBtn = document.createElement('button');
                    nextStepBtn.type = 'button';
                    nextStepBtn.className = 'btn-emerald pulse-cta';
                    nextStepBtn.style.marginTop = '8px';
                    nextStepBtn.textContent = '📊 STEP 2/2（ヒストグラム⇔箱ひげ図）へ進む →';
                    nextStepBtn.addEventListener('click', () => {
                        audio.playAbacus();
                        hideHanko();
                        setText('a3-sub-badge', 'STEP 2/2：ヒストグラム⇔箱ひげ図対応');
                        setText('a3-line', '次はヒストグラムの山の偏りと裾の長さを見て、対応する箱ひげ図を3択から見抜くニャ！');
                        const sA = $id('a3-stepA-area');
                        const sB = $id('a3-stepB-area');
                        if (sA) sA.style.display = 'none';
                        if (sB) sB.style.display = 'block';
                        hideFeedback('a3-feedback');
                        drawAudit3MatchSet();
                    });
                    optsEl.appendChild(nextStepBtn);
                } else {
                    audio.playWrong();
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('a3-feedback', '❌ 四分位範囲は「最大 − 最小」ではなく、箱の幅 <code>Q3 − Q1</code> だニャ！', false);
                }
            });
            optsEl.appendChild(b);
        });
    }

    /* ========================================================================
       査察④：偏差・分散・標準偏差 リアルタイム変動ラボ（2025プレ模試 p.37型）
       ======================================================================== */
    const a4 = {
        spread: 10,
        q1Unlocked: false,
        q1Done: false,
        uncapped: false,
        q2Done: false
    };

    const CAP_LOCKED = [120, 130, 140, 150, 160, 170, 190, 200, 200, 200];
    const CAP_REAL   = [120, 130, 140, 150, 160, 170, 190, 240, 260, 290];

    function calcMeanSd(arr) {
        const mean = arr.reduce((s, v) => s + v, 0) / arr.length;
        const variance = arr.reduce((s, v) => s + (v - mean) * (v - mean), 0) / arr.length;
        return { mean, variance, sd: Math.sqrt(variance) };
    }

    function drawAudit4Spread() {
        const canvas = $id('canvas-a4-sd');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width, H = canvas.height;
        const d = a4.spread;
        const vals = [100 - d, 100 - d / 2, 100, 100 + d / 2, 100 + d];
        const { variance, sd } = calcMeanSd(vals);

        setText('a4-d-val', `${d}万円`);
        setText('a4-sum-dev', '0.0');
        setText('a4-var-val', variance.toFixed(1));
        setText('a4-sd-val', `${sd.toFixed(1)}万`);

        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#fffdf8';
        ctx.fillRect(0, 0, W, H);

        const padL = 44, padR = 24, padT = 30, padB = 34;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;
        const vToX = (v) => padL + ((v - 50) / 100) * plotW; // 50..150万円
        const xAvg = vToX(100);

        // 平均100万円ライン
        ctx.strokeStyle = '#0f3d2e';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(xAvg, padT);
        ctx.lineTo(xAvg, H - padB);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#0f3d2e';
        ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('平均値 = 100万円', xAvg, 18);

        // 5日分の偏差＆偏差2乗正方形ブロック
        const rowStep = plotH / 5;
        vals.forEach((v, i) => {
            const cy = padT + rowStep * i + rowStep * 0.5;
            const x = vToX(v);
            const dev = v - 100;
            const pxLen = Math.abs(x - xAvg);
            const sqSide = Math.min(rowStep - 8, Math.max(4, pxLen * 0.42));

            // 偏差の2乗ブロック（正方形）
            if (Math.abs(dev) > 0) {
                const bx = dev < 0 ? xAvg - pxLen : xAvg;
                ctx.fillStyle = dev < 0 ? 'rgba(29, 78, 216, 0.2)' : 'rgba(200, 30, 30, 0.2)';
                ctx.fillRect(bx, cy - sqSide / 2, pxLen, sqSide);
                ctx.strokeStyle = dev < 0 ? '#1d4ed8' : '#c81e1e';
                ctx.lineWidth = 1.8;
                ctx.strokeRect(bx, cy - sqSide / 2, pxLen, sqSide);
            }

            // 点
            ctx.beginPath();
            ctx.arc(x, cy, 6.5, 0, Math.PI * 2);
            ctx.fillStyle = dev === 0 ? '#0f3d2e' : (dev < 0 ? '#1d4ed8' : '#c81e1e');
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();

            // ラベル
            ctx.fillStyle = '#132a20';
            ctx.font = 'bold 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`${i + 1}日目`, padL - 6, cy + 3.5);
            ctx.textAlign = dev < 0 ? 'right' : 'left';
            const devTxt = `${dev >= 0 ? '+' : ''}${dev}`;
            ctx.fillText(`${v} (${devTxt})`, dev < 0 ? x - 9 : x + 9, cy + 3.5);
        });

        // X軸
        ctx.strokeStyle = '#132a20';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padL, H - padB);
        ctx.lineTo(W - padR, H - padB);
        ctx.stroke();

        [60, 80, 100, 120, 140].forEach(t => {
            ctx.fillStyle = '#475569';
            ctx.font = 'bold 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${t}万`, vToX(t), H - padB + 15);
        });
    }

    function drawAudit4Cap() {
        const canvas = $id('canvas-a4-cap');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width, H = canvas.height;
        const data = a4.uncapped ? CAP_REAL : CAP_LOCKED;
        const { mean, sd } = calcMeanSd(data);

        setText('a4-cap-mode', a4.uncapped ? '🔓 隠蔽解除済' : '🔒 200万打ち切り');
        setText('a4-cap-mean', `${mean.toFixed(1)}万`);
        setText('a4-cap-sd', `${sd.toFixed(1)}万`);

        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#fffdf8';
        ctx.fillRect(0, 0, W, H);

        const padL = 36, padR = 26, padT = 38, padB = 42;
        const plotW = W - padL - padR;
        const vToX = (v) => padL + ((v - 100) / 210) * plotW; // 100..310万円

        // 200万円打ち切り壁ライン
        const x200 = vToX(200);
        ctx.strokeStyle = a4.uncapped ? '#94a3b8' : '#c81e1e';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(x200, padT);
        ctx.lineTo(x200, H - padB);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = a4.uncapped ? '#64748b' : '#c81e1e';
        ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(a4.uncapped ? '旧200万の壁（解除済）' : '🔒 200万円打ち切りの壁', x200, 18);

        // 平均 ± 標準偏差バンド
        const bx1 = vToX(mean - sd);
        const bx2 = vToX(mean + sd);
        ctx.fillStyle = 'rgba(22, 163, 74, 0.16)';
        ctx.fillRect(bx1, padT + 14, bx2 - bx1, H - padB - padT - 20);
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(vToX(mean), padT + 10);
        ctx.lineTo(vToX(mean), H - padB);
        ctx.stroke();
        ctx.fillStyle = '#15803d';
        ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`平均 ${mean.toFixed(1)} ± 標準偏差 ${sd.toFixed(1)}`, vToX(mean), padT + 6);

        // ドットプロット（同じ値は縦に積む）
        const counts = {};
        data.forEach((v, idx) => {
            counts[v] = (counts[v] || 0) + 1;
            const x = vToX(v);
            const y = H - padB - 18 - (counts[v] - 1) * 24;
            const isTop3 = idx >= 7;
            ctx.beginPath();
            ctx.arc(x, y, 9, 0, Math.PI * 2);
            ctx.fillStyle = isTop3 ? (a4.uncapped ? '#c81e1e' : '#d97706') : '#0f3d2e';
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();
        });

        // X軸
        ctx.strokeStyle = '#132a20';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padL, H - padB);
        ctx.lineTo(W - padR, H - padB);
        ctx.stroke();

        [100, 150, 200, 250, 300].forEach(t => {
            ctx.fillStyle = '#475569';
            ctx.font = 'bold 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${t}万`, vToX(t), H - padB + 16);
        });
    }

    function renderAudit4Q1() {
        const wrap = $id('a4-q1-wrap');
        const optsEl = $id('a4-q1-opts');
        if (!wrap || !optsEl) return;
        wrap.style.display = 'block';
        optsEl.innerHTML = '';

        const opts = shuffleArray([
            { text: '偏差をそのまま足すと0になるため2乗して「分散」にし、さらに正の平方根（√）で元の単位に戻したものが「標準偏差」だから', ok: true },
            { text: '偏差を2乗したほうが数字が大きくて威圧感があり、ルートをとる必要はないから', ok: false },
            { text: '標準偏差は常に0になるため、データに異常がないことを証明するため', ok: false }
        ]);

        opts.forEach(o => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (a4.q1Done) return;
                if (o.ok) {
                    a4.q1Done = true;
                    audio.playSuccess();
                    b.classList.add('correct');
                    optsEl.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    showFeedback('a4-feedback', '✅ <strong>大正解！</strong> 次は共通テスト模試で実際に問われた「上限打ち切り（売り切れ）解除と標準偏差」の実験だニャ！', true);
                    const nxt = document.createElement('button');
                    nxt.type = 'button';
                    nxt.className = 'btn-emerald pulse-cta';
                    nxt.style.marginTop = '8px';
                    nxt.textContent = '🔓 STEP 2/2（上限200万円の隠蔽解除）へ進む →';
                    nxt.addEventListener('click', () => {
                        audio.playAbacus();
                        hideHanko();
                        setText('a4-sub-badge', 'STEP 2/2：上限打ち切りと標準偏差（2025模試型）');
                        setText('a4-line', 'ポン太が200万円超の売上を「200万円」で打ち切り隠蔽していたニャ！上限を解除して標準偏差の変化を見るニャ！');
                        const sA = $id('a4-stepA-area');
                        const sB = $id('a4-stepB-area');
                        if (sA) sA.style.display = 'none';
                        if (sB) sB.style.display = 'block';
                        hideFeedback('a4-feedback');
                        drawAudit4Cap();
                    });
                    optsEl.appendChild(nxt);
                } else {
                    audio.playWrong();
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('a4-feedback', '❌ 左の計器を見てみよう！偏差の合計は常に 0.0。それを防ぐために2乗（分散）し、単位を元に戻すために √（標準偏差）をとるんだニャ！', false);
                }
            });
            optsEl.appendChild(b);
        });
    }

    function renderAudit4Q2() {
        const wrap = $id('a4-q2-wrap');
        const optsEl = $id('a4-q2-opts');
        if (!wrap || !optsEl || optsEl.children.length > 0) return;
        wrap.style.display = 'block';

        const opts = shuffleArray([
            { text: '200万円を超える値まで分布が広がるため、標準偏差は大きくなる（29.1万 → 55.7万）', ok: true },
            { text: '平均値が上がるぶんズレが縮むため、標準偏差は必ず小さくなる', ok: false },
            { text: '上限が外れても10日間というデータ個数が同じなので、標準偏差は変わらない', ok: false }
        ]);

        opts.forEach(o => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (a4.q2Done) return;
                if (o.ok) {
                    a4.q2Done = true;
                    flashHanko('完全立証');
                    audio.playSuccess();
                    b.classList.add('correct');
                    optsEl.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    showFeedback('a4-feedback', '🏆 <strong>査察④ 完全立証！</strong> 上限打ち切り（2025プレ模試の「売り切れ200個」と同じ構造）がなくなると、データの散らばりが広がるため<strong>標準偏差は大きくなる</strong>！いよいよ最終昇進試験8問へ！', true);
                    state.completed.audit4 = true;
                    state.unlocked.audit5 = true;
                    updateStepper();
                    const nr = $id('a4-next-row');
                    if (nr) nr.style.display = 'flex';
                } else {
                    audio.playWrong();
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('a4-feedback', '❌ 上の計器で「標準偏差：29.1万 → 55.7万」と大きく増えたのを確認してみよう！', false);
                }
            });
            optsEl.appendChild(b);
        });
    }

    function initAudit4() {
        const sl = $id('slider-sd-spread');
        if (sl) {
            sl.addEventListener('input', () => {
                a4.spread = parseInt(sl.value, 10);
                drawAudit4Spread();
                if (a4.spread >= 30 && !a4.q1Unlocked) {
                    a4.q1Unlocked = true;
                    audio.playSuccess();
                    const h = $id('a4-hintA');
                    if (h) h.style.display = 'none';
                    renderAudit4Q1();
                }
            });
        }

        const uncapBtn = $id('btn-a4-uncap');
        if (uncapBtn) {
            uncapBtn.addEventListener('click', () => {
                a4.uncapped = !a4.uncapped;
                audio.playStamp();
                uncapBtn.classList.remove('pulse-cta');
                uncapBtn.textContent = a4.uncapped
                    ? '↩️ 200万円打ち切り状態に戻して比較する'
                    : '🔓 上限200万円の隠蔽を解除する！（真の売上を暴く）';
                drawAudit4Cap();
                if (a4.uncapped) renderAudit4Q2();
            });
        }
        drawAudit4Spread();
    }

    /* ========================================================================
       査察⑤：共通テスト実戦・特捜長官 昇進試験（全8問＋誤答のみ再特訓）
       ※すべての記号・関数定義を各設問の文中で完結明記！
       ======================================================================== */
    const EXAM_QUESTIONS = [
        {
            tag: 'ソート・抽出',
            text: '表計算ソフトにおける「並べ替え（ソート）」と「抽出（フィルタ）」の違いとして、正しい記述はどれか。',
            opts: [
                'ソートは件数を変えず順番を替え、抽出は条件に合う行へ絞り込む。',
                'ソートは条件に合わない行を削除し、抽出は金額の大きい順に並べ替える。',
                'ソートと抽出はどちらも同じ機能であり、ソフトにより呼び方が違うだけである。',
                '抽出（フィルタ）を使うと、表の中の元のデータ自体が完全に消去される。'
            ],
            ans: 0,
            exp: '並べ替え（ソート）は件数不変で整列、抽出（フィルタ）は条件一致の行だけを表示して絞り込みます！'
        },
        {
            tag: '絶対参照・複合参照',
            text: 'セルC2に入力した消費税の式を下のC3・C4へコピーする際、売上セル（B2→B3→B4）は自動で変えつつ、税率セル「B7」だけはズレないように固定したい。C2に入力する数式として適切なものはどれか（※ $ は列または行の固定を表す）。',
            opts: [
                '=B2*B7',
                '=$B$2*B7',
                '=B2*$B$7',
                '=$B2*$B7'
            ],
            ans: 2,
            exp: '税率セル B7 の行番号「7」が下にズレないよう、絶対参照（$B$7）または行固定の複合参照（B$7）にするのが正解です！'
        },
        {
            tag: '外れ値と代表値',
            text: '11人の月給データが「18, 20, 20, 20, 22, 22, 24, 24, 26, 28, 300（万円）」のように、1人だけ極端な外れ値（300万円）を含んでいる。一般社員の標準的な月給を表すのに最も適した代表値とその値はどれか。',
            opts: [
                '平均値（約47.6万円）',
                '中央値（22.0万円）',
                '最大値（300万円）',
                '範囲＝最大値 − 最小値（282万円）'
            ],
            ans: 1,
            exp: '平均値は1人の300万円に大きく引っ張られますが、大きさ順に並べた6番目の中央値（22.0万円）は外れ値の影響を受けにくく実態を表せます！'
        },
        {
            tag: '最頻値の活用（2026本試 p.6型）',
            text: 'Webサイトの登録フォームで、利用者の生年ヒストグラムが特定の年代に大きな山を作って強く偏っている。最も多くの利用者が修正の手間なく入力できるように「初期値」を設定するとき、根拠として最も適した代表値はどれか。',
            opts: [
                '最頻値（最も度数が多い値・階級）',
                '最小値（最も古い生年）',
                '最大値（最も新しい生年）',
                '標準偏差（平均値からの散らばりの大きさ）'
            ],
            ans: 0,
            exp: '2026年本試験 p.6 の考え方！最も人数が多い山（最頻値）を初期値に置くと、一番多くの利用者がそのまま使えて手間が減ります。'
        },
        {
            tag: '箱ひげ図と四分位範囲（IQR）',
            text: '最小値500円、第1四分位数(Q1) 1,500円、中央値(Q2) 2,500円、第3四分位数(Q3) 3,500円、ひげ右端5,000円、外れ値15,000円の箱ひげ図がある。四分位範囲（Q3 − Q1）の性質と値として正しいものはどれか。',
            opts: [
                '値は 2,000円 で、中央50%の散らばりを表し外れ値に強い。',
                '値は 4,500円 で、ひげを含む全データの散らばりを表している。',
                '値は 14,500円 で、外れ値（15,000円）に強く引き上げられる。',
                '値は 2,500円 で、どんな分布であっても常に平均値と一致する。'
            ],
            ans: 0,
            exp: '四分位範囲（IQR = Q3 − Q1 = 3,500 − 1,500 = 2,000円）は箱の長さそのもので、中央50%の散らばりを表し外れ値に強い指標です！'
        },
        {
            tag: 'ヒストグラムと箱ひげ図の対応',
            text: '左側に高い山が集中し、右側に向かって長い裾が伸びているヒストグラム（右に裾が長い分布）を箱ひげ図で表したとき、現れやすい特徴はどれか。',
            opts: [
                '箱が左寄りで右ひげが長く、平均値は中央値より大きくなりやすい。',
                '箱が右寄りで左ひげが長く、平均値は中央値より小さくなりやすい。',
                '左右完全に対称な箱ひげ図になり、平均値と中央値は必ず一致する。',
                '箱ひげ図からはデータの偏りや非対称性を読み取ることは一切できない。'
            ],
            ans: 0,
            exp: '右側に大きな値（長い裾）があると、データの大半は左に寄って箱が左寄り・右ひげが長くなり、平均値だけ右へ引っ張られて「平均値 ＞ 中央値」になりやすいです！'
        },
        {
            tag: '偏差・分散・標準偏差の定義',
            text: 'データのばらつきを表す「分散」と「標準偏差」の説明として正しいものはどれか（※偏差＝各データ − 平均値、√ は正の平方根を表す）。',
            opts: [
                '偏差を2乗して平均した値が分散、その √ が標準偏差である。',
                '偏差をそのまま足して個数で割った値が分散、その2乗が標準偏差である。',
                '最大値と最小値の差を2で割った値が分散、さらに √ をとった値が標準偏差である。',
                '分散と標準偏差はいずれも負の値（マイナス）をとることが頻繁にある。'
            ],
            ans: 0,
            exp: '偏差の合計は必ず 0！そのため2乗して平均した「分散」を作り、正の平方根（√）で元の単位に戻したものが「標準偏差」です（どちらも0以上）。'
        },
        {
            tag: '上限打ち切り解除と標準偏差（2025プレ模試 p.37型）',
            text: 'ある商店で「1日200個で売り切れ」となるため、実際の需要が200個を超えた日もすべて販売数「200個」と記録されていた。もし十分に製造して売り切れをなくし、200個を超える日の販売数もそのまま記録された場合、販売数の標準偏差（散らばりの大きさ）はどう変化すると考えられるか。',
            opts: [
                '200個を超えてデータの広がりが増えるため、標準偏差は大きくなる。',
                '売り切れがなくなって販売が安定するため、標準偏差は必ず小さくなる。',
                'データの日数が同じなので、標準偏差はまったく変化しない。',
                '200個を超えると計算不能になり、標準偏差は 0 になる。'
            ],
            ans: 0,
            exp: '2025プレ模試 p.37 の名問！200個の上限で止められていた値が240・260・290…と外側へ広がるため、データの散らばりが増して標準偏差は大きくなります！'
        }
    ];

    const exam = {
        queue: [],
        ansSlots: [],
        pos: 0,
        wrongSet: new Set(),
        correctInRun: 0,
        locked: false
    };

    function startExam(retryOnly = false) {
        exam.queue = retryOnly
            ? Array.from(exam.wrongSet).sort((a, b) => a - b)
            : EXAM_QUESTIONS.map((_, i) => i);
        exam.ansSlots = buildBalancedSlots(exam.queue.length, 4);
        exam.pos = 0;
        exam.correctInRun = 0;
        if (!retryOnly) exam.wrongSet.clear();

        setText('a5-mode-badge', retryOnly ? `🔁 誤答のみ再特訓（${exam.queue.length}問）` : '全8問・通常試験');
        const qA = $id('exam-question-area');
        const sA = $id('exam-summary-area');
        if (qA) qA.style.display = 'block';
        if (sA) sA.style.display = 'none';
        renderExamQ();
    }

    function buildExamVisual(qIdx) {
        if (qIdx === 0) {
            return `<svg viewBox="0 0 540 100" role="img" aria-label="ソートとフィルタ比較図">
                <rect x="14" y="12" width="246" height="76" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/>
                <text x="137" y="31" font-size="11.5" font-weight="900" fill="#7DD3FC" text-anchor="middle">並べ替え（ソート）</text>
                <rect x="44" y="40" width="186" height="10" fill="#38BDF8" rx="2"/><rect x="44" y="54" width="140" height="10" fill="#22C55E" rx="2"/><rect x="44" y="68" width="90" height="10" fill="#FACC15" rx="2"/>
                <rect x="280" y="12" width="246" height="76" rx="8" fill="#1E293B" stroke="#F472B6" stroke-width="1.6"/>
                <text x="403" y="31" font-size="11.5" font-weight="900" fill="#F9A8D4" text-anchor="middle">抽出（フィルタ）</text>
                <rect x="310" y="40" width="186" height="10" fill="#F472B6" rx="2"/><rect x="310" y="54" width="186" height="10" fill="#334155" opacity="0.35" rx="2"/><rect x="310" y="68" width="186" height="10" fill="#F472B6" rx="2"/>
            </svg>`;
        }
        if (qIdx === 1) {
            return `<svg viewBox="0 0 540 104" role="img" aria-label="スプレッドシート絶対参照とコピー図">
                <rect x="14" y="14" width="320" height="76" rx="6" fill="#0F172A" stroke="#64748B" stroke-width="1.5"/>
                <text x="64" y="34" font-size="10.5" font-weight="800" fill="#94A3B8" text-anchor="middle">B列(売上)</text>
                <text x="204" y="34" font-size="10.5" font-weight="800" fill="#FDE68A" text-anchor="middle">C列(消費税式)</text>
                <text x="64" y="54" font-size="10.5" fill="#E2E8F0" text-anchor="middle">B2</text><text x="204" y="54" font-size="10.5" fill="#7DD3FC" text-anchor="middle">= B2 * [B7を固定]</text>
                <text x="64" y="72" font-size="10.5" fill="#E2E8F0" text-anchor="middle">B3</text><text x="204" y="72" font-size="10.5" fill="#86EFAC" text-anchor="middle">↓ コピーしてもB7のまま</text>
                <rect x="356" y="24" width="170" height="56" rx="8" fill="#713F12" stroke="#FACC15" stroke-width="2"/>
                <text x="441" y="47" font-size="11.5" font-weight="900" fill="#FEF08A" text-anchor="middle">税率セル B7</text>
                <text x="441" y="65" font-size="10" fill="#FDE68A" text-anchor="middle">行も列も固定する記号は？</text>
            </svg>`;
        }
        if (qIdx === 2) {
            return `<svg viewBox="0 0 540 94" role="img" aria-label="外れ値300万円を含む月給ドットプロット図">
                <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">11人の月給ドットプロット（単位：万円）</text>
                <line x1="24" y1="62" x2="516" y2="62" stroke="#64748B" stroke-width="2"/>
                <circle cx="52" cy="52" r="5" fill="#22D3EE"/><circle cx="62" cy="52" r="5" fill="#22D3EE"/><circle cx="62" cy="40" r="5" fill="#22D3EE"/><circle cx="62" cy="28" r="5" fill="#22D3EE"/>
                <circle cx="72" cy="52" r="5" fill="#22D3EE"/><circle cx="72" cy="40" r="5" fill="#22D3EE"/><circle cx="82" cy="52" r="5" fill="#22D3EE"/><circle cx="82" cy="40" r="5" fill="#22D3EE"/>
                <circle cx="92" cy="52" r="5" fill="#22D3EE"/><circle cx="102" cy="52" r="5" fill="#22D3EE"/>
                <circle cx="484" cy="52" r="7" fill="#EF4444" stroke="#FEF08A" stroke-width="1.5"/>
                <text x="72" y="79" font-size="10" fill="#7DD3FC" text-anchor="middle">18〜28万円に10人</text>
                <text x="484" y="79" font-size="10" font-weight="900" fill="#FCA5A5" text-anchor="middle">外れ値 300</text>
            </svg>`;
        }
        if (qIdx === 3) {
            return `<svg viewBox="0 0 540 100" role="img" aria-label="偏りの強い生年ヒストグラム">
                <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">利用者の生年ヒストグラム（特定年代に大きな山）</text>
                <line x1="30" y1="80" x2="510" y2="80" stroke="#64748B" stroke-width="1.5"/>
                <rect x="60" y="70" width="38" height="10" fill="#38BDF8"/><rect x="108" y="64" width="38" height="16" fill="#38BDF8"/>
                <rect x="156" y="54" width="38" height="26" fill="#38BDF8"/><rect x="204" y="24" width="38" height="56" fill="#FACC15"/>
                <rect x="252" y="42" width="38" height="38" fill="#38BDF8"/><rect x="300" y="60" width="38" height="20" fill="#38BDF8"/>
                <rect x="348" y="68" width="38" height="12" fill="#38BDF8"/><rect x="396" y="72" width="38" height="8" fill="#38BDF8"/>
                <text x="223" y="94" font-size="10" font-weight="900" fill="#FEF08A" text-anchor="middle">最多の年代</text>
            </svg>`;
        }
        if (qIdx === 4) {
            return `<svg viewBox="0 0 540 100" role="img" aria-label="箱ひげ図と四分位範囲IQR">
                <line x1="30" y1="74" x2="510" y2="74" stroke="#64748B" stroke-width="1.5"/>
                <line x1="56" y1="46" x2="120" y2="46" stroke="#38BDF8" stroke-width="2.5"/><line x1="56" y1="36" x2="56" y2="56" stroke="#38BDF8" stroke-width="2.5"/>
                <rect x="120" y="28" width="130" height="36" fill="#1E3A8A" stroke="#FACC15" stroke-width="2.2"/>
                <line x1="185" y1="28" x2="185" y2="64" stroke="#F472B6" stroke-width="3"/>
                <line x1="250" y1="46" x2="345" y2="46" stroke="#38BDF8" stroke-width="2.5"/><line x1="345" y1="36" x2="345" y2="56" stroke="#38BDF8" stroke-width="2.5"/>
                <circle cx="484" cy="46" r="5" fill="#EF4444"/>
                <text x="56" y="88" font-size="9.5" fill="#CBD5E1" text-anchor="middle">500</text><text x="120" y="88" font-size="9.5" fill="#FEF08A" text-anchor="middle">Q1:1500</text>
                <text x="185" y="88" font-size="9.5" fill="#F9A8D4" text-anchor="middle">Q2:2500</text><text x="250" y="88" font-size="9.5" fill="#FEF08A" text-anchor="middle">Q3:3500</text>
                <text x="345" y="88" font-size="9.5" fill="#CBD5E1" text-anchor="middle">5000</text><text x="484" y="88" font-size="9.5" fill="#FCA5A5" text-anchor="middle">外れ値</text>
                <text x="185" y="20" font-size="10.5" font-weight="900" fill="#FEF08A" text-anchor="middle">IQR（箱の幅）＝ Q3 − Q1 ＝ ？</text>
            </svg>`;
        }
        if (qIdx === 5) {
            return `<svg viewBox="0 0 540 94" role="img" aria-label="右に裾が長いヒストグラム">
                <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">左側に高い山・右側に長い裾が伸びる分布</text>
                <line x1="30" y1="78" x2="510" y2="78" stroke="#64748B" stroke-width="1.5"/>
                <rect x="44" y="26" width="44" height="52" fill="#22D3EE"/><rect x="94" y="34" width="44" height="44" fill="#22D3EE"/>
                <rect x="144" y="48" width="44" height="30" fill="#22D3EE"/><rect x="194" y="60" width="44" height="18" fill="#38BDF8"/>
                <rect x="244" y="66" width="44" height="12" fill="#38BDF8"/><rect x="294" y="70" width="44" height="8" fill="#FACC15"/>
                <rect x="344" y="72" width="44" height="6" fill="#FACC15"/><rect x="394" y="74" width="44" height="4" fill="#F472B6"/>
                <rect x="444" y="75" width="44" height="3" fill="#F472B6"/>
            </svg>`;
        }
        if (qIdx === 6) {
            return `<svg viewBox="0 0 540 88" role="img" aria-label="偏差から分散と標準偏差を求める4ステップ図">
                <rect x="10" y="20" width="114" height="48" rx="7" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/><text x="67" y="42" font-size="11" font-weight="900" fill="#7DD3FC" text-anchor="middle">① 偏差</text><text x="67" y="58" font-size="9.5" fill="#CBD5E1" text-anchor="middle">値 − 平均</text>
                <text x="134" y="49" font-size="13" fill="#FACC15" text-anchor="middle">→</text>
                <rect x="144" y="20" width="114" height="48" rx="7" fill="#1E293B" stroke="#22C55E" stroke-width="1.6"/><text x="201" y="42" font-size="11" font-weight="900" fill="#86EFAC" text-anchor="middle">② 2乗</text><text x="201" y="58" font-size="9.5" fill="#CBD5E1" text-anchor="middle">符号を正に</text>
                <text x="268" y="49" font-size="13" fill="#FACC15" text-anchor="middle">→</text>
                <rect x="278" y="20" width="114" height="48" rx="7" fill="#1E293B" stroke="#FACC15" stroke-width="1.6"/><text x="335" y="42" font-size="11" font-weight="900" fill="#FEF08A" text-anchor="middle">③ 平均（？）</text><text x="335" y="58" font-size="9.5" fill="#CBD5E1" text-anchor="middle">単位が2乗</text>
                <text x="402" y="49" font-size="13" fill="#FACC15" text-anchor="middle">→</text>
                <rect x="412" y="20" width="116" height="48" rx="7" fill="#1E293B" stroke="#F472B6" stroke-width="1.6"/><text x="470" y="42" font-size="11" font-weight="900" fill="#F9A8D4" text-anchor="middle">④ √（？）</text><text x="470" y="58" font-size="9.5" fill="#CBD5E1" text-anchor="middle">元の単位へ</text>
            </svg>`;
        }
        return `<svg viewBox="0 0 540 94" role="img" aria-label="上限200個打ち切りと解除後の分布比較図">
            <rect x="14" y="12" width="246" height="70" rx="8" fill="#1E293B" stroke="#EF4444" stroke-width="1.6"/>
            <text x="137" y="29" font-size="10.5" font-weight="900" fill="#FCA5A5" text-anchor="middle">打ち切りあり（上限200個）</text>
            <rect x="52" y="52" width="24" height="20" fill="#38BDF8"/><rect x="86" y="44" width="24" height="28" fill="#38BDF8"/><rect x="120" y="40" width="24" height="32" fill="#38BDF8"/><rect x="154" y="34" width="24" height="38" fill="#EF4444"/>
            <rect x="280" y="12" width="246" height="70" rx="8" fill="#1E293B" stroke="#22C55E" stroke-width="1.6"/>
            <text x="403" y="29" font-size="10.5" font-weight="900" fill="#86EFAC" text-anchor="middle">上限解除後（200超もそのまま記録）</text>
            <rect x="310" y="52" width="24" height="20" fill="#38BDF8"/><rect x="344" y="44" width="24" height="28" fill="#38BDF8"/><rect x="378" y="40" width="24" height="32" fill="#38BDF8"/><rect x="412" y="48" width="24" height="24" fill="#22C55E"/><rect x="446" y="56" width="24" height="16" fill="#22C55E"/><rect x="480" y="64" width="24" height="8" fill="#FACC15"/>
        </svg>`;
    }

    function renderExamQ() {
        const qIdx = exam.queue[exam.pos];
        const q = EXAM_QUESTIONS[qIdx];
        if (!q) return;
        exam.locked = false;

        setText('exam-progress-text', `第 ${exam.pos + 1} 問 / 全 ${exam.queue.length} 問`);
        setText('exam-score-text', `今回正解：${exam.correctInRun} / ${exam.queue.length}`);
        setText('exam-q-tag', `Q${qIdx + 1}：${q.tag}`);
        setText('exam-q-text', q.text);
        const qTextEl = $id('exam-q-text');
        if (qTextEl && qTextEl.parentNode) {
            let visEl = document.getElementById('exam-q-visual');
            if (!visEl) {
                visEl = document.createElement('div');
                visEl.id = 'exam-q-visual';
                visEl.className = 'exam-q-visual';
                qTextEl.insertAdjacentElement('afterend', visEl);
            }
            visEl.innerHTML = buildExamVisual(qIdx);
        }
        hideFeedback('exam-q-feedback');

        const nr = $id('exam-next-row');
        if (nr) nr.style.display = 'none';

        const optsEl = $id('exam-q-opts');
        if (!optsEl) return;
        optsEl.innerHTML = '';

        const targetSlot = exam.ansSlots[exam.pos] ?? Math.floor(Math.random() * q.opts.length);
        const { ordered, ansIdx } = buildBalancedExamOptions(q, targetSlot);

        ordered.forEach((txt, oIdx) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = `${oIdx + 1}. ${txt}`;
            b.addEventListener('click', () => {
                if (exam.locked) return;
                exam.locked = true;
                const isOk = oIdx === ansIdx;
                optsEl.querySelectorAll('button').forEach((x, i) => {
                    x.disabled = true;
                    if (i === ansIdx) x.classList.add('correct');
                    else if (i === oIdx && !isOk) x.classList.add('wrong');
                });

                if (isOk) {
                    exam.correctInRun++;
                    exam.wrongSet.delete(qIdx);
                    audio.playSuccess();
                    showFeedback('exam-q-feedback', `✅ <strong>正解！</strong> ${q.exp}`, true);
                } else {
                    exam.wrongSet.add(qIdx);
                    audio.playWrong();
                    showFeedback('exam-q-feedback', `❌ <strong>不正解！</strong> ${q.exp}`, false);
                }

                setText('exam-score-text', `今回正解：${exam.correctInRun} / ${exam.queue.length}`);
                const nxt = $id('btn-exam-next');
                if (nxt) nxt.textContent = exam.pos < exam.queue.length - 1 ? '次の問題へ →' : '採点結果を見る →';
                if (nr) nr.style.display = 'flex';
            });
            optsEl.appendChild(b);
        });
    }

    function finishExamRun() {
        const qA = $id('exam-question-area');
        const sA = $id('exam-summary-area');
        if (qA) qA.style.display = 'none';
        if (sA) sA.style.display = 'block';

        state.completed.audit5 = true;
        updateStepper();

        const rem = exam.wrongSet.size;
        const btns = $id('exam-summary-btns');
        if (!btns) return;
        btns.innerHTML = '';

        if (rem === 0) {
            state.examPerfect = true;
            flashHanko('特捜長官');
            audio.playFanfare();
            setText('exam-summary-icon', '🏆');
            setText('exam-summary-title', '特捜長官 昇進試験 全8問コンプリート！！');
            setText('exam-summary-desc', '記述統計のすべての武器を使いこなしたニャ！摘発報告書と「あいことば」を受け取って定時退勤するニャ！');

            const goClear = document.createElement('button');
            goClear.type = 'button';
            goClear.className = 'btn-primary pulse-cta';
            goClear.textContent = '📄 摘発報告書 ＆ あいことばを受け取る →';
            goClear.addEventListener('click', openClearScreen);
            btns.appendChild(goClear);
        } else {
            audio.playAbacus();
            setText('exam-summary-icon', '📋');
            setText('exam-summary-title', `今回 ${exam.correctInRun} / ${exam.queue.length} 問正解（残りミス ${rem} 問）`);
            setText('exam-summary-desc', `間違えた ${rem} 問だけサクッと再特訓して満点を取るか、そのまま報告書＆あいことばへ進めるニャ！`);

            const retryBtn = document.createElement('button');
            retryBtn.type = 'button';
            retryBtn.className = 'btn-primary pulse-cta';
            retryBtn.textContent = `🔁 間違えた ${rem} 問だけ再特訓する`;
            retryBtn.addEventListener('click', () => {
                audio.playAbacus();
                startExam(true);
            });
            btns.appendChild(retryBtn);

            const goClear = document.createElement('button');
            goClear.type = 'button';
            goClear.className = 'btn-emerald';
            goClear.textContent = '📄 このまま報告書＆あいことばへ →';
            goClear.addEventListener('click', openClearScreen);
            btns.appendChild(goClear);
        }
    }

    function initAudit5() {
        const nxt = $id('btn-exam-next');
        if (nxt) {
            nxt.addEventListener('click', () => {
                audio.playAbacus();
                if (exam.pos < exam.queue.length - 1) {
                    exam.pos++;
                    renderExamQ();
                } else {
                    finishExamRun();
                }
            });
        }
    }

    function openClearScreen() {
        showScreen('clear');
        audio.playFanfare();
        setText(
            'clear-rank-title',
            state.examPerfect ? '🏆 全裏帳簿を完全摘発！伝説のねこ税務特捜長官' : '🎖️ 全裏帳簿を摘発完了！敏腕マルサ特別査察官'
        );
        setText('clear-exam-status', state.examPerfect ? '全8問コンプリート（Sランク認定）！' : '昇進試験クリア（Aランク認定）');
    }

    /* ===== グローバル制御・初期化 ===== */
    function bindGlobalControls() {
        const bgmBtn = $id('btn-bgm');
        if (bgmBtn) bgmBtn.addEventListener('click', () => audio.toggleBgm(bgmBtn, state.currentScreen));

        const seBtn = $id('btn-se');
        if (seBtn) seBtn.addEventListener('click', () => audio.toggleSe(seBtn));

        const openTora = () => {
            audio.playAbacus();
            if (toraModal) toraModal.open(0);
        };
        ['btn-tora', 'btn-title-tora', 'btn-clear-tora'].forEach(id => {
            const b = $id(id);
            if (b) b.addEventListener('click', openTora);
        });

        const homeBtn = $id('btn-home');
        if (homeBtn) homeBtn.addEventListener('click', () => { audio.playAbacus(); showScreen('title'); });

        const startBtn = $id('btn-start-game');
        if (startBtn) startBtn.addEventListener('click', () => { audio.playStamp(); showScreen('audit1'); });

        document.querySelectorAll('#audit-stepper .step-pill').forEach(pill => {
            pill.addEventListener('click', () => {
                const target = pill.dataset.step;
                if (!state.unlocked[target]) return;
                audio.playAbacus();
                if (target === 'audit5') startExam(false);
                showScreen(target);
            });
        });

        const to2 = $id('btn-to-audit2');
        if (to2) to2.addEventListener('click', () => { audio.playAbacus(); showScreen('audit2'); });

        const to3 = $id('btn-to-audit3');
        if (to3) to3.addEventListener('click', () => { audio.playAbacus(); showScreen('audit3'); });

        const to4 = $id('btn-to-audit4');
        if (to4) to4.addEventListener('click', () => { audio.playAbacus(); showScreen('audit4'); });

        const to5 = $id('btn-to-audit5');
        if (to5) {
            to5.addEventListener('click', () => {
                audio.playAbacus();
                startExam(false);
                showScreen('audit5');
            });
        }

        const copyBtn = $id('btn-copy-keyword');
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                const el = $id('keyword-val');
                const toast = $id('keyword-toast');
                if (!el) return;
                const txt = el.textContent.trim();
                audio.playSuccess();
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(txt).catch(() => {});
                }
                if (toast) toast.textContent = '✅ コピー完了ニャ！Google Classroomに貼り付けて提出して、定時退勤するニャ！';
            });
        }

        const replayBtn = $id('btn-replay-all');
        if (replayBtn) {
            replayBtn.addEventListener('click', () => {
                audio.playAbacus();
                window.location.reload();
            });
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        bindGlobalControls();
        initAudit1();
        initAudit2();
        initAudit3();
        initAudit4();
        initAudit5();
        updateStepper();
    });
})();
