/**
 * Liq AI Bot V3.2 — Interactive Neural Network & Decision Forest Visualizer
 * Built from verified on-disk V3.2 model weights (Active S4: Seed 1337 + Seed 2026; Archive: Seed 42)
 * Active 2-Seed Ensemble: 1,887,586 neural parameters + 7,200 LightGBM decision trees (453,600 leaves)
 * Supports live Oracle telemetry (5m_eth / 5m_xrp) + interactive scenario simulation.
 */
(function () {
   "use strict";

   const REAL_SEEDS = {
      ensemble: {
         mult: 2,
         neuralTotal: 1887586,
         tcnTotal: 1416208,
         ppoTotal: 471378,
         trees: 7200,
         leaves: 453600,
         tcnL2: [8.8, 15.05, 14.8, 18.75, 6.8],
         ppoL2: [14.1, 17.65, 25.4, 20.15, 15.85],
         actionW: [0.0565, 0.0515, 0.0615, 0.0485, 0.045, 0.0615, 0.0685, 0.0555],
         topFeats: [
            { name: "atr_pct", gain: 717.8 },
            { name: "htf_ema200_slope", gain: 390.0 },
            { name: "funding_bps", gain: 385.0 }
         ]
      },
      seed42: {
         mult: 1,
         neuralTotal: 943793,
         tcnTotal: 708104,
         ppoTotal: 235689,
         trees: 3600,
         leaves: 226800,
         tcnL2: [8.8, 15.1, 14.7, 18.6, 6.8],
         ppoL2: [14.2, 17.5, 25.7, 20.3, 15.9],
         actionW: [0.076, 0.056, 0.048, 0.063, 0.052, 0.047, 0.053, 0.057],
         topFeats: [
            { name: "atr_pct", gain: 671.8 },
            { name: "htf_ema200_slope", gain: 393.2 },
            { name: "funding_bps", gain: 384.4 }
         ]
      },
      seed1337: {
         mult: 1,
         neuralTotal: 943793,
         tcnTotal: 708104,
         ppoTotal: 235689,
         trees: 3600,
         leaves: 226800,
         tcnL2: [8.8, 15.0, 14.8, 18.8, 6.8],
         ppoL2: [14.1, 17.7, 25.5, 20.1, 15.9],
         actionW: [0.057, 0.041, 0.074, 0.050, 0.052, 0.074, 0.064, 0.050],
         topFeats: [
            { name: "atr_pct", gain: 707.2 },
            { name: "htf_ema200_slope", gain: 397.0 },
            { name: "top_pos_ls_log", gain: 380.7 }
         ]
      },
      seed2026: {
         mult: 1,
         neuralTotal: 943793,
         tcnTotal: 708104,
         ppoTotal: 235689,
         trees: 3600,
         leaves: 226800,
         tcnL2: [8.8, 15.1, 14.8, 18.7, 6.8],
         ppoL2: [14.1, 17.6, 25.3, 20.2, 15.8],
         actionW: [0.056, 0.062, 0.049, 0.047, 0.038, 0.049, 0.073, 0.061],
         topFeats: [
            { name: "atr_pct", gain: 728.4 },
            { name: "funding_bps", gain: 389.6 },
            { name: "top_pos_ls_log", gain: 383.5 }
         ]
      }
   };

   const ACTION_NAMES = ["WAIT", "HALF", "L10x", "L25x", "L50x", "S10x", "S25x", "S50x"];
   const ACTION_ENUM_MAP = {
      WAIT_HOLD: 0,
      CLOSE_OR_HALF: 1,
      LONG10X: 2,
      LONG25X: 3,
      LONG50X: 4,
      SHORT10X: 5,
      SHORT25X: 6,
      SHORT50X: 7
   };

   const COPY = {
      tr: {
         locale: "tr-TR",
         modelLabel: "Model",
         scenarioLabel: "Akış / Senaryo",
         pause: "Durdur",
         play: "Oynat",
         canvasAria: "Liq AI Bot V3.2 2-Seed Ensemble 1.89 milyon nöral parametre ve 7.200 LightGBM karar ağacı etkileşimli görselleştirmesi",
         hintLeft: "Katmanlara tıkla, üzerine gel veya klavyede Sol/Sağ ok tuşlarıyla gez.",
         hintRightDefault: "Gerçek eğitilmiş PyTorch + LightGBM ağırlıkları",
         paramUnit: "param",
         treeUnit: "ağaç",
         leafUnit: "yaprak",
         lgbmTitle: "LightGBM Ormanı",
         lgbmLeafSuffix: "karar yaprağı",
         lgbmPanelTitle: "LightGBM En Yüksek Kazançlı Dallar",
         actionPanelTitle: "Gerçek PPO Aksiyon Ağırlıkları",
         models: {
            ensemble: "2-Seed Ensemble (1.89M + 7.2K Ağaç)",
            seed1337: "Seed 1337 (943.8K + 3.6K · 4/4 Genelci)",
            seed2026: "Seed 2026 (943.8K + 3.6K · Short/Kâr Al)",
            seed42: "Seed 42 (943.8K + 3.6K · S4 Arşiv/Kapalı)"
         },
         scenarios: {
            live_eth: "Canlı Oracle Akışı · ETH/USDT (5M)",
            live_xrp: "Canlı Oracle Akışı · XRP/USDT (5M)",
            neutral: "Simülasyon · Dengeli Bekleyiş (WAIT_HOLD)",
            long25: "Simülasyon · Güçlü LONG 25x (2/2 Oybirliği)",
            short10: "Simülasyon · Likidasyon SHORT 10x (2/2)",
            takehalf: "Simülasyon · Kâr Kilidi CLOSE_OR_HALF (%50)"
         },
         zones: ["GİRDİ", "AŞAMA-1 · LGBM + TCN-GRU-ATTN", "FÜZYON", "AŞAMA-2 · PPO ACTOR-CRITIC", "OY"],
         votesSim: {
            neutral: "0/2 Giriş · Bekle",
            long25: "2/2 Oybirliği · 25x",
            short10: "2/2 Çoğunluk · 10x",
            takehalf: "2/2 %50 Kâr Kilidi"
         },
         liveWaiting: "Canlı veri bekleniyor...",
         liveEdgePrefix: "Canlı Edge",
         livePosPrefix: "Aktif",
         layers: {
            input: {
               stage: "Girdi Tensörü",
               short: "111×32",
               sub: "5M Nedensel",
               shape: "[B, 32, 111] + [9 pos]",
               desc: "1m mikro-yapı, ST/MTR/4h EMA200, 8-bant L2 bookDepth, OI/Liq kümeleri, Funding/LS ve 10-coin spillover."
            },
            lgbm: {
               stage: "Aşama-1 · Karar Ormanı",
               short: "LightGBM",
               sub: "3.6K×2 Ağaç",
               shape: "1,200×3 sınıf · 63 yaprak/ağaç",
               desc: "Tablo uzmanı: volatilite (atr_pct), 4h EMA eğimi, fonlama ve pozisyon L/S kırılımlarıyla 3-sınıf olasılık üretir."
            },
            tcn_conv: {
               stage: "Aşama-1 · TCN-GRU-Attn",
               short: "Conv1D",
               sub: "111→192 (k=3)",
               shape: "Weight [192, 111, 3] + Bias [192]",
               desc: "3-barlık yerel fiyat/likidasyon desenlerini ve ani emir defteri dengesizliklerini yakalar."
            },
            tcn_gru: {
               stage: "Aşama-1 · TCN-GRU-Attn",
               short: "2×GRU",
               sub: "192→192",
               shape: "L0+L1 [576×192]×4 (Ağın %47.1'i)",
               desc: "En yoğun bellek katmanı: 32 barlık (2.6 saat) zaman serisi hafızasını ve kaskad birikimini kodlar."
            },
            tcn_attn: {
               stage: "Aşama-1 · TCN-GRU-Attn",
               short: "4H-Attn",
               sub: "MLP 384→128",
               shape: "QKV [576×192] + Out + MLP [128×384] + Cls/Reg",
               desc: "4-başlıklı öz-dikkat + 3 sınıf + 5 regresyon başlığı (gelecek MFE/MAE/Vol ve safe_25x tahmini)."
            },
            fusion: {
               stage: "Füzyon Köprüsü",
               short: "132+9",
               sub: "AI Meta+Pos",
               shape: "111 Piyasa + 21 AI Meta + 9 Pozisyon",
               desc: "LightGBM + TCN olasılıkları, ai_edge, MFE/MAE, safe_25x ve canlı pozisyon durumunu (ROE/DD/SL) birleştirir."
            },
            ppo_ext: {
               stage: "Aşama-2 · PPO Extractor",
               short: "Seq+Pos",
               sub: "Conv96+GRU96",
               shape: "Conv[96,132,3] + GRU96 + Pos[32,9] + Head[256,224]",
               desc: "32 barlık hibrit diziyi (132 boyut) ve 9 boyutlu pozisyon durumunu 256 boyutlu RL temsiline sıkıştırır."
            },
            ppo_mlp: {
               stage: "Aşama-2 · PPO Actor/Critic",
               short: "Actor/Crit",
               sub: "256→128→64",
               shape: "Policy [128×256, 64×128] + Value [128×256, 64×128]",
               desc: "Üst kol: Politika (Actor) aksiyon seçer; alt kol: Değer (Critic) beklenen risk-düzeltilmiş getiriyi hesaplar."
            },
            actions: {
               stage: "Aşama-2 · Politika Çıkışı",
               short: "8 Aksiyon",
               sub: "ActionNet",
               shape: "Action [8×64] + Value [1×64]",
               desc: "WAIT_HOLD, CLOSE_OR_HALF, LONG 10/25/50x, SHORT 10/25/50x (gerçek eğitim ağırlıklarıyla)."
            },
            consensus: {
               stage: "2-Seed Konsensüs Kapısı",
               short: "2/2 Oy",
               sub: "SL+ISOLATED",
               shape: "Seed1337 ⊕ Seed2026 → Emir",
               desc: "Aktif 2/2 seed aynı yönde uzlaşırsa en muhafazakar kaldıracı seçer, ISOLATED + STOP_MARKET ile icra eder."
            }
         }
      },
      en: {
         locale: "en-US",
         modelLabel: "Model",
         scenarioLabel: "Feed / Scenario",
         pause: "Pause",
         play: "Play",
         canvasAria: "Interactive visualization of Liq AI Bot V3.2 2-Seed Ensemble with 1.89 million neural parameters and 7,200 LightGBM decision trees",
         hintLeft: "Click, hover, or use Left/Right arrow keys on the diagram to inspect layers.",
         hintRightDefault: "Real trained PyTorch + LightGBM weights",
         paramUnit: "params",
         treeUnit: "trees",
         leafUnit: "leaves",
         lgbmTitle: "LightGBM Forest",
         lgbmLeafSuffix: "decision leaves",
         lgbmPanelTitle: "Top LightGBM Split Features",
         actionPanelTitle: "Real PPO Action Weights",
         models: {
            ensemble: "2-Seed Ensemble (1.89M + 7.2K Trees)",
            seed1337: "Seed 1337 (943.8K + 3.6K · 4/4 Generalist)",
            seed2026: "Seed 2026 (943.8K + 3.6K · Short / Take-Profit)",
            seed42: "Seed 42 (943.8K + 3.6K · S4 Archive/Disabled)"
         },
         scenarios: {
            live_eth: "Live Oracle Feed · ETH/USDT (5M)",
            live_xrp: "Live Oracle Feed · XRP/USDT (5M)",
            neutral: "Simulation · Balanced Wait (WAIT_HOLD)",
            long25: "Simulation · Strong LONG 25x (2/2 Unanimous)",
            short10: "Simulation · Cascade SHORT 10x (2/2)",
            takehalf: "Simulation · Profit Lock CLOSE_OR_HALF (50%)"
         },
         zones: ["INPUT", "STAGE-1 · LGBM + TCN-GRU-ATTN", "FUSION", "STAGE-2 · PPO ACTOR-CRITIC", "VOTE"],
         votesSim: {
            neutral: "0/2 Entry · Wait",
            long25: "2/2 Unanimous · 25x",
            short10: "2/2 Majority · 10x",
            takehalf: "2/2 50% Profit Lock"
         },
         liveWaiting: "Awaiting live telemetry...",
         liveEdgePrefix: "Live Edge",
         livePosPrefix: "Active",
         layers: {
            input: {
               stage: "Input Tensor",
               short: "111×32",
               sub: "5M Causal",
               shape: "[B, 32, 111] + [9 pos]",
               desc: "1m microstructure, ST/MTR/4h EMA200, 8-band L2 bookDepth, OI/Liq clusters, Funding/LS & 10-coin spillover."
            },
            lgbm: {
               stage: "Stage-1 · Decision Forest",
               short: "LightGBM",
               sub: "3.6K×2 Trees",
               shape: "1,200×3 classes · 63 leaves/tree",
               desc: "Tabular specialist: splits on volatility (atr_pct), 4h EMA slope, funding, and L/S positioning to score 3 classes."
            },
            tcn_conv: {
               stage: "Stage-1 · TCN-GRU-Attn",
               short: "Conv1D",
               sub: "111→192 (k=3)",
               shape: "Weight [192, 111, 3] + Bias [192]",
               desc: "Extracts 3-bar local price/liquidation impulses and sudden order-book imbalances."
            },
            tcn_gru: {
               stage: "Stage-1 · TCN-GRU-Attn",
               short: "2×GRU",
               sub: "192→192",
               shape: "L0+L1 [576×192]×4 (47.1% of brain)",
               desc: "Heaviest memory core: encodes 32-bar (2.6h) temporal context and liquidation cascade buildup."
            },
            tcn_attn: {
               stage: "Stage-1 · TCN-GRU-Attn",
               short: "4H-Attn",
               sub: "MLP 384→128",
               shape: "QKV [576×192] + Out + MLP [128×384] + Cls/Reg",
               desc: "4-head self-attention + 3-class + 5 regression heads predicting forward MFE/MAE/Vol and safe_25x."
            },
            fusion: {
               stage: "Fusion Bridge",
               short: "132+9",
               sub: "AI Meta+Pos",
               shape: "111 Market + 21 AI Meta + 9 Position",
               desc: "Combines LightGBM + TCN probabilities, ai_edge, MFE/MAE, safe_25x, and live position state (ROE/DD/SL)."
            },
            ppo_ext: {
               stage: "Stage-2 · PPO Extractor",
               short: "Seq+Pos",
               sub: "Conv96+GRU96",
               shape: "Conv[96,132,3] + GRU96 + Pos[32,9] + Head[256,224]",
               desc: "Compresses the 32-bar hybrid sequence (132 dims) and 9-dim live position state into a 256-dim RL latent."
            },
            ppo_mlp: {
               stage: "Stage-2 · PPO Actor/Critic",
               short: "Actor/Crit",
               sub: "256→128→64",
               shape: "Policy [128×256, 64×128] + Value [128×256, 64×128]",
               desc: "Upper branch (Actor) scores actions; lower branch (Critic) estimates risk-adjusted forward value."
            },
            actions: {
               stage: "Stage-2 · Policy Head",
               short: "8 Actions",
               sub: "ActionNet",
               shape: "Action [8×64] + Value [1×64]",
               desc: "WAIT_HOLD, CLOSE_OR_HALF, LONG 10/25/50x, SHORT 10/25/50x scaled by real trained weight magnitudes."
            },
            consensus: {
               stage: "2-Seed Consensus Gate",
               short: "2/2 Vote",
               sub: "SL+ISOLATED",
               shape: "Seed1337 ⊕ Seed2026 → Order",
               desc: "Requires 2/2 directional agreement, picks conservative leverage, and executes ISOLATED + STOP_MARKET."
            }
         }
      }
   };

   const LAYER_GEOM = [
      { id: "input", x: 0.055, y0: 0.16, y1: 0.87, nodes: 11, paramsPerSeed: 0, colorKey: "c1" },
      { id: "lgbm", x: 0.23, y0: 0.10, y1: 0.36, nodes: 6, isForest: true, isTrees: true, paramsPerSeed: 0, colorKey: "c3" },
      { id: "tcn_conv", x: 0.19, y0: 0.44, y1: 0.89, nodes: 8, paramsPerSeed: 64128, l2Src: "tcn", l2Idx: 0, colorKey: "c2" },
      { id: "tcn_gru", x: 0.31, y0: 0.41, y1: 0.90, nodes: 10, paramsPerSeed: 444672, l2Src: "tcn", l2Idx: 1, colorKey: "c2" },
      { id: "tcn_attn", x: 0.425, y0: 0.45, y1: 0.88, nodes: 7, paramsPerSeed: 199304, l2Src: "tcn", l2Idx: 3, colorKey: "c4" },
      { id: "fusion", x: 0.54, y0: 0.16, y1: 0.87, nodes: 9, paramsPerSeed: 0, colorKey: "primary" },
      { id: "ppo_ext", x: 0.66, y0: 0.18, y1: 0.85, nodes: 8, paramsPerSeed: 152800, l2Src: "ppo", l2Idx: 2, colorKey: "c5" },
      { id: "ppo_mlp", x: 0.77, y0: 0.16, y1: 0.85, nodes: 8, paramsPerSeed: 82304, l2Src: "ppo", l2Idx: 3, colorKey: "c6" },
      { id: "actions", x: 0.875, y0: 0.15, y1: 0.86, nodes: 8, paramsPerSeed: 585, l2Src: "ppo", l2Idx: 4, colorKey: "primary" },
      { id: "consensus", x: 0.958, y0: 0.29, y1: 0.73, nodes: 2, colorKey: "success" }
   ];

   const EDGES = [
      ["input", "lgbm"],
      ["input", "tcn_conv"],
      ["tcn_conv", "tcn_gru"],
      ["tcn_gru", "tcn_attn"],
      ["lgbm", "fusion"],
      ["tcn_attn", "fusion"],
      ["fusion", "ppo_ext"],
      ["ppo_ext", "ppo_mlp"],
      ["ppo_mlp", "actions"],
      ["actions", "consensus"]
   ];

   const SIM_SCENARIOS = {
      neutral: { activeAction: 0, colorKey: "muted", inputHot: [1, 4], treeHot: [1], seedNames: ["S1337", "S2026"], seedColors: ["muted", "muted"], seedLabels: ["WAIT", "WAIT"] },
      long25: { activeAction: 3, colorKey: "success", inputHot: [0, 1, 2, 5], treeHot: [2], seedNames: ["S1337", "S2026"], seedColors: ["success", "success"], seedLabels: ["L25x", "L25x"] },
      short10: { activeAction: 5, colorKey: "error", inputHot: [2, 3, 4, 5], treeHot: [0], seedNames: ["S1337", "S2026"], seedColors: ["error", "error"], seedLabels: ["S10x", "S25x"] },
      takehalf: { activeAction: 1, colorKey: "warning", inputHot: [0, 3], treeHot: [1], seedNames: ["S1337", "S2026"], seedColors: ["warning", "warning"], seedLabels: ["HALF", "HALF"] }
   };

   function actionToShort(actStr) {
      const idx = ACTION_ENUM_MAP[String(actStr || "WAIT_HOLD").toUpperCase()];
      return idx !== undefined ? ACTION_NAMES[idx] : "WAIT";
   }

   function actionToColorKey(actStr) {
      const s = String(actStr || "");
      if (s.startsWith("LONG")) return "success";
      if (s.startsWith("SHORT")) return "error";
      if (s === "CLOSE_OR_HALF") return "warning";
      return "muted";
   }

   let activeInstance = null;

   function createVisualizer(container, opts) {
      const lang = opts && opts.lang === "en" ? "en" : "tr";
      const t = COPY[lang];
      const height = 330;

      // Build accessible DOM inside container
      container.replaceChildren();
      container.classList.add("dash-card", "nn-viz-card");

      const toolbar = document.createElement("div");
      toolbar.className = "nn-viz-toolbar";

      const controls = document.createElement("div");
      controls.className = "nn-viz-controls";

      // Model selector
      const modelField = document.createElement("label");
      modelField.className = "nn-viz-field";
      modelField.appendChild(document.createTextNode(t.modelLabel));
      const seedSel = document.createElement("select");
      seedSel.className = "nn-viz-select";
      ["ensemble", "seed1337", "seed2026", "seed42"].forEach((k) => {
         const opt = document.createElement("option");
         opt.value = k;
         opt.textContent = t.models[k];
         seedSel.appendChild(opt);
      });
      modelField.appendChild(seedSel);

      // Scenario / Live feed selector
      const scenField = document.createElement("label");
      scenField.className = "nn-viz-field";
      scenField.appendChild(document.createTextNode(t.scenarioLabel));
      const scenSel = document.createElement("select");
      scenSel.className = "nn-viz-select";
      ["live_eth", "live_xrp", "neutral", "long25", "short10", "takehalf"].forEach((k) => {
         const opt = document.createElement("option");
         opt.value = k;
         opt.textContent = t.scenarios[k];
         scenSel.appendChild(opt);
      });
      scenField.appendChild(scenSel);
      controls.append(modelField, scenField);

      // Right badge + Pause/Play button (no aria-pressed since label changes between Pause/Play)
      const rightBar = document.createElement("div");
      rightBar.className = "nn-viz-right";
      const totBadge = document.createElement("span");
      totBadge.className = "nn-viz-badge";
      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "nn-viz-btn";
      rightBar.append(totBadge, toggleBtn);
      toolbar.append(controls, rightBar);

      // Canvas stage
      const stageWrap = document.createElement("div");
      stageWrap.className = "nn-viz-stage-wrap";
      const canvas = document.createElement("canvas");
      canvas.className = "nn-viz-canvas";
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", t.canvasAria);
      canvas.tabIndex = 0;
      stageWrap.appendChild(canvas);

      // Hint strip
      const hintRow = document.createElement("div");
      hintRow.className = "nn-viz-hint";
      const hintL = document.createElement("span");
      hintL.textContent = t.hintLeft;
      const hintR = document.createElement("span");
      hintR.textContent = t.hintRightDefault;
      hintRow.append(hintL, hintR);

      // 3-panel telemetry inspector
      const inspGrid = document.createElement("div");
      inspGrid.className = "nn-viz-inspector";

      const p1 = document.createElement("div");
      p1.className = "nn-viz-panel";
      p1.setAttribute("aria-live", "polite");
      const p1Head = document.createElement("div");
      p1Head.className = "nn-viz-panel-head";
      const inspStage = document.createElement("span");
      const inspShare = document.createElement("span");
      inspShare.className = "nn-viz-panel-share";
      p1Head.append(inspStage, inspShare);
      const inspTitle = document.createElement("div");
      inspTitle.className = "nn-viz-panel-title";
      const inspDetail = document.createElement("div");
      inspDetail.className = "nn-viz-panel-detail";
      p1.append(p1Head, inspTitle, inspDetail);

      const p2 = document.createElement("div");
      p2.className = "nn-viz-panel";
      const p2Head = document.createElement("div");
      p2Head.className = "nn-viz-panel-head";
      const p2Lbl = document.createElement("span");
      p2Lbl.textContent = t.lgbmPanelTitle;
      const lgbmLeavesLbl = document.createElement("span");
      lgbmLeavesLbl.className = "nn-viz-panel-share";
      p2Head.append(p2Lbl, lgbmLeavesLbl);
      const lgbmBars = document.createElement("div");
      lgbmBars.className = "nn-viz-bars";
      p2.append(p2Head, lgbmBars);

      const p3 = document.createElement("div");
      p3.className = "nn-viz-panel";
      const p3Head = document.createElement("div");
      p3Head.className = "nn-viz-panel-head";
      const p3Lbl = document.createElement("span");
      p3Lbl.textContent = t.actionPanelTitle;
      const voteLbl = document.createElement("span");
      voteLbl.className = "nn-viz-panel-share";
      p3Head.append(p3Lbl, voteLbl);
      const actionGrid = document.createElement("div");
      actionGrid.className = "nn-viz-action-grid";
      p3.append(p3Head, actionGrid);

      inspGrid.append(p1, p2, p3);
      container.append(toolbar, stageWrap, hintRow, inspGrid);

      // Rendering & animation state
      const ctx = canvas.getContext("2d");
      const motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
      let userPaused = Boolean(motionQuery && motionQuery.matches);
      let isSkipped = false;
      let selectedId = "tcn_gru";
      let hoverId = null;
      let width = 820;
      let dpr = Math.min(window.devicePixelRatio || 1, 2);
      let lastTs = 0;
      let rafId = null;
      let liveBots = null;

      const packets = [];
      for (let i = 0; i < 30; i++) {
         packets.push({
            edgeIdx: i % EDGES.length,
            t: (i * 0.137) % 1,
            speed: 0.21 + (i % 5) * 0.042,
            srcFrac: ((i * 37) % 100) / 100,
            dstFrac: ((i * 61) % 100) / 100
         });
      }

      function shouldAnimate() {
         return !userPaused && !isSkipped && !document.hidden;
      }

      function syncPlayButton() {
         toggleBtn.textContent = userPaused ? t.play : t.pause;
      }

      function startLoop() {
         if (shouldAnimate() && !rafId) {
            lastTs = 0;
            rafId = requestAnimationFrame(tick);
         }
      }

      function stopLoop() {
         if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
         }
      }

      function getThemeColors() {
         const isDark = document.documentElement.getAttribute("data-theme") === "dark";
         return {
            isDark,
            fg: isDark ? "#f3f4f6" : "#111827",
            muted: isDark ? "#94a3b8" : "#596780",
            card: isDark ? "#1e293b" : "#ffffff",
            border: isDark ? "#334155" : "#e2e8f0",
            primary: "#fa5b0f",
            success: isDark ? "#34d399" : "#059669",
            warning: isDark ? "#fbbf24" : "#d97706",
            error: isDark ? "#f87171" : "#dc2626",
            c1: isDark ? "#38bdf8" : "#0284c7",
            c2: isDark ? "#818cf8" : "#4f46e5",
            c3: isDark ? "#f59e0b" : "#d97706",
            c4: isDark ? "#c084fc" : "#9333ea",
            c5: isDark ? "#2dd4bf" : "#0d9488",
            c6: isDark ? "#f472b6" : "#db2777"
         };
      }

      function resolveColor(key, th) {
         return th[key] || th.primary;
      }

      function fmtInt(n) {
         return Number(n).toLocaleString(t.locale);
      }

      function getScenarioState() {
         const mode = scenSel.value;
         if (mode === "live_eth" || mode === "live_xrp") {
            const botKey = mode === "live_eth" ? "5m_eth" : "5m_xrp";
            const bot = liveBots && liveBots[botKey];
            if (!bot) {
               return {
                  activeAction: 0,
                  colorKey: "muted",
                  votesText: t.liveWaiting,
                  inputHot: [1, 4],
                  treeHot: [1],
                  seedNames: ["S1337", "S2026"],
                  seedColors: ["muted", "muted"],
                  seedLabels: ["WAIT", "WAIT"],
                  liveSummary: t.hintRightDefault
               };
            }
            const votes = Array.isArray(bot.agent_votes) ? bot.agent_votes : [];
            const byAgent = {};
            votes.forEach((v) => {
               byAgent[String(v.agent || "").toLowerCase()] = v;
            });
            const ordered = votes.length > 0
               ? votes
               : [byAgent.seed1337, byAgent.seed2026].filter(Boolean);
            const seedNames = ordered.length > 0
               ? ordered.map((v) => String(v.agent || "").toUpperCase().replace("SEED", "S"))
               : ["S1337", "S2026"];
            const seedColors = ordered.length > 0
               ? ordered.map((v) => actionToColorKey(v && v.gated_action))
               : ["muted", "muted"];
            const seedLabels = ordered.length > 0
               ? ordered.map((v) => actionToShort(v && v.gated_action))
               : ["WAIT", "WAIT"];

            const selectedSeed = seedSel.value;
            let activeActStr = "WAIT_HOLD";
            if (selectedSeed !== "ensemble" && byAgent[selectedSeed]) {
               activeActStr = byAgent[selectedSeed].gated_action || "WAIT_HOLD";
            } else {
               const sig = String(bot.signal || "WAIT_HOLD").toUpperCase();
               if (sig === "LONG" || sig === "SHORT") {
                  const matched = ordered.find((v) => v && String(v.gated_action || "").startsWith(sig));
                  activeActStr = matched ? matched.gated_action : (sig + "10X");
               } else if (sig === "CLOSE_OR_HALF") {
                  activeActStr = "CLOSE_OR_HALF";
               } else {
                  activeActStr = "WAIT_HOLD";
               }
            }
            const activeIdx = ACTION_ENUM_MAP[activeActStr] !== undefined ? ACTION_ENUM_MAP[activeActStr] : 0;
            const edge = Number(bot.mean_ai_edge || 0);
            const treeHot = edge > 0.15 ? [2] : (edge < -0.15 ? [0] : [1]);
            const inputHot = edge > 0.15 ? [0, 1, 2, 5] : (edge < -0.15 ? [2, 3, 4, 5] : [1, 4]);
            const edgeSign = edge >= 0 ? "+" : "";
            const ap = bot.local_active_position;
            const posBit = ap
               ? " · " + t.livePosPrefix + ": " + ap.side + " " + ap.leverage + "x (Peak " + (Number(ap.peak_roi || 0) * 100).toFixed(1) + "%)"
               : "";
            const votesText = (bot.consensus_label || bot.signal || "WAIT_HOLD") +
               " · Edge " + edgeSign + edge.toFixed(2);
            const liveSummary =
               bot.symbol.replace(":USDT", "") + " · " + t.liveEdgePrefix + ": " + edgeSign + edge.toFixed(3) +
               " · Safe25x: " + Number(bot.mean_safe_25x || 0).toFixed(2) + posBit;

            return {
               activeAction: activeIdx,
               colorKey: actionToColorKey(activeActStr),
               votesText,
               inputHot,
               treeHot,
               seedNames,
               seedColors,
               seedLabels,
               liveSummary
            };
         }

         const sim = SIM_SCENARIOS[mode] || SIM_SCENARIOS.neutral;
         return {
            activeAction: sim.activeAction,
            colorKey: sim.colorKey,
            votesText: t.votesSim[mode] || t.votesSim.neutral,
            inputHot: sim.inputHot,
            treeHot: sim.treeHot,
            seedNames: sim.seedNames,
            seedColors: sim.seedColors,
            seedLabels: sim.seedLabels,
            liveSummary: t.hintRightDefault
         };
      }

      function nodePositions(layer, countOverride) {
         const pts = [];
         const x = layer.x * width;
         const yStart = layer.y0 * height;
         const yEnd = layer.y1 * height;
         const n = countOverride || layer.nodes;
         for (let i = 0; i < n; i++) {
            const frac = n === 1 ? 0.5 : i / (n - 1);
            pts.push({ x, y: yStart + frac * (yEnd - yStart) });
         }
         return pts;
      }

      function updateInspector() {
         const seed = REAL_SEEDS[seedSel.value];
         const scen = getScenarioState();
         const activeId = hoverId || selectedId;
         const geom = LAYER_GEOM.find((l) => l.id === activeId) || LAYER_GEOM[3];
         const meta = t.layers[geom.id];

         totBadge.textContent = fmtInt(seed.neuralTotal) + " " + t.paramUnit + " · " + fmtInt(seed.trees) + " " + t.treeUnit;
         hintR.textContent = scen.liveSummary;
         inspStage.textContent = meta.stage;

         if (geom.isTrees) {
            inspShare.textContent = fmtInt(seed.trees) + " " + t.treeUnit;
            inspTitle.textContent = t.lgbmTitle + " · " + fmtInt(seed.leaves) + " " + t.lgbmLeafSuffix;
            inspDetail.textContent = meta.shape + " — " + meta.desc;
         } else if (geom.paramsPerSeed > 0) {
            const pTot = geom.paramsPerSeed * seed.mult;
            const pct = ((pTot / seed.neuralTotal) * 100).toFixed(1);
            const l2 = geom.l2Src === "tcn" ? seed.tcnL2[geom.l2Idx] : (geom.l2Src === "ppo" ? seed.ppoL2[geom.l2Idx] : null);
            inspShare.textContent = (lang === "tr" ? "%" : "") + pct + (lang === "en" ? "%" : "");
            inspTitle.textContent = meta.short + " · " + fmtInt(pTot) + " " + t.paramUnit + (seed.mult > 1 ? " (" + seed.mult + "×" + fmtInt(geom.paramsPerSeed) + ")" : "");
            inspDetail.textContent = meta.shape + (l2 != null ? " · L2: " + l2.toFixed(1) : "") + " — " + meta.desc;
         } else {
            inspShare.textContent = meta.short;
            inspTitle.textContent = meta.short + " — " + meta.sub;
            inspDetail.textContent = meta.shape + " — " + meta.desc;
         }

         lgbmLeavesLbl.textContent = fmtInt(seed.leaves) + " " + t.leafUnit;
         lgbmBars.replaceChildren();
         const maxG = Math.max(...seed.topFeats.map((f) => f.gain), 1);
         seed.topFeats.forEach((f) => {
            const row = document.createElement("div");
            row.className = "nn-viz-bar-row";
            const nm = document.createElement("span");
            nm.className = "nn-viz-bar-name";
            nm.textContent = f.name;
            const track = document.createElement("div");
            track.className = "nn-viz-bar-track";
            const fill = document.createElement("div");
            fill.className = "nn-viz-bar-fill";
            fill.style.width = Math.round((f.gain / maxG) * 100) + "%";
            track.appendChild(fill);
            const val = document.createElement("span");
            val.className = "nn-viz-bar-val";
            val.textContent = f.gain.toFixed(0) + "k";
            row.append(nm, track, val);
            lgbmBars.appendChild(row);
         });

         voteLbl.textContent = scen.votesText;
         const th = getThemeColors();
         voteLbl.style.color = scen.colorKey === "muted" ? th.muted : resolveColor(scen.colorKey, th);

         actionGrid.replaceChildren();
         seed.actionW.forEach((w, idx) => {
            const cell = document.createElement("div");
            cell.className = "nn-viz-action-cell" + (idx === scen.activeAction ? " is-hot" : "");
            cell.textContent = ACTION_NAMES[idx] + " " + w.toFixed(2);
            actionGrid.appendChild(cell);
         });
      }

      function drawForestVisual(cx, y0, y1, col, isSelected, th, seed, scen) {
         const boxW = Math.max(66, width * 0.118);
         const x0 = cx - boxW / 2;
         const h = y1 - y0;
         ctx.save();
         ctx.fillStyle = th.isDark ? "rgba(245, 158, 11, 0.10)" : "rgba(245, 158, 11, 0.08)";
         ctx.strokeStyle = isSelected ? th.primary : col;
         ctx.lineWidth = isSelected ? 2 : 1.15;
         ctx.beginPath();
         if (typeof ctx.roundRect === "function") ctx.roundRect(x0, y0, boxW, h, 8);
         else ctx.rect(x0, y0, boxW, h);
         ctx.fill();
         ctx.stroke();

         const treeXs = [cx - boxW * 0.28, cx, cx + boxW * 0.28];
         const clsLabels = ["S", "N", "L"];
         treeXs.forEach((tx, ti) => {
            const hot = scen.treeHot.includes(ti);
            const rootY = y0 + 16;
            const midY = y0 + h * 0.48;
            const leafY = y0 + h * 0.78;
            const dx1 = boxW * 0.105;
            const dx2 = boxW * 0.055;

            ctx.strokeStyle = hot ? col : (th.isDark ? "rgba(148,163,184,0.42)" : "rgba(71,85,105,0.42)");
            ctx.lineWidth = hot ? 1.55 : 0.9;
            ctx.beginPath();
            ctx.moveTo(tx, rootY); ctx.lineTo(tx - dx1, midY);
            ctx.moveTo(tx, rootY); ctx.lineTo(tx + dx1, midY);
            ctx.moveTo(tx - dx1, midY); ctx.lineTo(tx - dx1 - dx2, leafY);
            ctx.moveTo(tx - dx1, midY); ctx.lineTo(tx - dx1 + dx2, leafY);
            ctx.moveTo(tx + dx1, midY); ctx.lineTo(tx + dx1 - dx2, leafY);
            ctx.moveTo(tx + dx1, midY); ctx.lineTo(tx + dx1 + dx2, leafY);
            ctx.stroke();

            const nPts = [
               [tx, rootY],
               [tx - dx1, midY], [tx + dx1, midY],
               [tx - dx1 - dx2, leafY], [tx - dx1 + dx2, leafY],
               [tx + dx1 - dx2, leafY], [tx + dx1 + dx2, leafY]
            ];
            nPts.forEach(([px, py], ni) => {
               ctx.beginPath();
               ctx.arc(px, py, ni === 0 ? 3.2 : (ni < 3 ? 2.4 : 2.0), 0, Math.PI * 2);
               ctx.fillStyle = hot ? col : th.muted;
               ctx.fill();
            });

            ctx.fillStyle = hot ? th.fg : th.muted;
            ctx.font = "700 9px ui-monospace, monospace";
            ctx.textAlign = "center";
            ctx.fillText(clsLabels[ti], tx, y1 - 5);
         });

         ctx.fillStyle = th.fg;
         ctx.font = "700 10px Montserrat, system-ui, sans-serif";
         ctx.textAlign = "center";
         ctx.fillText("LightGBM (" + (seed.trees / 1000).toFixed(1) + "K)", cx, y0 - 6);
         ctx.restore();
      }

      function draw() {
         const th = getThemeColors();
         const seed = REAL_SEEDS[seedSel.value];
         const scen = getScenarioState();
         const activeId = hoverId || selectedId;
         const scenColor = scen.colorKey === "muted" ? th.primary : resolveColor(scen.colorKey, th);

         ctx.clearRect(0, 0, width, height);

         // Backdrop stage zones
         const zones = [
            { x0: 0.012, x1: 0.105, lbl: t.zones[0] },
            { x0: 0.128, x1: 0.482, lbl: t.zones[1] },
            { x0: 0.502, x1: 0.578, lbl: t.zones[2] },
            { x0: 0.598, x1: 0.912, lbl: t.zones[3] },
            { x0: 0.922, x1: 0.992, lbl: t.zones[4] }
         ];
         zones.forEach((z) => {
            ctx.fillStyle = th.isDark ? "rgba(255, 255, 255, 0.025)" : "rgba(15, 23, 42, 0.028)";
            ctx.strokeStyle = th.isDark ? "rgba(255, 255, 255, 0.075)" : "rgba(15, 23, 42, 0.09)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            if (typeof ctx.roundRect === "function") ctx.roundRect(z.x0 * width, 6, (z.x1 - z.x0) * width, height - 38, 8);
            else ctx.rect(z.x0 * width, 6, (z.x1 - z.x0) * width, height - 38);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = th.muted;
            ctx.font = "700 9.5px ui-monospace, monospace";
            ctx.textAlign = "center";
            ctx.fillText(z.lbl, ((z.x0 + z.x1) / 2) * width, 20);
         });

         const posMap = {};
         LAYER_GEOM.forEach((l) => {
            const cnt = l.id === "consensus" && Array.isArray(scen.seedNames) ? scen.seedNames.length : null;
            posMap[l.id] = nodePositions(l, cnt);
         });

         // Synaptic connections
         EDGES.forEach(([aId, bId], eIdx) => {
            const lb = LAYER_GEOM.find((l) => l.id === bId);
            const pa = posMap[aId];
            const pb = posMap[bId];
            const isFocus = activeId === aId || activeId === bId;
            const baseAlpha = isFocus ? (th.isDark ? 0.36 : 0.32) : (th.isDark ? 0.13 : 0.11);

            for (let i = 0; i < pa.length; i++) {
               for (let j = 0; j < pb.length; j++) {
                  if ((i + j) % 2 === 1 && !isFocus && pa.length * pb.length > 48) continue;
                  const p1 = pa[i];
                  const p2 = pb[j];
                  let strokeCol = resolveColor(lb.colorKey, th);
                  let alpha = baseAlpha;
                  let lw = isFocus ? 1.1 : 0.65;

                  if (aId === "ppo_mlp" && bId === "actions") {
                     const wMag = seed.actionW[j] || 0.05;
                     alpha = Math.min(0.75, baseAlpha + (wMag - 0.035) * 6.5);
                     if (j === scen.activeAction) {
                        strokeCol = scenColor;
                        alpha = 0.72;
                        lw = 1.5;
                     }
                  } else if (aId === "actions" && bId === "consensus" && i === scen.activeAction) {
                     strokeCol = scen.seedColors[j] === "muted" ? th.muted : resolveColor(scen.seedColors[j], th);
                     alpha = 0.82;
                     lw = 1.7;
                  }

                  ctx.save();
                  ctx.globalAlpha = alpha;
                  ctx.strokeStyle = strokeCol;
                  ctx.lineWidth = lw;
                  ctx.beginPath();
                  const mx = (p1.x + p2.x) * 0.5;
                  ctx.moveTo(p1.x, p1.y);
                  ctx.bezierCurveTo(mx, p1.y, mx, p2.y, p2.x, p2.y);
                  ctx.stroke();
                  ctx.restore();
               }
            }

            // Smooth non-flashing traveling signal packets
            if (!userPaused) {
               packets.forEach((pk) => {
                  if (pk.edgeIdx !== eIdx) return;
                  const ia = Math.min(pa.length - 1, Math.floor(pk.srcFrac * pa.length));
                  const ib = bId === "actions" && pk.srcFrac > 0.45
                     ? scen.activeAction
                     : Math.min(pb.length - 1, Math.floor(pk.dstFrac * pb.length));
                  const p1 = pa[ia];
                  const p2 = pb[ib];
                  const u = 1 - pk.t;
                  const mx = (p1.x + p2.x) * 0.5;
                  const bx = u * u * u * p1.x + 3 * u * u * pk.t * mx + 3 * u * pk.t * pk.t * mx + pk.t * pk.t * pk.t * p2.x;
                  const by = u * u * u * p1.y + 3 * u * u * pk.t * p1.y + 3 * u * pk.t * pk.t * p2.y + pk.t * pk.t * pk.t * p2.y;

                  ctx.save();
                  ctx.beginPath();
                  ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
                  ctx.fillStyle = eIdx >= 7 ? scenColor : resolveColor(lb.colorKey, th);
                  ctx.globalAlpha = 0.88;
                  ctx.fill();
                  ctx.restore();
               });
            }
         });

         // Layer columns, forest & labels
         LAYER_GEOM.forEach((l) => {
            const col = resolveColor(l.colorKey, th);
            const meta = t.layers[l.id];
            const isSel = activeId === l.id;

            if (l.isForest) {
               drawForestVisual(l.x * width, l.y0 * height + 12, l.y1 * height, col, isSel, th, seed, scen);
               return;
            }

            const pts = posMap[l.id];
            if (isSel) {
               ctx.save();
               ctx.strokeStyle = th.primary;
               ctx.lineWidth = 1.4;
               ctx.setLineDash([3, 3]);
               ctx.beginPath();
               if (typeof ctx.roundRect === "function") {
                  ctx.roundRect(l.x * width - 15, l.y0 * height - 11, 30, (l.y1 - l.y0) * height + 22, 12);
               } else {
                  ctx.rect(l.x * width - 15, l.y0 * height - 11, 30, (l.y1 - l.y0) * height + 22);
               }
               ctx.stroke();
               ctx.restore();
            }

            pts.forEach((p, idx) => {
               let r = l.id === "tcn_gru" ? 5.3 : (l.id === "consensus" ? 7.8 : 4.7);
               let fill = col;
               let glow = false;

               if (l.id === "actions") {
                  const w = seed.actionW[idx] || 0.05;
                  r = 3.9 + (w - 0.035) * 56;
                  if (idx === scen.activeAction) {
                     fill = scenColor;
                     glow = true;
                  }
               } else if (l.id === "consensus") {
                  const sk = scen.seedColors[idx] || "muted";
                  fill = sk === "muted" ? th.muted : resolveColor(sk, th);
                  glow = sk !== "muted";
               } else if (l.id === "input" && scen.inputHot.includes(Math.floor(idx / 2))) {
                  glow = true;
               }

               ctx.save();
               if (glow) {
                  ctx.beginPath();
                  ctx.arc(p.x, p.y, r + 4.5, 0, Math.PI * 2);
                  ctx.fillStyle = fill;
                  ctx.globalAlpha = 0.22;
                  ctx.fill();
               }
               ctx.globalAlpha = 1;
               ctx.beginPath();
               ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
               ctx.fillStyle = th.card;
               ctx.fill();
               ctx.lineWidth = glow ? 2.2 : 1.5;
               ctx.strokeStyle = fill;
               ctx.stroke();

               ctx.beginPath();
               ctx.arc(p.x, p.y, Math.max(1.8, r * 0.48), 0, Math.PI * 2);
               ctx.fillStyle = fill;
               ctx.fill();

               if (l.id === "actions") {
                  ctx.fillStyle = idx === scen.activeAction ? th.fg : th.muted;
                  ctx.font = (idx === scen.activeAction ? "700 " : "500 ") + "9.5px ui-monospace, monospace";
                  ctx.textAlign = "right";
                  ctx.fillText(ACTION_NAMES[idx], p.x - r - 4, p.y + 3);
               } else if (l.id === "consensus") {
                  const sNames = scen.seedNames || ["S1337", "S2026"];
                  ctx.fillStyle = th.fg;
                  ctx.font = "700 8.5px ui-monospace, monospace";
                  ctx.textAlign = "center";
                  ctx.fillText(sNames[idx] || "", p.x, p.y - r - 4);
                  ctx.fillStyle = fill;
                  ctx.font = "700 8px ui-monospace, monospace";
                  ctx.fillText(scen.seedLabels[idx] || "WAIT", p.x, p.y + r + 10);
               }
               ctx.restore();
            });

            // Bottom column name & parameter badge
            ctx.save();
            ctx.textAlign = "center";
            ctx.fillStyle = isSel ? th.primary : th.fg;
            ctx.font = "700 10px Montserrat, system-ui, sans-serif";
            ctx.fillText(meta.short, l.x * width, height - 16);
            ctx.fillStyle = th.muted;
            ctx.font = "600 9px ui-monospace, monospace";
            const pTot = l.paramsPerSeed * seed.mult;
            const subTxt = pTot > 0
               ? (pTot >= 1e6
                  ? (pTot / 1e6).toFixed(2) + "M"
                  : pTot >= 1e4
                  ? Math.round(pTot / 1e3) + "K"
                  : pTot >= 1e3
                  ? (pTot / 1e3).toFixed(1) + "K"
                  : String(pTot))
               : meta.sub;
            ctx.fillText(subTxt, l.x * width, height - 4);
            ctx.restore();
         });
      }

      function tick(ts) {
         if (!lastTs) lastTs = ts;
         const dt = Math.min(0.05, (ts - lastTs) / 1000);
         lastTs = ts;
         if (shouldAnimate()) {
            packets.forEach((pk) => {
               pk.t = (pk.t + pk.speed * dt) % 1;
            });
         }
         draw();
         if (shouldAnimate()) {
            rafId = requestAnimationFrame(tick);
         } else {
            rafId = null;
         }
      }

      function resize() {
         width = Math.max(600, Math.floor(stageWrap.clientWidth || 820));
         dpr = Math.min(window.devicePixelRatio || 1, 2);
         canvas.width = Math.floor(width * dpr);
         canvas.height = Math.floor(height * dpr);
         canvas.style.width = width + "px";
         canvas.style.height = height + "px";
         ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
         draw();
      }

      function hitTest(clientX, clientY) {
         const rect = canvas.getBoundingClientRect();
         const mx = clientX - rect.left;
         const my = clientY - rect.top;
         let best = null;
         let bestDist = Infinity;
         for (const l of LAYER_GEOM) {
            const lx = l.x * width;
            const ly0 = l.y0 * height - 14;
            const ly1 = l.y1 * height + 24;
            if (my >= ly0 && my <= ly1) {
               const dx = Math.abs(mx - lx);
               const limit = l.isForest ? Math.max(40, width * 0.068) : 36;
               if (dx < limit && dx < bestDist) {
                  bestDist = dx;
                  best = l.id;
               }
            }
         }
         return best;
      }

      // Pointer & keyboard layer exploration
      canvas.addEventListener("mousemove", (e) => {
         const hit = hitTest(e.clientX, e.clientY);
         if (hit !== hoverId) {
            hoverId = hit;
            updateInspector();
            if (!shouldAnimate()) draw();
         }
      });
      canvas.addEventListener("mouseleave", () => {
         if (hoverId !== null) {
            hoverId = null;
            updateInspector();
            if (!shouldAnimate()) draw();
         }
      });
      canvas.addEventListener("click", (e) => {
         const hit = hitTest(e.clientX, e.clientY);
         if (hit) {
            selectedId = hit;
            updateInspector();
            if (!shouldAnimate()) draw();
         }
      });
      canvas.addEventListener("keydown", (e) => {
         if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            const curIdx = LAYER_GEOM.findIndex((l) => l.id === selectedId);
            const delta = e.key === "ArrowRight" ? 1 : -1;
            const nextIdx = (curIdx + delta + LAYER_GEOM.length) % LAYER_GEOM.length;
            selectedId = LAYER_GEOM[nextIdx].id;
            hoverId = null;
            updateInspector();
            draw();
         }
      });

      seedSel.addEventListener("change", () => {
         updateInspector();
         if (!shouldAnimate()) draw();
      });
      scenSel.addEventListener("change", () => {
         updateInspector();
         if (!shouldAnimate()) draw();
      });

      toggleBtn.addEventListener("click", () => {
         userPaused = !userPaused;
         syncPlayButton();
         if (shouldAnimate()) startLoop();
         else {
            stopLoop();
            draw();
         }
      });

      if (motionQuery && typeof motionQuery.addEventListener === "function") {
         motionQuery.addEventListener("change", (e) => {
            userPaused = e.matches;
            syncPlayButton();
            if (shouldAnimate()) startLoop();
            else {
               stopLoop();
               draw();
            }
         });
      }

      // Efficient off-screen background processing (contentvisibilityautostatechange + IntersectionObserver fallback)
      const supportsContentVisibility = "contentVisibility" in document.documentElement.style;
      if (supportsContentVisibility) {
         container.addEventListener("contentvisibilityautostatechange", (event) => {
            isSkipped = Boolean(event.skipped);
            if (isSkipped) stopLoop();
            else {
               resize();
               startLoop();
            }
         });
      } else if ("IntersectionObserver" in window) {
         const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
               isSkipped = !entry.isIntersecting;
               if (isSkipped) stopLoop();
               else {
                  resize();
                  startLoop();
               }
            });
         }, { rootMargin: "200px" });
         io.observe(container);
      }

      document.addEventListener("visibilitychange", () => {
         if (document.hidden) stopLoop();
         else startLoop();
      });

      // Live dark/light theme sync with keremuysal.com data-theme attribute
      const themeObserver = new MutationObserver(() => {
         updateInspector();
         draw();
      });
      themeObserver.observe(document.documentElement, {
         attributes: true,
         attributeFilter: ["data-theme"]
      });

      window.addEventListener("resize", resize);

      syncPlayButton();
      updateInspector();
      resize();
      startLoop();

      return {
         updateLive(bots) {
            liveBots = bots || null;
            updateInspector();
            if (!shouldAnimate()) draw();
         }
      };
   }

   window.LiqNeuralViz = {
      init(containerId, opts) {
         const el = document.getElementById(containerId);
         if (!el) return null;
         activeInstance = createVisualizer(el, opts || {});
         return activeInstance;
      },
      updateLive(bots) {
         if (activeInstance) activeInstance.updateLive(bots);
      }
   };
})();
