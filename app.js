// ========================================
// バドミントン ダブルス組み合わせアプリ
// 固定ペア対応版
// ========================================

// ========================================
// 1. 初期設定
// ========================================

let players = [];
let courtCount = 1;
let roundNumber = 0;
let history = [];
let undoSnapshots = [];


// ========================================
// 2. 参加者データ作成
// ========================================

function makePlayer(id) {
    return {
        id: id,
        status: "active",
        todayCount: 0,
        restCount: 0,
        lastRestRound: -1,
        pairHistory: {},
        opponentHistory: {},
        lastPair: null,
        lastOpponent: null,
        lastCourt: null
    };
}


// ========================================
// 3. 固定ペア入力欄
// ========================================

const fixedSelectIds = [
    "fixed1a",
    "fixed1b",
    "fixed2a",
    "fixed2b"
];

function refreshFixedPairOptions(reset = false) {

    fixedSelectIds.forEach(id => {

        const select = document.getElementById(id);

        // 入力欄が存在しなくても
        // アプリ全体を停止させない
        if (!select) return;

        const previous = reset ? "" : select.value;

        select.innerHTML = "";

        const none = document.createElement("option");
        none.value = "";
        none.textContent = "指定なし";
        select.appendChild(none);

        players.forEach(p => {

            const option = document.createElement("option");

            option.value = String(p.id);
            option.textContent = p.id + "番";

            select.appendChild(option);
        });

        if (
            previous &&
            players.some(p => String(p.id) === previous)
        ) {
            select.value = previous;
        }
    });
}


// ========================================
// 4. 固定ペアの取得
// ========================================

function readFixedPairs() {

    const pairs = [];
    const used = new Set();

    for (let i = 1; i <= 2; i++) {

        const selectA =
            document.getElementById("fixed" + i + "a");

        const selectB =
            document.getElementById("fixed" + i + "b");

        if (!selectA || !selectB) continue;

        const a = selectA.value;
        const b = selectB.value;

        if (!a && !b) continue;

        if (!a || !b) {

            alert(
                "固定ペア" + i +
                "組目は2人とも指定してください。"
            );

            return null;
        }

        const x = Number(a);
        const y = Number(b);

        if (x === y) {

            alert(
                "同じ参加者を固定ペアに指定できません。"
            );

            return null;
        }

        if (used.has(x) || used.has(y)) {

            alert(
                "同じ参加者を複数の固定ペアに指定できません。"
            );

            return null;
        }

        if (
            !players.some(p => p.id === x) ||
            !players.some(p => p.id === y)
        ) {

            alert("指定された参加者が存在しません。");

            return null;
        }

        used.add(x);
        used.add(y);

        pairs.push([x, y]);
    }

    return pairs;
}


// ========================================
// 5. 参加者生成
// ========================================

function setupPlayers() {

    const input = document.getElementById("playerCount");

    if (!input) return;

    const count = Number(input.value);

    if (
        !Number.isInteger(count) ||
        count < 4 ||
        count > 25
    ) {

        alert("参加人数は4～25人で指定してください。");

        return;
    }

    players = [];

    for (let i = 1; i <= count; i++) {

        players.push(makePlayer(i));
    }

    courtCount = 1;
    roundNumber = 0;
    history = [];
    undoSnapshots = [];

    refreshFixedPairOptions(true);

    renderPlayerStatusList();
    renderPairHistory();
    renderHistory();

    const roundInfo = document.getElementById("roundInfo");
    const courts = document.getElementById("courts");
    const restArea = document.getElementById("restArea");

    if (roundInfo) roundInfo.innerHTML = "";
    if (courts) courts.innerHTML = "";
    if (restArea) restArea.innerHTML = "";
}


// ========================================
// 6. ステータスボタンの色
// ========================================

function getButtonStyle(isActiveStatus) {

    if (isActiveStatus) {

        return 'style="background-color:#ffe0b2;color:#ff7043;"';

    } else {

        return 'style="background-color:#e0f2ff;color:#1976d2;"';
    }
}


// ========================================
// 7. 参加者ステータス表示
// ========================================

