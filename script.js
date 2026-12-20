const startButton = document.getElementById("start-button");

let playerName = localStorage.getItem("casino_player_name") || "";

let savedMoney = localStorage.getItem("casino_money");
let money = savedMoney === null ? 10000 : Math.max(0, Number(savedMoney));

const REWARD_AMOUNT = 1000;
const REWARD_INTERVAL = 30 * 60 * 1000;

let nextRewardAt = Number(localStorage.getItem("casino_next_reward"));

if (!nextRewardAt || !Number.isFinite(nextRewardAt)) {
    nextRewardAt = Date.now() + REWARD_INTERVAL;
}

function saveData() {
    localStorage.setItem("casino_player_name", playerName);
    localStorage.setItem("casino_money", money);
    localStorage.setItem("casino_next_reward", nextRewardAt);
}

function processRewards() {
    const now = Date.now();

    if (now >= nextRewardAt) {
        const rewards = Math.floor(
            (now - nextRewardAt) / REWARD_INTERVAL
        ) + 1;

        money += rewards * REWARD_AMOUNT;
        nextRewardAt += rewards * REWARD_INTERVAL;

        saveData();
    }
}

function updateRewardTimer() {
    processRewards();

    const timer = document.getElementById("reward-timer");

    if (!timer) return;

    const remaining = Math.max(0, nextRewardAt - Date.now());

    const minutes = Math.floor(remaining / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);

    timer.textContent =
        `次の報酬まで ${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    const moneyDisplay = document.getElementById("money-display");

    if (moneyDisplay) {
        moneyDisplay.textContent = money.toLocaleString() + " COINS";
    }
}

setInterval(updateRewardTimer, 1000);

startButton.addEventListener("click", showNameScreen);

function showNameScreen() {
    const main = document.querySelector("main");

    main.innerHTML = `
        <div class="welcome">
            <h2>PLAYER SETUP</h2>
            <p>プレイヤー名を入力してください</p>
        </div>

        <div class="player-form">
            <input type="text" id="name-input"
                placeholder="プレイヤー名"
                maxlength="12"
                value="${escapeHTML(playerName)}">
            <button id="confirm-name">決定</button>
        </div>
    `;

    document.getElementById("confirm-name").addEventListener("click", () => {
        const name = document.getElementById("name-input").value.trim();

        if (!name) {
            alert("プレイヤー名を入力してください！");
            return;
        }

        playerName = name;
        saveData();
        showGameSelection();
    });
}

function showGameSelection() {
    processRewards();

    const main = document.querySelector("main");

    main.innerHTML = `
        <div class="welcome">
            <h2>GAME SELECT</h2>
            <p>遊びたいゲームを選択してください</p>
        </div>

        <div class="player-info">
            <span>PLAYER : ${escapeHTML(playerName)}</span>
            <span>所持金 : <span id="money-display">${money.toLocaleString()} COINS</span></span>
        </div>

        <div class="reward-info">
            <p>🎁 FREE REWARD</p>
            <p>30分ごとに1,000 COINS獲得！</p>
            <p id="reward-timer">計算中...</p>
        </div>

        <div class="game-list">
            <button class="game-card" data-game="SLOT">🎰<br>SLOT<small>スロット</small></button>
            <button class="game-card" data-game="POKER">🃏<br>POKER<small>ポーカー</small></button>
            <button class="game-card" data-game="CHINCHIRO">🎲<br>CHINCHIRO<small>チンチロ</small></button>
            <button class="game-card" data-game="BLACKJACK">♠<br>BLACKJACK<small>ブラックジャック</small></button>
        </div>

        <button id="back-button">BACK</button>
    `;

    document.querySelectorAll(".game-card").forEach(button => {
        button.addEventListener("click", () => {

            if (button.dataset.game === "SLOT") {
                showSlot();

            } else if (button.dataset.game === "POKER") {
                showPoker();

            } else {
                alert(button.dataset.game + " は現在制作中です！");
            }

        });
    });

    document.getElementById("back-button").addEventListener("click", () => {
        changeScreen(() => location.reload());
    });

    updateRewardTimer();
}

// スロットの絵柄
const symbols = [
    { name: "ネザライト", file: "ネザライト.png", multiplier: 15 },
    { name: "ダイヤモンド", file: "ダイヤモンド.png", multiplier: 10 },
    { name: "不死のトーテム", file: "不死のトーテム.png", multiplier: 8 },
    { name: "エメラルド", file: "エメラルド.png", multiplier: 6 },
    { name: "金インゴット", file: "金.png", multiplier: 4 },
    { name: "石炭", file: "石炭.png", multiplier: 3 },
    { name: "草ブロック", file: "草ブロック.png", multiplier: 2 }
];

function showSlot() {
    const main = document.querySelector("main");

    main.innerHTML = `
        <div class="welcome">
            <h2>SLOT MACHINE</h2>
            <p>3つの絵柄を揃えよう！</p>
        </div>

        <div class="slot-balance">
            所持金：<span id="slot-money">${money.toLocaleString()}</span> COINS
        </div>

        <div class="slot-multipliers">
            ${symbols.map(s => `
                <div class="multiplier-item">
                    <img src="images/${s.file}" alt="${s.name}">
                    <span>${s.name}</span>
                    <strong>×${s.multiplier}</strong>
                </div>
            `).join("")}
        </div>

        <div class="slot-machine">
            ${[0, 1, 2].map(i => `
                <div class="slot-reel">
                    <img id="reel-${i}" src="images/${symbols[6].file}">
                    <button class="stop-button" id="stop-${i}" disabled>STOP</button>
                </div>
            `).join("")}
        </div>

        <div class="slot-controls">
            <input type="number" id="slot-bet"
                min="1" step="1" placeholder="賭け金">
            <button id="slot-start">START</button>
        </div>

        <p id="slot-result">賭け金を入力してSTART！</p>

        <button id="slot-back">ゲーム選択に戻る</button>
    `;

    let results = [null, null, null];
    let intervals = [];
    let spinning = false;
    let stoppedCount = 0;

    const start = document.getElementById("slot-start");
    const betInput = document.getElementById("slot-bet");
    const back = document.getElementById("slot-back");

    start.addEventListener("click", () => {
        processRewards();

        const bet = Number(betInput.value);

        if (!Number.isInteger(bet) || bet <= 0) {
            alert("賭け金を正しく入力してください！");
            return;
        }

        if (!infiniteMode && bet > money) {
            alert("所持金が足りません！");
            return;
        }

        if (!infiniteMode) {
            money -= bet;
            saveData();
        }

        document.getElementById("slot-money").textContent =
            money.toLocaleString();

        results = [null, null, null];
        stoppedCount = 0;
        spinning = true;

        start.disabled = true;
        betInput.disabled = true;
        back.disabled = true;

        document.getElementById("slot-result").textContent =
            "リールを止めてください！";

        for (let i = 0; i < 3; i++) {
            document.getElementById(`stop-${i}`).disabled = false;

            intervals[i] = setInterval(() => {
                const random = Math.floor(Math.random() * symbols.length);
                document.getElementById(`reel-${i}`).src =
                    `images/${symbols[random].file}`;
            }, 100);
        }
    });

    for (let i = 0; i < 3; i++) {
        document.getElementById(`stop-${i}`).addEventListener("click", () => {
            if (!spinning || results[i] !== null) return;

            clearInterval(intervals[i]);

            const random = Math.floor(Math.random() * symbols.length);
            results[i] = symbols[random];

            document.getElementById(`reel-${i}`).src =
                `images/${results[i].file}`;

            document.getElementById(`stop-${i}`).disabled = true;

            stoppedCount++;

            if (stoppedCount === 3) {
                finishSlot(betInput.value);
            }
        });
    }

    function finishSlot(bet) {
        spinning = false;

        const result = document.getElementById("slot-result");

        if (results[0].name === results[1].name &&
            results[1].name === results[2].name) {

            const reward = Number(bet) * results[0].multiplier;

            money += reward;
            saveData();

            result.innerHTML =
                `🎉 JACKPOT！<br>${results[0].name}が3つ揃った！<br>獲得：${reward.toLocaleString()} COINS<br>倍率：×${results[0].multiplier}`;

        } else {
            result.textContent = "ハズレ！";
        }

        document.getElementById("slot-money").textContent =
            money.toLocaleString();

        start.disabled = false;
        betInput.disabled = false;
        back.disabled = false;
    }

    back.addEventListener("click", () => {
        changeScreen(showGameSelection);
    });
}

function escapeHTML(text) {
    return text.replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}
// ==============================
// 管理者モード
// ==============================

const ADMIN_CODE = "003002";

let isAdmin = localStorage.getItem("casino_admin") === "true";
let infiniteMode = localStorage.getItem("casino_infinite") === "true";

// 管理者ボタンを作成
const adminButton = document.createElement("button");
adminButton.innerHTML = "👑 ADMIN";

adminButton.style.position = "fixed";
adminButton.style.bottom = "15px";
adminButton.style.right = "15px";
adminButton.style.zIndex = "9999";

adminButton.style.background = "#111";
adminButton.style.color = "#d4af37";
adminButton.style.border = "1px solid #d4af37";
adminButton.style.borderRadius = "8px";
adminButton.style.padding = "10px 18px";
adminButton.style.fontSize = "14px";
adminButton.style.fontWeight = "bold";
adminButton.style.letterSpacing = "2px";
adminButton.style.cursor = "pointer";
adminButton.style.boxShadow = "0 0 10px rgba(212,175,55,0.25)";

document.body.appendChild(adminButton);

adminButton.addEventListener("click", () => {
    if (isAdmin) {
        showAdminPanel();
    } else {
        showAdminLogin();
    }
});

// 管理者ログイン
function showAdminLogin() {
    const code = prompt("管理者コードを入力してください");

    if (code === null) return;

    if (code === ADMIN_CODE) {
        isAdmin = true;
        localStorage.setItem("casino_admin", "true");

        alert("管理者モードにログインしました！");
        showAdminPanel();
    } else {
        alert("管理者コードが違います。");
    }
}

// 管理者パネル
function showAdminPanel() {
    const panel = document.createElement("div");

    panel.style.position = "fixed";
    panel.style.top = "50%";
    panel.style.left = "50%";
    panel.style.transform = "translate(-50%, -50%)";
    panel.style.width = "min(360px, 85vw)";
    panel.style.maxHeight = "85vh";
    panel.style.overflowY = "auto";
    panel.style.boxSizing = "border-box";
    panel.style.background = "linear-gradient(145deg, #1c1c1c, #080808)";
    panel.style.color = "#d4af37";
    panel.style.padding = "28px";
    panel.style.border = "3px double #d4af37";
    panel.style.borderRadius = "14px";
    panel.style.zIndex = "10000";
    panel.style.textAlign = "center";
    panel.style.boxShadow = "0 0 30px rgba(212,175,55,0.3)";

    panel.innerHTML = `
        <div style="font-size:38px;">♛</div>

        <h2 style="
            color:#d4af37;
            letter-spacing:4px;
            margin:5px 0;
        ">ADMINISTRATION</h2>

        <p style="
            font-size:10px;
            color:#999;
            letter-spacing:3px;
        ">ROYAL CASINO MANAGEMENT</p>

        <hr style="border:0;border-top:1px solid #8a7025;margin:22px 0;">

        <p style="color:#aaa;font-size:12px;letter-spacing:2px;">
            CURRENT BALANCE
        </p>

        <p style="font-size:26px;font-weight:bold;color:#f0d77a;">
            ${money.toLocaleString()} <small>COINS</small>
        </p>

        <input
            id="admin-money"
            type="number"
            min="0"
            placeholder="変更する所持金"
            style="
                width:100%;
                box-sizing:border-box;
                padding:12px;
                background:#080808;
                border:1px solid #b89635;
                border-radius:6px;
                color:#f0d77a;
                text-align:center;
                font-size:16px;
            "
        >

        <br><br>

        <button id="admin-money-button" style="
            width:100%;
            padding:12px;
            background:linear-gradient(135deg,#d4af37,#8a7025);
            color:#111;
            border:0;
            border-radius:6px;
            font-weight:bold;
            cursor:pointer;
        ">所持金を変更</button>

        <hr style="border:0;border-top:1px solid #8a7025;margin:22px 0;">

        <p style="letter-spacing:2px;">INFINITE MODE</p>

        <p style="
            color:${infiniteMode ? "#4ade80" : "#f87171"};
            font-weight:bold;
            font-size:18px;
        ">${infiniteMode ? "● ON" : "● OFF"}</p>

        <button id="admin-infinite-button" style="
            width:100%;
            padding:12px;
            background:#151515;
            color:#d4af37;
            border:1px solid #d4af37;
            border-radius:6px;
            cursor:pointer;
        ">無限プレイ ON / OFF</button>

        <br><br>

        <button id="admin-close" style="
            width:100%;
            padding:11px;
            background:#521919;
            color:#ffaaaa;
            border:1px solid #a33;
            border-radius:6px;
            cursor:pointer;
        ">管理者モード終了</button>

        <br><br>

        <button id="admin-panel-close" style="
            background:transparent;
            color:#aaa;
            border:1px solid #555;
            padding:9px 25px;
            border-radius:5px;
            cursor:pointer;
        ">閉じる</button>
    `;

    document.body.appendChild(panel);

    // 所持金変更
    panel.querySelector("#admin-money-button").onclick = () => {
        const input = panel.querySelector("#admin-money");
        const amount = Number(input.value);

        if (
            input.value === "" ||
            !Number.isSafeInteger(amount) ||
            amount < 0
        ) {
            alert("正しい金額を入力してください。");
            return;
        }

        money = amount;
        saveData();

        alert("所持金を変更しました！");
        panel.remove();
        showAdminPanel();
    };

    // 無限プレイ切り替え
    panel.querySelector("#admin-infinite-button").onclick = () => {
        infiniteMode = !infiniteMode;

        localStorage.setItem(
            "casino_infinite",
            String(infiniteMode)
        );

        panel.remove();
        showAdminPanel();
    };

    // 管理者終了
    panel.querySelector("#admin-close").onclick = () => {
        isAdmin = false;
        infiniteMode = false;

        localStorage.setItem("casino_admin", "false");
        localStorage.setItem("casino_infinite", "false");

        panel.remove();

        alert("管理者モードを終了しました。");
    };

    // パネルを閉じる
    panel.querySelector("#admin-panel-close").onclick = () => {
        panel.remove();
    };
}


// =====================================
// POKER
// =====================================

let pokerDeck = [];
let pokerPlayerHand = [];
let pokerCpuHand = [];
let pokerSelectedCards = [];
let pokerBet = 0;
let pokerFinished = false;

// カードデッキ作成
function createPokerDeck() {
    const suits = ["♠", "♥", "♦", "♣"];

    const ranks = [
        "2", "3", "4", "5", "6", "7",
        "8", "9", "10", "J", "Q", "K", "A"
    ];

    let deck = [];

    suits.forEach(suit => {
        ranks.forEach((rank, index) => {
            deck.push({
                suit: suit,
                rank: rank,
                value: index + 2
            });
        });
    });

    return deck.sort(() => Math.random() - 0.5);
}

// カード表示
function pokerCardHTML(card, index, selectable = false) {
    const color =
        card.suit === "♥" || card.suit === "♦"
            ? "#e53935"
            : "#111";

    return `
        <div class="poker-card"
            data-index="${index}"
            style="
                width:55px;
                height:85px;
                background:#fff;
                border-radius:7px;
                display:flex;
                flex-direction:column;
                justify-content:center;
                align-items:center;
                color:${color};
                font-size:20px;
                font-weight:bold;
                border:2px solid ${selectable ? "#d4af37" : "#aaa"};
                cursor:${selectable ? "pointer" : "default"};
                box-shadow:0 3px 8px #000;
                transform:${selectable && pokerSelectedCards.includes(index) ? "translateY(-12px)" : "none"};
            ">
            <span>${card.rank}</span>
            <span>${card.suit}</span>
        </div>
    `;
}

// ポーカー画面
function showPoker() {
    const main = document.querySelector("main");

    main.innerHTML = `
        <div class="poker-screen">

            <div class="welcome">
                <h2>♛ ROYAL POKER</h2>
                <p>PLAYER VS CPU</p>
            </div>

            <div class="slot-balance">
                所持金：
                <span id="poker-money">${money.toLocaleString()}</span>
                COINS
            </div>

            <div style="margin:25px;">
                <p>賭け金を入力してください</p>
                <input
                    id="poker-bet"
                    type="number"
                    min="1"
                    placeholder="賭け金"
                >
                <button id="poker-start">♛ DEAL ♛</button>
            </div>

            <div style="margin:30px 0;">
                <h3>♠ CPU ♠</h3>
                <div id="poker-cpu-hand"
                    style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
                </div>
            </div>

            <p id="poker-message">賭け金を入力してDEAL！</p>

            <div style="margin:30px 0;">
                <h3>♥ YOU ♥</h3>
                <div id="poker-player-hand"
                    style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
                </div>
            </div>

            <p id="poker-role"></p>

            <button id="poker-exchange" disabled>
                ♦ 選択したカードを交換 ♦
            </button>

            <button id="poker-back">
                ゲーム選択に戻る
            </button>

        </div>
    `;

    document.getElementById("poker-start").onclick = startPoker;
    document.getElementById("poker-exchange").onclick = exchangePoker;

    document.getElementById("poker-back").onclick = () => {
        changeScreen(showGameSelection);
    };
}

// ゲーム開始
function startPoker() {
    const bet = Number(document.getElementById("poker-bet").value);

    if (!Number.isInteger(bet) || bet <= 0) {
        alert("賭け金を正しく入力してください！");
        return;
    }

    if (!infiniteMode && bet > money) {
        alert("所持金が足りません！");
        return;
    }

    pokerBet = bet;
    pokerFinished = false;
    pokerSelectedCards = [];

    if (!infiniteMode) {
        money -= bet;
    }

    saveData();

    pokerDeck = createPokerDeck();

    pokerPlayerHand = pokerDeck.splice(0, 5);
    pokerCpuHand = pokerDeck.splice(0, 5);

    document.getElementById("poker-money").textContent =
        money.toLocaleString();

    document.getElementById("poker-bet").disabled = true;
    document.getElementById("poker-start").disabled = true;

    document.getElementById("poker-message").textContent =
        "交換したいカードを選んでください。";

    renderPokerHands();

    document.getElementById("poker-exchange").disabled = false;
}
// 手札表示
function renderPokerHands() {
    document.getElementById("poker-player-hand").innerHTML =
        pokerPlayerHand.map((card, index) =>
            pokerCardHTML(card, index, true)
        ).join("");

    document.getElementById("poker-cpu-hand").innerHTML =
        pokerCpuHand.map((card, index) => {
            if (pokerFinished) {
                return pokerCardHTML(card, index);
            }

            return `
                <div style="
                    width:55px;
                    height:85px;
                    background:linear-gradient(135deg,#222,#080808);
                    border:2px solid #d4af37;
                    border-radius:7px;
                    display:flex;
                    justify-content:center;
                    align-items:center;
                    color:#d4af37;
                    font-size:25px;
                ">♛</div>
            `;
        }).join("");

    if (!pokerFinished) {
        document.querySelectorAll("#poker-player-hand .poker-card").forEach(card => {
            card.onclick = () => {
                const index = Number(card.dataset.index);

                if (pokerSelectedCards.includes(index)) {
                    pokerSelectedCards =
                        pokerSelectedCards.filter(i => i !== index);
                } else {
                    pokerSelectedCards.push(index);
                }

                renderPokerHands();
            };
        });
    }
}

// CPUの交換判断
function cpuExchange() {
    const groups = {};

    pokerCpuHand.forEach(card => {
        groups[card.rank] = (groups[card.rank] || 0) + 1;
    });

    const keepRanks = Object.keys(groups).filter(rank =>
        groups[rank] >= 2
    );

    pokerCpuHand = pokerCpuHand.filter(card =>
        keepRanks.includes(card.rank)
    );

    while (pokerCpuHand.length < 5) {
        pokerCpuHand.push(pokerDeck.shift());
    }
}

// カード交換
function exchangePoker() {
    if (pokerFinished) return;

    const selected = [...pokerSelectedCards].sort((a, b) => b - a);

    selected.forEach(index => {
        pokerPlayerHand.splice(index, 1);
    });

    while (pokerPlayerHand.length < 5) {
        pokerPlayerHand.push(pokerDeck.shift());
    }

    cpuExchange();

    pokerSelectedCards = [];
    pokerFinished = true;

    renderPokerHands();
    finishPoker();
}

// 役判定
function getPokerRole(hand) {
    const values = hand.map(card => card.value).sort((a, b) => b - a);

    const counts = {};

    hand.forEach(card => {
        counts[card.rank] = (counts[card.rank] || 0) + 1;
    });

    const groups = Object.values(counts).sort((a, b) => b - a);

    const flush = hand.every(card => card.suit === hand[0].suit);

    const straight =
        values.every((value, index) =>
            index === 0 || values[index - 1] - value === 1
        ) ||
        values.join(",") === "14,5,4,3,2";

    const royal =
        flush &&
        values.join(",") === "14,13,12,11,10";

    if (royal) return { rank: 10, name: "ロイヤルストレートフラッシュ", values };
    if (flush && straight) return { rank: 9, name: "ストレートフラッシュ", values };
    if (groups[0] === 4) return { rank: 8, name: "フォーカード", values };
    if (groups[0] === 3 && groups[1] === 2) return { rank: 7, name: "フルハウス", values };
    if (flush) return { rank: 6, name: "フラッシュ", values };
    if (straight) return { rank: 5, name: "ストレート", values };
    if (groups[0] === 3) return { rank: 4, name: "スリーカード", values };
    if (groups[0] === 2 && groups[1] === 2) return { rank: 3, name: "ツーペア", values };
    if (groups[0] === 2) return { rank: 2, name: "ワンペア", values };

    return { rank: 1, name: "ハイカード", values };
}

// 勝敗判定
function finishPoker() {
    const playerRole = getPokerRole(pokerPlayerHand);
    const cpuRole = getPokerRole(pokerCpuHand);

    document.getElementById("poker-role").innerHTML = `
        あなた：${playerRole.name}<br>
        CPU：${cpuRole.name}
    `;

    let message = "";

    if (playerRole.rank > cpuRole.rank) {
        message = "YOU WIN！";
        money += pokerBet * 2;
    } else if (playerRole.rank < cpuRole.rank) {
        message = "YOU LOSE...";
    } else {
        message = "DRAW！";
        money += pokerBet;
    }

    saveData();

    document.getElementById("poker-money").textContent =
        money.toLocaleString();

    document.getElementById("poker-message").textContent = message;

    document.getElementById("poker-exchange").disabled = true;

    const restart = document.createElement("button");
    restart.textContent = "♛ もう一度プレイ ♛";
    restart.id = "poker-restart";

    restart.onclick = () => {
        changeScreen(showPoker);
    };

    document.querySelector(".poker-screen").appendChild(restart);
}


// =====================================
// SOUND
// =====================================

const audioContext = new (window.AudioContext || window.webkitAudioContext)();

function playSound(frequency = 800, duration = 0.08, volume = 0.04) {
    if (audioContext.state === "suspended") {
        audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
}

// ボタンを押したときの音
document.addEventListener("click", function(event) {
    if (event.target.closest("button")) {
        playSound(750, 0.07, 0.035);
    }
});
let isChangingScreen = false;

function changeScreen(callback) {
    if (isChangingScreen) return;

    isChangingScreen = true;

    const main = document.querySelector("main");

    main.classList.remove("screen-fade-in");
    main.classList.add("screen-fade-out");

    setTimeout(() => {
        callback();

        main.classList.remove("screen-fade-out");
        main.classList.add("screen-fade-in");

        setTimeout(() => {
            isChangingScreen = false;
        }, 350);

    }, 250);
}

