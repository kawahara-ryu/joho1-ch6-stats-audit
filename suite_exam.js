/**
 * 共通テスト実戦演習 ＆ LegoSuite 全マシマシ統合モジュール
 * 対象: （6章体験型）ねこ税務署・お小遣い帳の査察
 * ポータルID: ch6-tax（完全同期）
 */
(function initCh6TaxSuite() {
    if (typeof LegoSuite === 'undefined') return;

    const sound = (typeof LegoSoundEngine !== 'undefined') ? new LegoSoundEngine() : null;
    const APP_ID = 'ch6-tax';
    const PASSCODE = 'またたび密輸の裏帳簿をフィルタリングされたねこ';

    let suiteScore = 0;
    const syncStampIfReady = () => {
        if (typeof LegoUI !== 'undefined' && LegoUI.recordStamp) {
            LegoUI.recordStamp(APP_ID, {
                title: 'ねこ税務署・お小遣い帳の査察',
                chapter: 6,
                charName: 'マルサ査察猫',
                bestScore: Math.max(1800, suiteScore),
                rank: suiteScore >= 2400 ? 'SSS' : 'AAA',
                passcode: PASSCODE
            });
        }
    };

    const suite = LegoSuite.create({
        appId: APP_ID,
        appTitle: 'ねこ税務署・お小遣い帳の査察',
        chapter: 6,
        unitTitle: '記述統計（代表値・箱ひげ図・分散＆標準偏差）',
        charName: 'マルサ査察官ねこ',
        mascotSrc: './avatar_marusa.jpg',
        mascotQuote: '外れ値で平均を盛る裏帳簿は、中央値と箱ひげ図で一撃摘発するニャ…',
        passcode: PASSCODE,
        sound,
        getScore: () => suiteScore,
        addScore: (pts) => {
            suiteScore += pts;
            if (suiteScore >= 1200) syncStampIfReady();
        },
        onMiss: () => {},
        jobLadder: [
            { minScore: 0, title: '領収書仕分け見習い' },
            { minScore: 1000, title: '国税査察官補' },
            { minScore: 2200, title: '特別統計査察主任' },
            { minScore: 3400, title: '伝説のマルサ統括猫' }
        ],
        cramFormulas: [
            { head: '代表値と外れ値耐性', body: '平均値は外れ値に激弱！中央値（順位の中央）と最頻値は外れ値に強い！' },
            { head: '箱ひげ図の5数要約', body: '最小値・Q1(25%)・Q2中央値(50%)・Q3(75%)・最大値 ／ 箱の中＝全データの50%！' },
            { head: '四分位範囲 (IQR)', body: 'IQR ＝ Q3 − Q1（箱の幅）。外れ値の影響を受けにくい散らばり指標！' },
            { head: '分散と標準偏差', body: '分散 ＝ 偏差²の平均 ／ 標準偏差 ＝ √分散（元データと同じ単位に戻る！）' }
        ],
        diagnoseMistake: (q) => {
            if (['ア', 'イ', 'ウ'].includes(q.label)) {
                return { id: 'rep_val', name: '代表値＆外れ値だまされ症', tip: '昇順に並べてど真ん中＝中央値！社長1人の超高給に平均値だけ引っ張られる！' };
            }
            if (['エ', 'オ'].includes(q.label)) {
                return { id: 'boxplot_read', name: '箱ひげ図25%区間ミス病', tip: '最小〜Q1、Q1〜Q2、Q2〜Q3、Q3〜最大に各約25%！箱の中(Q1〜Q3)は50%！' };
            }
            return { id: 'sd_var', name: '分散・標準偏差√忘れ病', tip: '分散は単位が2乗！平方根√をとって元の単位に戻したのが標準偏差！' };
        },
        problemSets: [
            {
                shortName: '類題1（基本）：外れ値入り帳簿の代表値 ＆ 箱ひげ図対応',
                badge: '昇順給与表・右裾ヒスト＆箱ひげSVG（全7空欄）',
                rescueSteps: [
                    { head: 'STEP 1：7名の昇順データ', body: '中央値は4番目(<b>22万</b>)、最頻値は2回出た<b>20万</b>、平均は280÷7＝<b>40万</b>！' },
                    { head: 'STEP 2：右裾分布の罠', body: '社長1人の150万円（外れ値）に<b>平均値</b>だけが強く引きずられる！' },
                    { head: 'STEP 3：箱ひげ図の箱', body: 'Q1〜Q3の幅＝<b>四分位範囲</b>。箱の中には全データの約<b>50%</b>が入る！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        タヌキチ商事の社長は「我が社の平均月給は40万円だ」と宣伝しているが、<strong>表1</strong>と<strong>図1</strong>で実態を査察すると、社長1人だけ150万円という極端な外れ値が含まれていた。昇順に並べた7名の中央（4番目）の値である <span class="ls-blank-chip" id="ls-chip-0">ア</span> は <span class="ls-blank-chip" id="ls-chip-1">イ</span> 万円、最も多く現れる値である <span class="ls-blank-chip" id="ls-chip-2">ウ</span> は20万円である。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">🕵️ 表1：タヌキチ商事7名の月給帳簿（昇順）＆ 図1：右裾分布と箱ひげ図対応</div>
                        <div class="ls-img-figure">
                            <img src="./hero_tax.jpg" alt="ねこ税務署 お小遣い帳の査察" class="ls-img-thumb">
                            <div style="flex:1;min-width:210px;">
                                <table class="ls-table">
                                    <thead><tr><th>順</th><th>1</th><th>2</th><th>3</th><th>4(中央)</th><th>5</th><th>6</th><th>7(社長)</th></tr></thead>
                                    <tbody>
                                        <tr><td>月給(万)</td><td>18</td><td>20</td><td>20</td><td class="hl-blank">22</td><td>24</td><td>26</td><td style="color:#fda4af;font-weight:900;">150</td></tr>
                                    </tbody>
                                </table>
                                <div class="ls-mini-note" style="margin-top:6px;">合計＝280万円（7名）。社長1人だけが極端な外れ値！</div>
                            </div>
                        </div>
                        <svg class="ls-svg-light" viewBox="0 0 460 118" style="margin-top:8px;" aria-label="右裾分布と箱ひげ図の対応">
                            <line x1="26" y1="62" x2="442" y2="62" stroke="#334155" stroke-width="1.4"/>
                            <rect x="38" y="34" width="28" height="28" fill="#93c5fd" stroke="#2563eb"/>
                            <rect x="66" y="16" width="28" height="46" fill="#3b82f6" stroke="#1d4ed8"/>
                            <rect x="94" y="28" width="28" height="34" fill="#60a5fa" stroke="#2563eb"/>
                            <rect x="122" y="44" width="28" height="18" fill="#93c5fd" stroke="#2563eb"/>
                            <rect x="382" y="48" width="28" height="14" fill="#fca5a5" stroke="#dc2626"/>
                            <text x="396" y="42" text-anchor="middle" font-size="9.5" font-weight="800" fill="#dc2626">外れ値150万</text>
                            <line x1="52" y1="88" x2="136" y2="88" stroke="#0f172a" stroke-width="2"/>
                            <line x1="52" y1="80" x2="52" y2="96" stroke="#0f172a" stroke-width="2"/>
                            <line x1="136" y1="80" x2="136" y2="96" stroke="#0f172a" stroke-width="2"/>
                            <rect x="74" y="76" width="44" height="24" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>
                            <line x1="94" y1="76" x2="94" y2="100" stroke="#0f172a" stroke-width="2.5"/>
                            <text x="160" y="92" font-size="11" font-weight="900" fill="#dc2626">× 平均40万</text>
                            <circle cx="396" cy="88" r="5" fill="#fff" stroke="#dc2626" stroke-width="2"/>
                            <text x="94" y="113" text-anchor="middle" font-size="9.5" font-weight="800" fill="#0f172a">Q1=20  Q2(中央)=22  Q3=24</text>
                            <text x="396" y="113" text-anchor="middle" font-size="9" font-weight="800" fill="#dc2626">〇=外れ値</text>
                        </svg>
                    </div>

                    <p class="ls-passage-text">
                        このように右側に長い裾を引く分布では、<span class="ls-blank-chip" id="ls-chip-3">エ</span> が外れ値に強く引きずられて大きくなるため、一般社員の実態を表す代表値には外れ値の影響を受けにくい <span class="ls-blank-chip" id="ls-chip-4">オ</span> が適している。また<strong>図1</strong>の箱ひげ図において、箱の左端（Q1）から右端（Q3）の幅を <span class="ls-blank-chip" id="ls-chip-5">カ</span> といい、この箱の区間には全データの約 <span class="ls-blank-chip" id="ls-chip-6">キ</span> %が含まれる。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：データを大きさ順に並べたときちょうど中央に来る代表値', opts: ['中央値', '平均値', '最頻値', '標準偏差'], ans: 0, hint: 'メジアン（Median）とも呼ばれる順位ど真ん中の値！', exp: '昇順・降順に並べた中央の値を<strong>中央値</strong>（メジアン）といいます。' },
                    { label: 'イ', title: '空欄［イ］：表1の7名の月給データにおける中央値（万円）', opts: ['22', '20', '24', '40'], ans: 0, hint: '7名なのでちょうど4番目の値（18, 20, 20, [?], 24, 26, 150）！', exp: '7人の中央＝4番目は <strong>22万円</strong> です（平均40万円とは大違い！）。' },
                    { label: 'ウ', title: '空欄［ウ］：表1で「20万円」のように出現回数が最も多い値（モード）', opts: ['最頻値', '最大値', '最小値', '四分位値'], ans: 0, hint: '2回出現している「最も頻繁な」値！', exp: '最も度数が大きい値を<strong>最頻値</strong>（モード）といいます。' },
                    { label: 'エ', title: '空欄［エ］：外れ値150万円の影響で40万円へ大きく引き上げられた代表値', opts: ['平均値', '中央値', '最頻値', '第1四分位数'], ans: 0, hint: '全員の合計を人数で割る計算式は1人の超高額に激弱！', exp: '<strong>平均値</strong>は全データの総和を使うため、1つの外れ値で大きく跳ね上がります。' },
                    { label: 'オ', title: '空欄［オ］：外れ値を含む所得分布などで実態把握に適した代表値', opts: ['中央値', '最大値', '平均値', '範囲'], ans: 0, hint: '順位だけで決まるため150万円が1億円になっても変わらない！', exp: '<strong>中央値</strong>は外れ値の影響を受けにくく、所得などの実態把握に適します。' },
                    { label: 'カ', title: '空欄［カ］：第3四分位数(Q3) − 第1四分位数(Q1) で表される箱の幅', opts: ['四分位範囲', '全範囲', '平方和', '相関係数'], ans: 0, hint: 'IQR（Interquartile Range）の日本語名！', exp: 'Q3 − Q1 を<strong>四分位範囲</strong>といい、中央50%の散らばりを表します。' },
                    { label: 'キ', title: '空欄［キ］：箱ひげ図の箱（Q1〜Q3）の区間に含まれるデータの割合（％）', opts: ['50', '25', '75', '100'], ans: 0, hint: 'Q1(25%地点)からQ3(75%地点)までの間なので 75 − 25！', exp: '箱の中（Q1〜Q3）には全データの約<strong>50%</strong>が含まれます。' }
                ]
            },
            {
                shortName: '類題2（応用）：2群の箱ひげ図比較 ＆ 分散・標準偏差の計算',
                badge: '並列箱ひげ図SVG（2026共テ型）・分散計算表（全6空欄）',
                rescueSteps: [
                    { head: 'STEP 1：2026共テ型 並列箱ひげ図', body: '赤点線60万円より右に中央値（太線）があるのは<b>支店Aのみ</b>！箱幅が狭い安定型は<b>支店B</b>！' },
                    { head: 'STEP 2：偏差和＝常に0', body: '表1の偏差を全部足すと必ず<b>0</b>になるため、2乗してから個数で割る＝<b>分散</b>！' },
                    { head: 'STEP 3：√で元の単位へ', body: '分散の平方根が<b>標準偏差</b>！元データと<b>同じ単位</b>で散らばりを比べられる！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        <strong>図1</strong>は、支店Aと支店Bの日別売上（各100日分）を並べた箱ひげ図である。中央値（箱の中の縦線）を比較すると、売上60万円以上の日が半数（50日）以上あるのは <span class="ls-blank-chip" id="ls-chip-0">ア</span> である。また、箱の幅（四分位範囲）が小さく日々の売上が安定しているのは <span class="ls-blank-chip" id="ls-chip-1">イ</span> である。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">📦 図1：支店A・Bの日別売上 箱ひげ図（各100日・外れ値なし）＆ 表1：分散計算表</div>
                        <div class="ls-fig-grid2">
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">図1：支店A vs 支店B（万円）</div>
                                <svg class="ls-svg-light" viewBox="0 0 260 128" aria-label="2群並列箱ひげ図">
                                    <line x1="36" y1="100" x2="246" y2="100" stroke="#334155" stroke-width="1.4"/>
                                    <text x="40" y="114" font-size="8.5" fill="#475569">20</text>
                                    <text x="86" y="114" font-size="8.5" fill="#475569">40</text>
                                    <text x="132" y="114" font-size="8.5" fill="#475569">60</text>
                                    <text x="178" y="114" font-size="8.5" fill="#475569">80</text>
                                    <text x="224" y="114" font-size="8.5" fill="#475569">100</text>
                                    <line x1="138" y1="12" x2="138" y2="100" stroke="#ef4444" stroke-dasharray="3 3"/>
                                    <text x="18" y="37" font-size="10" font-weight="800" fill="#1d4ed8">A</text>
                                    <line x1="68" y1="33" x2="226" y2="33" stroke="#1d4ed8" stroke-width="2"/>
                                    <rect x="92" y="21" width="92" height="24" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>
                                    <line x1="150" y1="21" x2="150" y2="45" stroke="#1e3a8a" stroke-width="2.6"/>
                                    <text x="18" y="79" font-size="10" font-weight="800" fill="#047857">B</text>
                                    <line x1="80" y1="75" x2="196" y2="75" stroke="#047857" stroke-width="2"/>
                                    <rect x="104" y="63" width="46" height="24" fill="#d1fae5" stroke="#047857" stroke-width="2"/>
                                    <line x1="126" y1="63" x2="126" y2="87" stroke="#064e3b" stroke-width="2.6"/>
                                </svg>
                            </div>
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">表1：小規模5日データ（平均＝10）</div>
                                <table class="ls-table">
                                    <thead><tr><th>値 x</th><th>偏差(x-10)</th><th>偏差の2乗</th></tr></thead>
                                    <tbody>
                                        <tr><td>6</td><td>-4</td><td>16</td></tr>
                                        <tr><td>8</td><td>-2</td><td>4</td></tr>
                                        <tr><td>10</td><td>0</td><td>0</td></tr>
                                        <tr><td>12</td><td>+2</td><td>4</td></tr>
                                        <tr><td>14</td><td>+4</td><td>16</td></tr>
                                        <tr><td><strong>計/平均</strong></td><td class="hl-blank">［ウ］</td><td>計40 / 平均［エ］</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <p class="ls-passage-text">
                        次に、<strong>表1</strong>の5日分データ（平均10）の散らばりを数値化しよう。各値から平均を引いた「偏差」を単純に合計すると必ず <span class="ls-blank-chip" id="ls-chip-2">ウ</span> になるため、2乗してから平均をとる。表1では偏差の2乗和が40なので、これをデータ数5で割った「分散」は <span class="ls-blank-chip" id="ls-chip-3">エ</span> となる。さらに分散の正の平方根をとったものを <span class="ls-blank-chip" id="ls-chip-4">オ</span> といい、元のデータと <span class="ls-blank-chip" id="ls-chip-5">カ</span> 単位で散らばりの大きさを直感的に把握できる。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：売上60万円以上の日が半数以上（中央値が60以上）の支店（図1）', opts: ['支店Aのみ', '支店Bのみ', 'A・B両方', 'どちらもない'], ans: 0, hint: '赤点線（60万円）より右に中央値（箱の太線）がある支店を探そう！', exp: '<strong>支店Aのみ</strong>中央値が60より右にあり、半数以上の日が60万円以上です。' },
                    { label: 'イ', title: '空欄［イ］：四分位範囲（箱の幅）が狭く散らばりが小さい支店（図1）', opts: ['支店B', '支店A', '完全に同じ', '図からは不明'], ans: 0, hint: 'Aの箱幅は大きく、Bの箱幅はコンパクトだよ！', exp: '<strong>支店B</strong>の方が箱の幅（IQR）もひげ全体も狭く、売上が安定しています。' },
                    { label: 'ウ', title: '空欄［ウ］：各データの偏差（値 − 平均値）をすべて足し合わせた合計', opts: ['0', '1', '10', '40'], ans: 0, hint: '(-4)+(-2)+0+(+2)+(+4) を足すと常に打ち消し合うよ！', exp: '偏差の合計はどんなデータでも必ず <strong>0</strong> になるため、2乗してから平均をとります。' },
                    { label: 'エ', title: '空欄［エ］：表1の5日分データにおける「分散」の値', opts: ['8', '4', '10', '40'], ans: 0, hint: '偏差の2乗の合計 40 ÷ データ個数 5 を計算しよう！', exp: '分散 ＝ (16 + 4 + 0 + 4 + 16) ÷ 5 ＝ 40 ÷ 5 ＝ <strong>8</strong> です。' },
                    { label: 'オ', title: '空欄［オ］：分散の正の平方根（√分散）で求められる散らばり指標', opts: ['標準偏差', '四分位差', '相関係数', '決定係数'], ans: 0, hint: '記号 s や σ で表される最も代表的な散らばり指標！', exp: '分散の平方根を<strong>標準偏差</strong>といいます（表1では √8 ≈ 2.83）。' },
                    { label: 'カ', title: '空欄［カ］：標準偏差が分散より解釈しやすい最大の理由（単位の特徴）', opts: ['元のデータと同じ', '元のデータの2乗の', '必ずパーセントの', '単位が完全に消える'], ans: 0, hint: '分散は「万円²」だが、√をとると「万円」に戻るよ！', exp: '標準偏差は2乗を√で戻すため、<strong>元のデータと同じ</strong>単位で散らばりを比べられます。' }
                ]
            }
        ],
        redPenCases: [
            {
                id: 'tax-rp1', tab: '答案1：箱ひげ図「広い＝多い」誤読', student: '💰 成金タヌキ社長の答案',
                intro: '箱ひげ図のひげの長さとデータ個数を混同している！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '箱ひげ図の右ひげ（Q3〜最大値）が左ひげより3倍も長く伸びているわい。', isWrong: false },
                    { text: '線の長さに比例するので、右ひげ区間にはデータが3倍多く詰まっているわい！', isWrong: true },
                    { text: '実際には4区間とも約25%ずつで、右ひげは値がまばらに広がっているだけだわい。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 箱ひげ図4区間の鉄則で論破せよ！',
                tsukkomiOpts: [
                    '箱ひげ図の4区間はデータ数が均等(約25%ずつ)！長い区間は密度が薄いだけ！',
                    '右ひげには全データの75%が集まるので確かに3倍以上入っている！',
                    '箱ひげ図からデータ個数の割合は一切読み取ることができない！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'boxplot_read', name: '箱ひげ図25%区間ミス病', tip: '各区間は均等に約25%！長い＝密度が薄い！' },
                exp: 'ひげや箱が長いほど「値が広範囲にまばらに散らばっている」だけで、データ割合は各<strong>約25%</strong>です。'
            },
            {
                id: 'tax-rp2', tab: '答案2：偏差そのまま平均バグ', student: '🐱 新米査察ねこの答案',
                intro: '散らばりを測ろうとして偏差をそのまま足して大失敗！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '5日間の売上と平均値との差（偏差）をすべて計算したニャ。', isWrong: false },
                    { text: '偏差をそのまま合計して5で割ったら0になり「ばらつきゼロ」と報告したニャ！', isWrong: true },
                    { text: '散らばりを測るには偏差を2乗してから平均（分散）をとる必要があるニャ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 正しい分散の計算手順を教え込め！',
                tsukkomiOpts: [
                    '偏差の和は常に0！符号を消すために偏差を2乗して平均（分散）をとれ！',
                    '偏差を3乗して合計すればプラスとマイナスが必ず消えて正確になる！',
                    '平均値ではなく最大値を引けばいつでも正しい分散になる！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'sd_var', name: '偏差2乗忘れ症候群', tip: '偏差和は常に0！2乗して平均＝分散、√分散＝標準偏差！' },
                exp: '偏差の単純和は常に0になるため、<strong>2乗和の平均（分散）</strong>と平方根（標準偏差）を使います。'
            },
            {
                id: 'tax-rp3', tab: '答案3：箱の中の線＝平均値？', student: '💤 居眠り税務係の答案',
                intro: '箱ひげ図の記号の意味を丸々勘違いしている！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '共通テストの箱ひげ図を読み取って査察レポートを作成したニャ。', isWrong: false },
                    { text: '箱の中の太い区切り線を「平均値」と読み、×印を「外れ値」と解釈したニャ！', isWrong: true },
                    { text: '正しくは区切り線が中央値(Q2)、×印などが平均値（凡例要確認）だニャ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 箱ひげ図の5数要約を正しく指摘せよ！',
                tsukkomiOpts: [
                    '箱の中の線は中央値(Q2)！箱の両端はQ1とQ3で、平均値は別の印(×等)だ！',
                    '箱の中の線は最頻値、ひげの両端がQ1とQ3を表している！',
                    '箱ひげ図では平均値と中央値は必ず同じ位置に描かれる決まりだ！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'rep_val', name: '中央値⇔平均値とりちがえ症', tip: '箱の中の線＝中央値(Q2)！平均値は×や＋で別記！' },
                exp: '箱の中の区切り線は常に<strong>中央値（Q2）</strong>。平均値は凡例に従い × 等で別記されます。'
            }
        ],
        generateSpeedQ: () => {
            const pool = [
                { tag: '代表値', text: '外れ値の影響を最も受けやすい代表値は？', o: ['平均値', '中央値', '最頻値', '第1四分位数'], a: 0 },
                { tag: '箱ひげ図', text: '箱ひげ図の箱の中（Q1〜Q3）に含まれる割合は約何%？', o: ['50%', '25%', '75%', '10%'], a: 0 },
                { tag: 'IQR', text: 'Q3=80, Q1=50 のとき四分位範囲(IQR)は？', o: ['30', '130', '65', '15'], a: 0 },
                { tag: '標準偏差', text: '分散が 25 のとき標準偏差はいくつ？', o: ['5', '12.5', '625', '25'], a: 0 },
                { tag: '偏差', text: 'データの偏差(x - 平均)を全部足すと必ずいくつ？', o: ['0', '1', '分散と同じ', '平均と同じ'], a: 0 },
                { tag: '中央値', text: '5人(10, 12, 15, 20, 100)の中央値は？', o: ['15', '31.4', '12', '20'], a: 0 },
                { tag: '散らばり', text: '分散の平方根をとり元と同じ単位に戻した指標は？', o: ['標準偏差', '四分位範囲', '相関係数', '最頻値'], a: 0 }
            ];
            const p = pool[Math.floor(Math.random() * pool.length)];
            const ansTxt = p.o[p.a];
            const sh = [...p.o].sort(() => Math.random() - 0.5);
            return { tag: p.tag, text: p.text, opts: sh, ans: sh.indexOf(ansTxt) };
        },
        projectorQuestions: [
            { badge: 'LIVE Q1 // 外れ値耐性', q: '1人だけ超高額な外れ値があるとき、最も跳ね上がる代表値は？', choices: ['① 平均値', '② 中央値', '③ 最頻値', '④ 第1四分位数'], ans: 0, exp: '平均値は外れ値に激弱！中央値・最頻値は外れ値に強い！' },
            { badge: 'LIVE Q2 // 箱ひげ図', q: '箱ひげ図の箱の中（Q1〜Q3）には全データの約何％が入る？', choices: ['① 約25％', '② 約50％', '③ 約75％', '④ 約100％'], ans: 1, exp: '4区間に約25%ずつ → 箱の中（Q1〜Q3）は2区間分で約50%！' },
            { badge: 'LIVE Q3 // 四分位範囲', q: '第3四分位数(Q3) − 第1四分位数(Q1) を何という？', choices: ['① 範囲', '② 四分位範囲', '③ 分散', '④ 標準偏差'], ans: 1, exp: '箱の幅＝四分位範囲（IQR）！外れ値に強い散らばり指標！' },
            { badge: 'LIVE Q4 // 標準偏差', q: '分散が 36 のとき、標準偏差はいくつ？', choices: ['① 6', '② 18', '③ 72', '④ 1296'], ans: 0, exp: '標準偏差 ＝ √分散 ＝ √36 ＝ 6！' },
            { badge: 'LIVE Q5 // 偏差の和', q: 'すべてのデータの偏差(値 − 平均)を足し合わせると必ずいくつ？', choices: ['① 0', '② 1', '③ 平均値と同じ', '④ 分散と同じ'], ans: 0, exp: 'プラスとマイナスが打ち消し合って常に0！だから2乗して分散を求める！' }
        ]
    });

    window.appExamSuite = suite;
    const bindBtns = () => {
        document.getElementById('btn-suite-mock')?.addEventListener('click', () => suite.openMock());
        document.getElementById('btn-suite-hub')?.addEventListener('click', () => suite.openHub());
    };
    if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', bindBtns);
    else bindBtns();
})();