function renderPlayerStatusList() {

    const div =
        document.getElementById("playerStatusList");

    if (!div) return;

    div.innerHTML = "";

    players.forEach(p => {

        const row = document.createElement("div");

        row.className = "player-status-item";

        const activeStyle =
            getButtonStyle(p.status === "active");

        const restStyle =
            getButtonStyle(p.status === "rest");

        const leftStyle =
            getButtonStyle(p.status === "left");

        row.innerHTML = `
            ${p.id}番
            （登場 ${p.todayCount}回 /
            休憩 ${p.restCount}回）

            <button ${activeStyle}
                onclick="setStatus(${p.id}, 'active')">
                参加
            </button>

            <button ${restStyle}
                onclick="setStatus(${p.id}, 'rest')">
                休憩
            </button>

            <button ${leftStyle}
                onclick="setStatus(${p.id}, 'left')">
                帰宅
            </button>
        `;

        div.appendChild(row);
    });
}


// ========================================
// 8. ステータス変更
// ========================================

function setStatus(id, newStatus) {

    const p = players.find(x => x.id === id);

    if (!p) return;

    p.status = newStatus;

    renderPlayerStatusList();
    renderPairHistory();
}


// ========================================
// 9. シャッフル
// ========================================

function shuffle(array) {

    for (let i = array.length - 1; i > 0; i--) {

        const j = Math.floor(
            Math.random() * (i + 1)
        );

        [array[i], array[j]] =
            [array[j], array[i]];
    }

    return array;
}


// ========================================
// 10. 試合参加者の選択
// 固定ペアは2人まとめて扱う
// ========================================

function chooseRoundPlayers(
    activePlayers,
    needed,
    fixedPairs
) {

    const activeMap = new Map(
        activePlayers.map(p => [p.id, p])
    );

    const reserved = new Set();
    const units = [];

    fixedPairs.forEach(([a, b]) => {

        if (
            activeMap.has(a) &&
            activeMap.has(b)
        ) {

            units.push([
                activeMap.get(a),
                activeMap.get(b)
            ]);

            reserved.add(a);
            reserved.add(b);
        }
    });

    activePlayers.forEach(p => {

        if (!reserved.has(p.id)) {

            units.push([p]);
        }
    });

    // 必要人数を満たしながら
    // 登場回数が少ない人を優先する

    const dp = Array(needed + 1).fill(null);

    dp[0] = {
        cost: 0,
        indices: []
    };

    units.forEach((unit, idx) => {

        const size = unit.length;

        const cost = unit.reduce((sum, p) => {

            let value = p.todayCount * 100;

            // 前回自動休憩した人を優先
            if (p.lastRestRound === roundNumber) {
                value -= 50;
            }

            return sum + value;

        }, 0) + Math.random() * 0.01;

        for (let n = needed; n >= size; n--) {

            if (!dp[n - size]) continue;

            const candidate =
                dp[n - size].cost + cost;

            if (
                !dp[n] ||
                candidate < dp[n].cost
            ) {

                dp[n] = {
                    cost: candidate,
                    indices: [
                        ...dp[n - size].indices,
                        idx
                    ]
                };
            }
        }
    });

    if (!dp[needed]) return null;

    const selected = new Set(
        dp[needed].indices
    );

    return {

        playing: units
            .filter((_, i) => selected.has(i))
            .flat(),

        resting: units
            .filter((_, i) => !selected.has(i))
            .flat()
    };
}


// ========================================
// 11. ペア最適化
// ========================================

function createOptimizedPairs(
    playersForThisRound,
    fixedPairs = []
) {

    const byId = new Map(
        playersForThisRound.map(p => [p.id, p])
    );

    const fixed = fixedPairs.map(
        ([a, b]) => [
            byId.get(a),
            byId.get(b)
        ]
    );

    const used = new Set(
        fixedPairs.flat()
    );

    const free = playersForThisRound.filter(
        p => !used.has(p.id)
    );

    let bestPairs = null;
    let bestScore = Infinity;

    for (let t = 0; t < 300; t++) {

        const shuffled = shuffle([...free]);

        const candidate = [...fixed];

        let score = 0;

        for (
            let i = 0;
            i < shuffled.length;
            i += 2
        ) {

            const p1 = shuffled[i];
            const p2 = shuffled[i + 1];

            candidate.push([p1, p2]);

            const pairCount =
                p1.pairHistory[p2.id] || 0;

            if (pairCount === 1) {

                score += 10;

            } else if (pairCount === 2) {

                score += 50;

            } else if (pairCount >= 3) {

                score += 200;
            }

            // 連続ペアを避ける
            if (
                p1.lastPair === p2.id ||
                p2.lastPair === p1.id
            ) {

                score += 1000;
            }
        }

        if (score < bestScore) {

            bestScore = score;
            bestPairs = candidate;
        }
    }

    return bestPairs;
}


// ========================================
// 12. コート最適化
// ========================================

