# 像素冒險 · TypeScript 橫向捲軸遊戲

純 TypeScript + HTML5 Canvas 自製的橫向捲軸平台遊戲，零遊戲框架依賴。
支援 **3 種困難度**、**5 個關卡**，可在瀏覽器直接遊玩。

🎮 **線上試玩**：<http://tech.jyyan.info/ts-canvas-platformer/>

## 畫面截圖

桌機（鍵盤操作）：

| 主選單 | 遊玩中 |
|:------:|:------:|
| ![主選單](docs/screenshots/menu.png) | ![遊玩中](docs/screenshots/gameplay.png) |

手機橫向（左搖桿移動、右鈕跳躍，右上暫停/重來）：

| 手機主選單 | 手機遊玩中 |
|:----------:|:----------:|
| ![手機主選單](docs/screenshots/mobile-menu.png) | ![手機遊玩中](docs/screenshots/mobile-gameplay.png) |

## 快速開始

```bash
npm install
npm run dev      # 開發伺服器，會自動開啟瀏覽器
```

打包與預覽：

```bash
npm run build    # 型別檢查 + 產生 dist/
npm run preview  # 預覽打包結果
```

## 部署到 GitHub Pages

本專案是純靜態前端，`vite.config.ts` 已設定 `base: "./"`（相對路徑），
因此放在 `https://<帳號>.github.io/<repo>/` 子路徑也能正常載入，不必改設定。

已內建 GitHub Actions 工作流程（`.github/workflows/deploy.yml`），推上去就自動建置部署：

```bash
# 1. 初始化 git 並推到 GitHub（首次）
git init
git add -A
git commit -m "init: ts canvas platformer"
git branch -M main
git remote add origin https://github.com/<帳號>/<repo>.git
git push -u origin main
```

2. 到 GitHub repo 的 **Settings → Pages → Build and deployment**，
   把 **Source** 設為 **GitHub Actions**（不是 Deploy from a branch）。
3. 之後每次 push 到 `main` 會自動建置並部署，網址在 Actions 部署完成後的
   `github-pages` environment 連結，或 Settings → Pages 頁面。

冒煙測試（無瀏覽器，機器人實玩驗證每關可通關）：

```bash
npx tsx test/smoke.ts
```

手機版驗證（Playwright 以橫向手機 + 觸控載入，檢查虛擬控制與操作）：

```bash
npx playwright install chromium   # 首次需安裝瀏覽器
npm run dev                       # 另開一個終端機
URL=http://localhost:5173/ node test/mobile-check.mjs
```

## 操作

### 鍵盤（桌機）
| 按鍵 | 動作 |
|------|------|
| ← → / A D | 移動 |
| 空白 / ↑ / W | 跳躍（按住可跳更高）|
| P | 暫停 |
| R | 重來本關 |
| Enter | 確認 / 開始 / 進下一關 |
| 1 / 2 / 3 | 主選單直接選困難度 |

### 觸控（手機）
觸控裝置會自動顯示虛擬控制，並建議橫向全螢幕遊玩：

- **左側類比搖桿**：左右移動；上推＝跳躍／選單上移；下推＝選單下移
- **右下主按鈕（同一顆鈕依狀態切換）**：
  - 選單／結算畫面 → 綠色「**開始**」：確認 / 開始 / 進下一關（＝Enter）
  - 遊玩中 → 紅色「**跳**」：跳躍（按住可跳更高）
- **右上 ⏸ / ⟳**：暫停 / 重來（僅遊玩中顯示）
- **右上 ⛶**：切換全螢幕（並嘗試鎖定為橫向，永遠可用）

畫面採等比縮放並置中（letterbox），自動填滿橫向螢幕、維持 5:3 比例；
直向擺放時會提示旋轉手機。

## 困難度

| 項目 | 簡單 | 普通 | 困難 |
|------|------|------|------|
| 起始生命 | 5 | 3 | 1 |
| 受傷無敵時間 | 2.5s | 1.5s | 0.8s |
| 敵人速度 | 0.7× | 1.0× | 1.4× |
| 敵人數量 | 約 6 成 | 全部 | 全部 |
| 檢查點復活 | 有 | 有 | 無 |
| 金幣加命 | 每 50 枚 | 每 100 枚 | 無 |

## 關卡

1. **1-1 綠野平原** — 平地教學
2. **1-2 跳跳高台** — 跳台練習
3. **1-3 敵軍要塞** — 多敵人
4. **1-4 斷崖深谷** — 坑洞精準跳躍
5. **1-5 終焉之城** — 綜合挑戰

## 架構

```
src/
  core/        types、Difficulty 設定
  engine/      Input、Camera、Renderer、Game 主迴圈/狀態機
  physics/     AABB 磚塊碰撞
  entities/    Player、Enemy、Pickups(金幣/檢查點/終點)
  levels/      LevelData(ASCII 地圖)、TileMap(解析)、World(規則)
  ui/          HUD 與各畫面、TouchControls(虛擬搖桿/按鈕)
  main.ts      進入點：等比縮放、全螢幕、觸控偵測
test/          smoke.ts 冒煙測試、mobile-check.mjs 手機版驗證
docs/          設計文件
```

關卡用 ASCII 網格定義（見 `src/levels/LevelData.ts`），要新增關卡只需在
`LEVELS` 陣列加一筆地圖字串即可。圖例：
`#` 地面、`B` 磚、`?` 問號磚、`=` 平台、`o` 金幣、`E` 敵人、
`P` 玩家起點、`C` 檢查點、`F` 終點。