function assignOptimizedCourts(pairs) {

    let bestCourts = null;
    let bestScore = Infinity;

    for (let t = 0; t < 300; t++) {

        const shuffled = shuffle([...pairs]);

        const courts = [];
        let score = 0;

        for (let i = 0; i < courtCount; i++) {

            const A = shuffled[i * 2];
            const B = shuffled[i * 2 + 1];

            const courtNumber = i + 1;

            // 同じコートの連続を避ける
            [...A, ...B].forEach(p => {

                if (p.lastCourt === courtNumber) {

                    score += 20;
                }
            });

            // 同じ対戦相手を避ける
            A.forEach(a => {

                B.forEach(b => {

                    score +=
                        (a.opponentHistory[b.id] || 0) * 5;

                    if (
                        a.lastOpponent === b.id ||
                        b.lastOpponent === a.id
                    ) {

                        score += 30;
                    }
                });
            });

            courts.push({
                A: A,
                B: B
            });
        }

        if (score < bestScore) {

            bestScore = score;
            bestCourts = courts;
        }
    }

    return bestCourts;
}


// ========================================
// 13. 対戦カード生成
// ========================================

function generateMatches() {

    if (players.length === 0) {

        alert("先に参加者を生成してください。");

        return;
    }

    const fixedPairs = readFixedPairs();

    if (fixedPairs === null) return;

    const activePlayers = players.filter(
        p => p.status === "active"
    );

    const newCourtCount =
        activePlayers.length >= 12 ? 3 :
        activePlayers.length >= 8 ? 2 : 1;

    const needed = newCourtCount * 4;

    if (activePlayers.length < needed) {

        alert("参加者が不足しています。");

        return;
    }

    const chosen = chooseRoundPlayers(
        activePlayers,
        needed,
        fixedPairs
    );

    if (!chosen) {

        alert(
            "固定ペアの条件では組み合わせを作れません。"
        );

        return;
    }

    const playingIds = new Set(
        chosen.playing.map(p => p.id)
    );

    const applicableFixedPairs = fixedPairs.filter(
        ([a, b]) =>
            playingIds.has(a) &&
            playingIds.has(b)
    );

    const pairs = createOptimizedPairs(
        chosen.playing,
        applicableFixedPairs
    );

    if (
        !pairs ||
        pairs.length !== needed / 2
    ) {

        alert("組み合わせを作成できませんでした。");

        return;
    }

    // やり直し用の状態保存
    undoSnapshots.push({

        players: JSON.parse(
            JSON.stringify(players)
        ),

        courtCount: courtCount,
        roundNumber: roundNumber
    });

    roundNumber++;
    courtCount = newCourtCount;

    // 自動休憩
    chosen.resting.forEach(p => {

        p.lastRestRound = roundNumber;
        p.restCount++;
    });

    // 登場回数
    chosen.playing.forEach(p => {

        p.todayCount++;
    });

    // ペア履歴
    pairs.forEach(([p1, p2]) => {

        p1.pairHistory[p2.id] =
            (p1.pairHistory[p2.id] || 0) + 1;

        p2.pairHistory[p1.id] =
            (p2.pairHistory[p1.id] || 0) + 1;

        p1.lastPair = p2.id;
        p2.lastPair = p1.id;
    });

    const courts = assignOptimizedCourts(pairs);

    // 対戦履歴
    courts.forEach((c, courtIndex) => {

        c.A.forEach(a => {

            c.B.forEach(b => {

                a.opponentHistory[b.id] =
                    (a.opponentHistory[b.id] || 0) + 1;

                b.opponentHistory[a.id] =
                    (b.opponentHistory[a.id] || 0) + 1;

                a.lastOpponent = b.id;
                b.lastOpponent = a.id;
            });

            a.lastCourt = courtIndex + 1;
        });

        c.B.forEach(b => {

            b.lastCourt = courtIndex + 1;
        });
    });

    history.push(courts);

    renderCurrentRound();
    renderPlayerStatusList();
    renderPairHistory();
    renderHistory();
}


// ========================================
// 14. 最新コート表示
// ========================================

function renderCurrentRound() {

    const info = document.getElementById("roundInfo");
    const div = document.getElementById("courts");

    if (!info || !div) return;

    div.innerHTML = "";

    if (history.length === 0) {

        info.innerHTML = "";

        return;
    }

    const courts = history[history.length - 1];

    info.innerHTML =
        `第${roundNumber}ラリー（コート数：${courts.length}）`;

    courts.forEach((c, idx) => {

        const card = document.createElement("div");

        card.className = "court-card";

        card.innerHTML = `
            コート${idx + 1}<br>
            ペアA：${c.A[0].id}・${c.A[1].id}<br>
            vs<br>
            ペアB：${c.B[0].id}・${c.B[1].id}
        `;

        div.appendChild(card);
    });
}


// ========================================
// 15. ペア履歴表示
// ========================================

function renderPairHistory() {

    const div = document.getElementById("pairHistory");

    if (!div) return;

    div.innerHTML = "<h3>ペア履歴</h3>";

    players.forEach(p => {

        let html = `<div class="pair-history-item">`;

        html += `
            <strong>${p.id}番：</strong>
            登場 ${p.todayCount}回 /
            休憩 ${p.restCount}回<br>
        `;

        html += "ペア：";

        const entries = Object.entries(
            p.pairHistory
        );

        if (entries.length === 0) {

            html += "（まだペアなし）";

        } else {

            html += entries.map(
                ([partnerId, count]) =>
                    `${partnerId}番(${count}回)`
            ).join(", ");
        }

        html += "</div>";

        div.innerHTML += html;
    });
}


// ========================================
// 16. 対戦履歴表示
// ========================================

function renderHistory() {

    const div = document.getElementById("historyList");

    if (!div) return;

    div.innerHTML = "";

    history.forEach((round, idx) => {

        const item = document.createElement("div");

        item.className = "history-item";

        let text = `第${idx + 1}ラリー<br>`;

        round.forEach((c, i) => {

            text += `
                コート${i + 1}：
                ${c.A[0].id}・${c.A[1].id}
                vs
                ${c.B[0].id}・${c.B[1].id}
                <br>
            `;
        });

        item.innerHTML = text;

        div.appendChild(item);
    });
}


// ========================================
// 17. やり直し機能
// ========================================

function undoLastRound() {

    if (
        history.length === 0 ||
        undoSnapshots.length === 0
    ) {

        alert("戻すラリーがありません");

        return;
    }

    history.pop();

    const snapshot = undoSnapshots.pop();

    players = snapshot.players;

    courtCount = snapshot.courtCount;
    roundNumber = snapshot.roundNumber;

    renderPlayerStatusList();
    renderPairHistory();
    renderHistory();
    renderCurrentRound();

    alert("1つ前のラリーに戻しました");
}


// ========================================
// 18. １人追加
// ========================================

function addOnePlayer() {

    const currentCount = players.length;

    if (currentCount >= 25) {

        alert("参加者は最大25人までです");

        return;
    }

    const newId = currentCount + 1;

    players.push(makePlayer(newId));

    const input = document.getElementById("playerCount");

    if (input) {
        input.value = newId;
    }

    refreshFixedPairOptions();

    renderPlayerStatusList();
    renderPairHistory();
    renderHistory();

    alert(
        `参加者を1人追加しました（現在 ${newId}人）`
    );
}


// ========================================
// 19. ボタンのイベント設定
// ========================================

function initializeApp() {

    const initBtn = document.getElementById("initBtn");
    const addOneBtn = document.getElementById("addOneBtn");
    const nextRoundBtn = document.getElementById("nextRoundBtn");
    const undoBtn = document.getElementById("undoBtn");

    if (initBtn) {

        initBtn.addEventListener(
            "click",
            setupPlayers
        );
    }

    if (addOneBtn) {

        addOneBtn.addEventListener(
            "click",
            addOnePlayer
        );
    }

    if (nextRoundBtn) {

        nextRoundBtn.addEventListener(
            "click",
            generateMatches
        );
    }

    if (undoBtn) {

        undoBtn.addEventListener(
            "click",
            undoLastRound
        );
    }

    refreshFixedPairOptions();
}


// ========================================
// 20. アプリ起動
// ========================================

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeApp
    );

} else {

    initializeApp();
}

// ========================================
// 固定ペア解消機能
// ========================================

function clearFixedPair(pairNumber) {

    const selectA =
        document.getElementById("fixed" + pairNumber + "a");

    const selectB =
        document.getElementById("fixed" + pairNumber + "b");

    if (selectA) selectA.value = "";
    if (selectB) selectB.value = "";
}

function initializeClearButtons() {

    const clear1 = document.getElementById("clearFixed1");
    const clear2 = document.getElementById("clearFixed2");

    if (clear1) {
        clear1.addEventListener("click", function() {
            clearFixedPair(1);
        });
    }

    if (clear2) {
        clear2.addEventListener("click", function() {
            clearFixedPair(2);
        });
    }
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeClearButtons
    );
} else {
    initializeClearButtons();
}
