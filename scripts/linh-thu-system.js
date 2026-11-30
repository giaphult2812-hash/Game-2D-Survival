/**
 * Unified Linh Thú System (Single Source of Truth: window.LinhThuData)
 * Combines:
 * 1. Overworld Spawning & Calm Movement (Home, Forest, Lake)
 * 2. 2.5D Battle & Capture Arena (ATK / SP.ATK / STATUS, Evolution Lv.16/32, Max Lv.50)
 * 3. Built-in Linh Thú Dex & 20-Frame Soft-Mesh Preview Studio inside http://localhost:3000/
 */
var wildSpawns = window.wildSpawns || (window.wildSpawns = { home: [], forest: [], lake: [] });
(function () {
  const getRegistry = () => (window.LinhThuData ? window.LinhThuData.LINH_THU_REGISTRY : []);
  const getMovesDb = () => (window.LinhThuData ? window.LinhThuData.MOVES_DB : {});
  const getCatLabels = () => (window.LinhThuData ? window.LinhThuData.CATEGORY_LABELS : {});

  function getSpecies(id) {
    return getRegistry().find((m) => m.id === id) || null;
  }

  function getEvolveTarget(speciesId) {
    if (speciesId === '001_hat_lua') return { to: '002_bong_lua', lv: 16 };
    if (speciesId === '002_bong_lua') return { to: '003_lua_chin', lv: 32 };
    if (speciesId === '004_kien_lua') return { to: '005_kien_canh', lv: 16 };
    if (speciesId === '005_kien_canh') return { to: '006_kien_ba_khoang', lv: 32 };
    if (speciesId === '007_nghe') return { to: '008_suu_nhi', lv: 16 };
    if (speciesId === '008_suu_nhi') return { to: '009_trau_nuoc', lv: 32 };
    return null;
  }

  const imgCache = {};
  const pixelCache = {};
  function buildPixelSprite(im, speciesId, isShiny) {
    const key = `${speciesId}_${isShiny ? 'shiny' : 'norm'}`;
    if (pixelCache[key]) return pixelCache[key];

    const src = isShiny && window.LinhThuData?.getShinyCanvas
      ? window.LinhThuData.getShinyCanvas(im, speciesId)
      : im;

    // 16x16 crisp pixel-art downsample (imageSmoothingEnabled = false!) + 1px dark pixel outline
    const c = document.createElement('canvas');
    c.width = 18; c.height = 18;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 1, 1, 16, 16);

    const sil = document.createElement('canvas');
    sil.width = 18; sil.height = 18;
    const sctx = sil.getContext('2d');
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(c, 0, 0);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = '#0f172a';
    sctx.fillRect(0, 0, 18, 18);

    const out = document.createElement('canvas');
    out.width = 18; out.height = 18;
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = false;
    [[-1,0],[1,0],[0,-1],[0,1]].forEach(([ox, oy]) => octx.drawImage(sil, ox, oy));
    octx.drawImage(c, 0, 0);
    pixelCache[key] = out;
    return out;
  }

  function getSprite(speciesId, isShiny = false) {
    const sp = getSpecies(speciesId);
    if (!sp || !sp.baseImage) return null;
    if (!imgCache[speciesId]) {
      const im = new Image();
      im.onload = () => {
        buildPixelSprite(im, speciesId, false);
        if (window.LinhThuData?.getShinyCanvas) buildPixelSprite(im, speciesId, true);
      };
      im.src = sp.baseImage;
      imgCache[speciesId] = im;
    }
    const im = imgCache[speciesId];
    if (im.complete && im.naturalWidth > 0) {
      return isShiny && window.LinhThuData?.getShinyCanvas
        ? window.LinhThuData.getShinyCanvas(im, speciesId)
        : im;
    }
    return im;
  }

  const STAT_KEYS = ['hp', 'atk', 'def', 'spAtk', 'spDef', 'spd'];
  const STAT_SHORT = { hp: 'HP', atk: 'ATK', def: 'DEF', spAtk: 'SP.ATK', spDef: 'SP.DEF', spd: 'SPD' };

  // 25 Authentic Pokemon Natures (+10% one stat, -10% another stat; 5 neutral)
  const NATURES = [
    { id: 'hardy', name: 'Kiên Định (Hardy)', up: null, down: null },
    { id: 'docile', name: 'Hiền Hòa (Docile)', up: null, down: null },
    { id: 'serious', name: 'Nghiêm Túc (Serious)', up: null, down: null },
    { id: 'bashful', name: 'E Thẹn (Bashful)', up: null, down: null },
    { id: 'quirky', name: 'Kỳ Quặc (Quirky)', up: null, down: null },
    { id: 'lonely', name: 'Cô Độc (Lonely)', up: 'atk', down: 'def' },
    { id: 'brave', name: 'Dũng Cảm (Brave)', up: 'atk', down: 'spd' },
    { id: 'adamant', name: 'Cứng Cỏi (Adamant)', up: 'atk', down: 'spAtk' },
    { id: 'naughty', name: 'Nghịch Ngợm (Naughty)', up: 'atk', down: 'spDef' },
    { id: 'bold', name: 'Táo Bạo (Bold)', up: 'def', down: 'atk' },
    { id: 'relaxed', name: 'Thư Thái (Relaxed)', up: 'def', down: 'spd' },
    { id: 'impish', name: 'Tinh Nghịch (Impish)', up: 'def', down: 'spAtk' },
    { id: 'lax', name: 'Lơ Đễnh (Lax)', up: 'def', down: 'spDef' },
    { id: 'timid', name: 'Nhanh Nhẹn (Timid)', up: 'spd', down: 'atk' },
    { id: 'hasty', name: 'Vội Vã (Hasty)', up: 'spd', down: 'def' },
    { id: 'jolly', name: 'Hoạt Bát (Jolly)', up: 'spd', down: 'spAtk' },
    { id: 'naive', name: 'Ngây Thơ (Naive)', up: 'spd', down: 'spDef' },
    { id: 'modest', name: 'Khiêm Tốn (Modest)', up: 'spAtk', down: 'atk' },
    { id: 'mild', name: 'Ôn Hòa (Mild)', up: 'spAtk', down: 'def' },
    { id: 'quiet', name: 'Trầm Lặng (Quiet)', up: 'spAtk', down: 'spd' },
    { id: 'rash', name: 'Nóng Nảy (Rash)', up: 'spAtk', down: 'spDef' },
    { id: 'calm', name: 'Điềm Tĩnh (Calm)', up: 'spDef', down: 'atk' },
    { id: 'gentle', name: 'Dịu Dàng (Gentle)', up: 'spDef', down: 'def' },
    { id: 'sassy', name: 'Ngạo Nghễ (Sassy)', up: 'spDef', down: 'spd' },
    { id: 'careful', name: 'Cẩn Trọng (Careful)', up: 'spDef', down: 'spAtk' }
  ];

  function rollNature() {
    return NATURES[Math.floor(Math.random() * NATURES.length)].id;
  }

  function getNatureObj(natureId) {
    return NATURES.find((n) => n.id === natureId) || NATURES[0];
  }

  function createZeroEVs() {
    return { hp: 0, atk: 0, def: 0, spAtk: 0, spDef: 0, spd: 0 };
  }

  function getEvYield(speciesId) {
    const sp = getSpecies(speciesId);
    if (!sp || !sp.stats) return { hp: 1 };
    const sorted = [...STAT_KEYS].sort((a, b) => (sp.stats[b] || 0) - (sp.stats[a] || 0));
    if (sp.evolveLevel === 16) return { [sorted[0]]: 1 };
    if (sp.evolveLevel === 32) return { [sorted[0]]: 2 };
    return { [sorted[0]]: 2, [sorted[1]]: 1 };
  }

  function awardEVs(inst, enemySpeciesId) {
    if (!inst) return [];
    if (!inst.evs) inst.evs = createZeroEVs();
    const yieldMap = getEvYield(enemySpeciesId);
    let totalEv = STAT_KEYS.reduce((s, k) => s + (inst.evs[k] || 0), 0);
    const gained = [];
    Object.entries(yieldMap).forEach(([k, amt]) => {
      if (totalEv >= 510) return;
      const roomTotal = 510 - totalEv;
      const roomStat = 252 - (inst.evs[k] || 0);
      const add = Math.max(0, Math.min(amt, roomTotal, roomStat));
      if (add > 0) {
        inst.evs[k] = (inst.evs[k] || 0) + add;
        totalEv += add;
        gained.push(`+${add} ${STAT_SHORT[k]} EV`);
      }
    });
    return gained;
  }

  function expNeededForNextLevel(lv) {
    const l = Math.max(1, Math.min(50, lv));
    return Math.max(15, Math.pow(l + 1, 3) - Math.pow(l, 3));
  }

  function getBaseExpYield(speciesId) {
    const sp = getSpecies(speciesId);
    if (!sp) return 64;
    if (sp.evolveLevel === 16) return 64;
    if (sp.evolveLevel === 32) return 142;
    return 220;
  }

  function rollIVs(variant = 'normal') {
    const ivs = {};
    STAT_KEYS.forEach((k) => { ivs[k] = Math.floor(Math.random() * 32); }); // 0..31
    if (variant === 'shiny') {
      // Shiny privilege: guaranteed >= 3 stats with high IV (24..31)
      const shuffled = [...STAT_KEYS].sort(() => Math.random() - 0.5).slice(0, 3);
      shuffled.forEach((k) => { ivs[k] = 24 + Math.floor(Math.random() * 8); });
    }
    return ivs;
  }

  function getIvSummary(ivs) {
    if (!ivs) return { pct: 50, grade: 'B' };
    const sum = Object.values(ivs).reduce((a, b) => a + b, 0);
    const pct = Math.round((sum / 186) * 100);
    const grade = pct >= 80 ? 'S' : pct >= 65 ? 'A' : pct >= 45 ? 'B' : 'C';
    return { pct, grade };
  }

  // Authentic Pokemon Gen III-IX Stat Formula:
  // HP  = floor(((2 * Base + IV + floor(EV / 4)) * Lv) / 100) + Lv + 10
  // Stat = floor((floor(((2 * Base + IV + floor(EV / 4)) * Lv) / 100) + 5) * Nature)
  function calcStats(speciesId, lv, ivs = null, variant = 'normal', evs = null, natureId = null) {
    const sp = getSpecies(speciesId);
    const b = sp ? sp.stats : { hp: 60, atk: 60, def: 60, spAtk: 60, spDef: 60, spd: 60 };
    const iv = ivs || { hp: 15, atk: 15, def: 15, spAtk: 15, spDef: 15, spd: 15 };
    const ev = evs || createZeroEVs();
    const nat = getNatureObj(natureId);

    const calcOther = (key, base) => {
      const core = Math.floor(((base * 2 + (iv[key] ?? 15) + Math.floor((ev[key] || 0) / 4)) * lv) / 100) + 5;
      const natMod = nat.up === key ? 1.1 : nat.down === key ? 0.9 : 1.0;
      return Math.max(5, Math.floor(core * natMod));
    };

    const maxHp = Math.floor(((b.hp * 2 + (iv.hp ?? 15) + Math.floor((ev.hp || 0) / 4)) * lv) / 100) + lv + 10;
    let atk = calcOther('atk', b.atk);
    let def = calcOther('def', b.def);
    let spAtk = calcOther('spAtk', b.spAtk);
    let spDef = calcOther('spDef', b.spDef);
    const spd = calcOther('spd', b.spd);

    // Shadow privilege (Glass Cannon): +20% ATK & SP.ATK, -15% DEF & SP.DEF
    if (variant === 'shadow') {
      atk = Math.round(atk * 1.2);
      spAtk = Math.round(spAtk * 1.2);
      def = Math.max(5, Math.round(def * 0.85));
      spDef = Math.max(5, Math.round(spDef * 0.85));
    }
    return { maxHp, atk, def, spAtk, spDef, spd };
  }

  function parseBadgeLv(badge) {
    const m = String(badge || '').match(/Lv\.(\d+)/i);
    return m ? Number(m[1]) : 1;
  }

  function getActiveMoves(speciesId, lv) {
    const sp = getSpecies(speciesId);
    const db = getMovesDb();
    if (!sp || !sp.learnset) return [];
    const learned = sp.learnset
      .filter((e) => e.source === 'level' || e.source === 'evolution')
      .filter((e) => parseBadgeLv(e.badge) <= lv)
      .map((e) => db[e.moveId])
      .filter(Boolean);
    return (learned.length ? learned : Object.values(db).slice(0, 4)).slice(-4);
  }

  function createInstance(speciesId, level, variant = 'normal') {
    const v = variant === true ? 'shiny' : (variant || 'normal');
    const ivs = rollIVs(v);
    const evs = createZeroEVs();
    const nature = rollNature();
    const lv = Math.min(50, level);
    const st = calcStats(speciesId, lv, ivs, v, evs, nature);
    return {
      uid: 'lt_' + Math.random().toString(36).slice(2, 8),
      speciesId,
      variant: v,
      isShiny: v === 'shiny',
      ivs,
      evs,
      nature,
      level: lv,
      exp: 0,
      expToNext: expNeededForNextLevel(lv),
      hp: st.maxHp,
      stats: st
    };
  }

  const party = [];
  let activePartyIdx = 0;

  function ensurePartyInitialized() {
    if (party.length === 0 && getSpecies('001_hat_lua')) {
      party.push(createInstance('001_hat_lua', 5));
    }
  }

  // Uses game-core.js's exact `currPlayerGrassTiles.size > 0` (the real swaying 3-layer tall grass / reed bushes!)

  const ENCOUNTER_TABLES = {
    home: [
      { speciesId: '001_hat_lua', minLv: 3, maxLv: 5, weight: 35 },
      { speciesId: '004_kien_lua', minLv: 4, maxLv: 6, weight: 30 },
      { speciesId: '007_nghe', minLv: 4, maxLv: 6, weight: 25 },
      { speciesId: '010_chuon_chuon_kim', minLv: 6, maxLv: 8, weight: 10 }
    ],
    forest: [
      { speciesId: '001_hat_lua', minLv: 5, maxLv: 9, weight: 25 },
      { speciesId: '004_kien_lua', minLv: 6, maxLv: 10, weight: 25 },
      { speciesId: '002_bong_lua', minLv: 16, maxLv: 19, weight: 15 },
      { speciesId: '005_kien_canh', minLv: 16, maxLv: 19, weight: 15 },
      { speciesId: '010_chuon_chuon_kim', minLv: 10, maxLv: 14, weight: 15 },
      { speciesId: '006_kien_ba_khoang', minLv: 32, maxLv: 34, weight: 5 }
    ],
    lake: [
      { speciesId: '007_nghe', minLv: 5, maxLv: 9, weight: 45 },
      { speciesId: '008_suu_nhi', minLv: 16, maxLv: 20, weight: 25 },
      { speciesId: '010_chuon_chuon_kim', minLv: 11, maxLv: 15, weight: 20 },
      { speciesId: '009_trau_nuoc', minLv: 32, maxLv: 34, weight: 10 }
    ]
  };

  function rollWildEncounter(biome) {
    const table = ENCOUNTER_TABLES[biome] || ENCOUNTER_TABLES.home;
    const total = table.reduce((s, e) => s + e.weight, 0);
    let r = Math.random() * total;
    let pick = table[0];
    for (const entry of table) {
      r -= entry.weight;
      if (r <= 0) { pick = entry; break; }
    }
    const level = pick.minLv + Math.floor(Math.random() * (pick.maxLv - pick.minLv + 1));
    // Balanced encounter odds: 2% Shiny, 4% Shadow, 94% Normal
    const roll = Math.random();
    const variant = roll < 0.02 ? 'shiny' : roll < 0.06 ? 'shadow' : 'normal';
    return { id: 'enc_' + Date.now(), speciesId: pick.speciesId, level, variant };
  }

  let inTallGrass = false;
  let lastPlayerPos = null;
  let grassStepAccum = 0;
  let encounterCooldown = 0;
  let battleState = null;
  let uiMounted = false;

  // Embedded Dex Preview state
  let dexPreviewPlayer = null;
  let dexSelectedId = '001_hat_lua';
  let dexFacing = -1;
  let dexPaused = false;
  let dexVariant = 'normal'; // 'normal' | 'shiny' | 'shadow'
  let dexFilter = 'all';
  let dexAnimKey = 'idle';
  let dexRafId = null;
  let dexSampleIvs = null;
  let dexSampleNature = null;
  let dexSampleEvs = null;

  function mountUI() {
    if (uiMounted || !document.body) return;
    uiMounted = true;
    ensurePartyInitialized();

    const hudBtn = document.createElement('button');
    hudBtn.id = 'linhThuHudBtn';
    hudBtn.textContent = `🐾 Linh Thú (${party.length || 1})`;
    hudBtn.style.cssText = 'position:fixed;top:58px;right:16px;z-index:900;background:linear-gradient(135deg,#0f766e,#115e59);color:#ecfdf5;border:1px solid #2dd4bf;padding:7px 12px;border-radius:10px;font-weight:800;font-size:12px;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,0.4)';
    hudBtn.onclick = () => openModalTab('dex');
    document.body.appendChild(hudBtn);

    const modal = document.createElement('div');
    modal.id = 'linhThuModal';
    modal.style.cssText = 'display:none;position:fixed;inset:0;z-index:9999;background:rgba(6,10,18,0.92);backdrop-filter:blur(6px);align-items:center;justify-content:center;padding:12px;font-family:system-ui,sans-serif;color:#f1f5f9';
    modal.innerHTML = `
      <div id="ltModalCard" style="background:#0f172a;border:2px solid #2dd4bf;border-radius:16px;max-width:980px;width:100%;max-height:92vh;display:flex;flex-direction:column;padding:14px;box-shadow:0 20px 50px rgba(0,0,0,0.7)">
        <div id="ltModalHeader" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;flex-shrink:0">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <strong id="ltModalTitle" style="font-size:15px;color:#5eead4">🐾 LINH THÚ &amp; TỪ ĐIỂN</strong>
            <div id="ltTabBar" style="display:flex;gap:6px">
              <button id="ltTabDex" style="background:#0d9488;color:#fff;border:none;border-radius:7px;padding:5px 11px;font-weight:700;font-size:12px;cursor:pointer">📖 Từ Điển &amp; Preview 20-Frame</button>
              <button id="ltTabParty" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:7px;padding:5px 11px;font-weight:700;font-size:12px;cursor:pointer">🎒 Đội Hình</button>
              <button id="ltTabSolo" style="background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;border:1px solid #a78bfa;border-radius:7px;padding:5px 11px;font-weight:800;font-size:12px;cursor:pointer">⚔️ Đấu Solo (Trainer)</button>
            </div>
          </div>
          <button id="ltCloseBtn" style="background:#1e293b;color:#cbd5e1;border:1px solid #475569;border-radius:8px;padding:5px 11px;cursor:pointer;font-weight:700">✖ Đóng</button>
        </div>

        <!-- BATTLE VIEW (70% ARENA / 30% BOTTOM PANEL) -->
        <div id="ltBattleView" style="display:none;flex:1;min-height:0;flex-direction:column;gap:8px">
          <div style="flex:7;min-height:0;position:relative;display:flex">
            <canvas id="ltBattleCanvas" width="960" height="470" style="width:100%;height:100%;object-fit:cover;border-radius:12px;border:1px solid #334155;background:#0b1322;display:block"></canvas>
          </div>
          <div style="flex:3;min-height:155px;display:flex;gap:10px;align-items:stretch">
            <div style="flex:0 0 42%;background:#090e1a;border:2px solid #334155;border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;justify-content:space-between;gap:6px;overflow:hidden">
              <div id="ltLog" style="font-size:13px;line-height:1.45;color:#fde047;font-weight:700;overflow-y:auto;flex:1"></div>
              <div id="ltCatchInfo" style="padding:5px 8px;background:#0f172a;border:1px solid #1e293b;border-radius:7px;font-size:11px;color:#cbd5e1;display:none;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px"></div>
            </div>
            <div id="ltCommandPanel" style="flex:1;background:#111927;border:2px solid #334155;border-radius:12px;padding:8px;display:flex;flex-direction:column;min-width:0;overflow-y:auto"></div>
          </div>
        </div>

        <!-- PARTY VIEW -->
        <div id="ltPartyView" style="display:none;max-height:72vh;overflow-y:auto"></div>

        <!-- UNIFIED DEX & 20-FRAME PREVIEW VIEW -->
        <div id="ltDexView" style="display:none;flex:1;min-height:0;grid-template-columns:220px 1fr 290px;gap:10px;overflow:hidden">
          <div id="ltDexList" style="background:#111927;border:1px solid #24344d;border-radius:10px;padding:6px;overflow-y:auto;max-height:66vh;display:flex;flex-direction:column;gap:5px"></div>
          <div style="background:#111927;border:1px solid #24344d;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
              <div>
                <strong id="ltDexTitle" style="font-size:15px">#001 Hạt Lúa</strong>
                <div id="ltDexStats" style="font-size:11px;color:#94a3b8;margin-top:2px"></div>
              </div>
              <div style="display:flex;gap:5px;align-items:center">
                <button id="ltDexPause" style="background:#1e293b;color:#fff;border:1px solid #334155;border-radius:6px;padding:4px 8px;font-size:11px;cursor:pointer">⏸️</button>
                <button id="ltDexFlip" style="background:#1e293b;color:#fff;border:1px solid #334155;border-radius:6px;padding:4px 8px;font-size:11px;cursor:pointer">↔️</button>
                <button id="ltDexShiny" style="background:#1e293b;color:#fde047;border:1px solid #334155;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer">✨ Shiny</button>
                <button id="ltDexShadow" style="background:#1e293b;color:#c084fc;border:1px solid #334155;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer">🌑 Shadow</button>
                <label style="font-size:11px;color:#cbd5e1;cursor:pointer"><input type="checkbox" id="ltDexMesh" /> 🦴 Lưới</label>
              </div>
            </div>
            <canvas id="ltDexCanvas" width="520" height="360" style="width:100%;height:300px;object-fit:contain;border-radius:8px;border:1px solid #24344d;background:radial-gradient(circle at 50% 60%,#244a38 0%,#0d1c16 80%)"></canvas>
            <div id="ltDexCaption" style="font-size:11.5px;color:#fde047;background:#090e1a;padding:6px 8px;border-radius:6px;border:1px solid #1e293b">01. Đang tải...</div>
            <div id="ltDexTimeline" style="display:grid;grid-template-columns:repeat(10,1fr);gap:3px"></div>
          </div>
          <div style="background:#111927;border:1px solid #24344d;border-radius:10px;padding:10px;overflow-y:auto;max-height:66vh;display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <div style="font-size:11px;color:#94a3b8;font-weight:700">0. BIỂU ĐỒ CHỈ SỐ</div>
              <button id="ltDexRollIv" style="background:#1e293b;color:#fde047;border:1px solid #475569;border-radius:6px;padding:3px 7px;font-size:10.5px;font-weight:700;cursor:pointer">🎲 Roll IV</button>
            </div>
            <div style="background:#0b121e;border:1px solid #1e293b;border-radius:8px;padding:6px;display:flex;flex-direction:column;align-items:center;gap:4px">
              <canvas id="ltRadarCanvas" width="260" height="178" style="width:100%;max-width:260px;height:auto;display:block"></canvas>
              <div id="ltRadarLegend" style="font-size:10px;color:#cbd5e1;display:flex;gap:8px;flex-wrap:wrap;justify-content:center"></div>
            </div>
            <div style="font-size:11px;color:#94a3b8;font-weight:700">1. CƠ BẢN &amp; DI CHUYỂN</div>
            <div id="ltDexLoco" style="display:flex;gap:5px;flex-wrap:wrap"></div>
            <div style="font-size:11px;color:#94a3b8;font-weight:700">2. KHO CHIÊU THỨC</div>
            <div id="ltDexFilters" style="display:flex;gap:4px;flex-wrap:wrap"></div>
            <div id="ltDexSkills" style="display:flex;flex-direction:column;gap:4px"></div>
            <div id="ltDexDesc" style="font-size:11px;color:#94a3b8;min-height:16px;line-height:1.35;flex-shrink:0"></div>
            <div style="font-size:11px;color:#5eead4;font-weight:800;margin-top:4px;border-top:1px solid #24344d;padding-top:6px;flex-shrink:0">3. KHO TEST TẤT CẢ HIỆU ỨNG PVFX</div>
            <div id="ltDexAllPvfx" style="display:flex;flex-direction:column;gap:4px"></div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('ltCloseBtn').onclick = closeModal;
    document.getElementById('ltTabDex').onclick = () => openModalTab('dex');
    document.getElementById('ltTabParty').onclick = () => openModalTab('party');
    document.getElementById('ltTabSolo').onclick = () => startSoloBattle(null, lastKnownMap);
    document.getElementById('ltDexPause').onclick = () => {
      dexPaused = !dexPaused;
      document.getElementById('ltDexPause').textContent = dexPaused ? '▶️' : '⏸️';
    };
    document.getElementById('ltDexFlip').onclick = () => { dexFacing *= -1; };
    document.getElementById('ltDexShiny').onclick = () => {
      dexVariant = dexVariant === 'shiny' ? 'normal' : 'shiny';
      dexSampleIvs = rollIVs(dexVariant);
      dexSampleNature = rollNature();
      dexSampleEvs = createZeroEVs();
      updateDexVariantButtons();
      loadDexMonster(dexSelectedId);
    };
    document.getElementById('ltDexShadow').onclick = () => {
      dexVariant = dexVariant === 'shadow' ? 'normal' : 'shadow';
      dexSampleIvs = rollIVs(dexVariant);
      dexSampleNature = rollNature();
      dexSampleEvs = createZeroEVs();
      updateDexVariantButtons();
      loadDexMonster(dexSelectedId);
    };
    document.getElementById('ltDexRollIv').onclick = () => {
      dexSampleIvs = rollIVs(dexVariant);
      dexSampleNature = rollNature();
      dexSampleEvs = createZeroEVs();
      const sp = getSpecies(dexSelectedId);
      if (sp) drawStatRadarChart(sp, dexSampleIvs, dexVariant, dexSampleNature, dexSampleEvs);
    };
  }

  function updateDexVariantButtons() {
    const sh = document.getElementById('ltDexShiny');
    const sw = document.getElementById('ltDexShadow');
    if (sh) {
      sh.style.background = dexVariant === 'shiny' ? '#eab308' : '#1e293b';
      sh.style.color = dexVariant === 'shiny' ? '#0f172a' : '#fde047';
    }
    if (sw) {
      sw.style.background = dexVariant === 'shadow' ? '#7e22ce' : '#1e293b';
      sw.style.color = dexVariant === 'shadow' ? '#ffffff' : '#c084fc';
    }
  }

  function closeModal() {
    battleState = null;
    encounterCooldown = 2.5; // Brief grace period after leaving battle
    if (dexRafId) { cancelAnimationFrame(dexRafId); dexRafId = null; }
    const modal = document.getElementById('linhThuModal');
    if (modal) modal.style.display = 'none';
  }

  let sidebarCollapsed = false;
  function renderPixelmonSidebar() {
    try {
      ensurePartyInitialized();
      const spMap = (typeof SPECIES !== 'undefined') ? SPECIES : ((window.LinhThuRegistry && window.LinhThuRegistry.SPECIES) || {});
      const elemColors = { 'THẢO': '#22c55e', 'HỎA': '#f97316', 'THỦY': '#38bdf8', 'LÔI': '#facc15', 'ĐẤT': '#eab308' };
      let sb = document.getElementById('pixelmonPartySidebar');
      if (!sb) {
        sb = document.createElement('div');
        sb.id = 'pixelmonPartySidebar';
        sb.style.cssText = 'position:fixed;left:10px;top:50%;transform:translateY(-50%);z-index:250;display:flex;flex-direction:column;gap:5px;pointer-events:auto;font-family:Segoe UI,system-ui,sans-serif;';
        document.body.appendChild(sb);
      }
      let html = `<div style="display:flex;align-items:center;justify-content:space-between;padding:0 2px;">
        <span style="font-size:10px;font-weight:800;color:#94a3b8;letter-spacing:0.4px;">${sidebarCollapsed ? '🐾' : 'ĐỘI HÌNH (' + party.length + '/6)'}</span>
        <button onclick="window.LinhThuSystem.toggleSidebar()" title="Thu gọn / Mở rộng" style="background:rgba(15,23,42,0.85);border:1px solid rgba(148,163,184,0.3);color:#cbd5e1;border-radius:5px;padding:1px 6px;font-size:10px;cursor:pointer;">${sidebarCollapsed ? '▶' : '◀'}</button>
      </div>`;
      for (let i = 0; i < 6; i++) {
        const p = party[i];
        if (p && spMap[p.speciesId]) {
          const sp = spMap[p.speciesId];
          const maxHp = (p.stats && p.stats.maxHp) ? p.stats.maxHp : 50;
          const curHp = Math.max(0, Math.min(maxHp, typeof p.hp === 'number' ? p.hp : maxHp));
          const hpPct = Math.round((curHp / maxHp) * 100);
          const hpColor = hpPct > 50 ? '#22c55e' : (hpPct > 20 ? '#eab308' : '#ef4444');
          const expPct = typeof p.expPct === 'number' ? Math.max(0, Math.min(100, p.expPct)) : ((p.level % 16) * 6);
          const fainted = curHp <= 0;
          const isActive = (i === activePartyIdx && !fainted);
          const elCol = elemColors[sp.element] || '#94a3b8';
          const imgUrl = sp.imgSrc || sp.image || sp.sprite || sp.icon || ('/linh-thu/' + p.speciesId + '/base.png');
          if (sidebarCollapsed) {
            html += `<div onclick="${fainted ? '' : 'window.LinhThuSystem.selectSidebarSlot(' + i + ')'}" title="${sp.name} Lv.${p.level} (${curHp}/${maxHp} HP)" style="width:40px;padding:4px;border-radius:9px;cursor:${fainted ? 'not-allowed' : 'pointer'};background:${isActive ? 'rgba(13,148,136,0.42)' : 'rgba(15,23,42,0.9)'};border:${isActive ? '1.5px solid #2dd4bf' : '1px solid rgba(148,163,184,0.28)'};display:flex;flex-direction:column;align-items:center;gap:3px;">
              <img src="${imgUrl}" style="width:26px;height:26px;object-fit:contain;image-rendering:pixelated;${fainted ? 'filter:grayscale(1);opacity:0.55;' : ''}" />
              <div style="width:100%;height:3px;background:#0f172a;border-radius:99px;overflow:hidden;"><div style="width:${hpPct}%;height:100%;background:${hpColor};"></div></div>
            </div>`;
          } else {
            html += `<div onclick="${fainted ? '' : 'window.LinhThuSystem.selectSidebarSlot(' + i + ')'}" title="${sp.name} (${sp.element || 'THỦY'}) Lv.${p.level} · HP: ${curHp}/${maxHp}" style="width:152px;display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:10px;cursor:${fainted ? 'not-allowed' : 'pointer'};background:${isActive ? 'rgba(13,148,136,0.38)' : 'rgba(15,23,42,0.9)'};border:${isActive ? '1.5px solid #2dd4bf' : '1px solid rgba(148,163,184,0.28)'};box-shadow:${isActive ? '0 0 12px rgba(45,212,191,0.35)' : '0 3px 10px rgba(0,0,0,0.4)'};${fainted ? 'opacity:0.7;' : ''}">
              <img src="${imgUrl}" style="width:32px;height:32px;object-fit:contain;image-rendering:pixelated;flex-shrink:0;${fainted ? 'filter:grayscale(1);' : ''}" />
              <div style="flex:1;min-width:0;">
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:700;color:#f8fafc;">
                  <span style="display:inline-flex;align-items:center;gap:4px;min-width:0;"><i style="width:6px;height:6px;border-radius:50%;background:${elCol};flex-shrink:0;"></i><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${sp.name}</span></span>
                  <span style="color:${fainted ? '#f87171' : '#fde047'};font-size:10px;margin-left:3px;">${fainted ? 'NGẤT' : 'Lv.' + p.level}</span>
                </div>
                <div style="width:100%;height:5px;background:rgba(15,23,42,0.9);border-radius:99px;overflow:hidden;margin-top:3px;">
                  <div style="width:${hpPct}%;height:100%;background:${hpColor};transition:width 0.25s;"></div>
                </div>
                <div style="width:100%;height:2px;background:rgba(15,23,42,0.9);border-radius:99px;overflow:hidden;margin-top:2px;">
                  <div style="width:${expPct}%;height:100%;background:#38bdf8;"></div>
                </div>
              </div>
            </div>`;
          }
        } else if (!sidebarCollapsed) {
          html += `<div style="width:148px;height:20px;border-radius:7px;background:rgba(15,23,42,0.36);border:1px dashed rgba(148,163,184,0.22);display:flex;align-items:center;justify-content:center;font-size:9.5px;color:rgba(148,163,184,0.42);">Trống</div>`;
        }
      }
      sb.innerHTML = html;
    } catch (e) {}
  }

  function openModalTab(tab) {
    mountUI();
    battleState = null;
    const modal = document.getElementById('linhThuModal');
    const card = document.getElementById('ltModalCard');
    modal.style.padding = '12px';
    card.style.cssText = 'background:#0f172a;border:2px solid #2dd4bf;border-radius:16px;max-width:980px;width:100%;max-height:92vh;display:flex;flex-direction:column;padding:14px;box-shadow:0 20px 50px rgba(0,0,0,0.7)';
    document.getElementById('ltTabBar').style.display = 'flex';
    document.getElementById('ltCloseBtn').style.display = 'inline-block';
    document.getElementById('ltBattleView').style.display = 'none';
    document.getElementById('ltPartyView').style.display = tab === 'party' ? 'block' : 'none';
    document.getElementById('ltDexView').style.display = tab === 'dex' ? 'grid' : 'none';
    document.getElementById('ltTabDex').style.background = tab === 'dex' ? '#0d9488' : '#1e293b';
    document.getElementById('ltTabParty').style.background = tab === 'party' ? '#0d9488' : '#1e293b';

    if (tab === 'party') renderPartyList();
    if (tab === 'dex') initDexView();
    modal.style.display = 'flex';
  }

  function renderPartyList() {
    ensurePartyInitialized();
    document.getElementById('ltModalTitle').textContent = `🎒 ĐỘI HÌNH LINH THÚ (${party.length} con • Max Lv.50)`;
    const pv = document.getElementById('ltPartyView');
    pv.innerHTML = party.map((p, idx) => {
      ensureCombatFields(p);
      const sp = getSpecies(p.speciesId);
      if (!sp) return '';
      const moves = getActiveMoves(p.speciesId, p.level).map((m) => m.name).join(', ');
      const ivInfo = getIvSummary(p.ivs);
      const nat = getNatureObj(p.nature);
      const totalEv = STAT_KEYS.reduce((s, k) => s + ((p.evs && p.evs[k]) || 0), 0);
      const expPct = Math.max(0, Math.min(100, Math.round(((p.exp || 0) / Math.max(1, p.expToNext || 1)) * 100)));
      const varBadge = p.variant === 'shiny'
        ? '<span style="color:#fde047;font-size:11px">✨ SHINY</span>'
        : p.variant === 'shadow'
          ? '<span style="color:#c084fc;font-size:11px">🌑 SHADOW</span>'
          : '';
      const natModText = nat.up ? `(+${STAT_SHORT[nat.up]}/-${STAT_SHORT[nat.down]})` : '(Cân bằng)';
      return `
        <div style="display:flex;align-items:center;gap:12px;padding:10px;margin-bottom:8px;background:#1e293b;border:1px solid ${idx === activePartyIdx ? '#2dd4bf' : '#334155'};border-radius:10px">
          <img src="${sp.baseImage}" style="width:50px;height:50px;object-fit:contain;background:#0f172a;border-radius:8px;padding:4px" />
          <div style="flex:1;min-width:0">
            <div style="font-weight:800;font-size:14px;display:flex;align-items:center;gap:6px;flex-wrap:wrap">${sp.dexNumber} ${sp.name} ${varBadge} <span style="color:#fde047">Lv.${p.level}</span> <span style="background:#0f172a;border:1px solid #334155;border-radius:5px;padding:1px 6px;font-size:10.5px;color:#38bdf8">IV ${ivInfo.pct}% [${ivInfo.grade}]</span> <span style="background:#0f172a;border:1px solid #334155;border-radius:5px;padding:1px 6px;font-size:10.5px;color:#a7f3d0">${nat.name} ${natModText}</span> <span style="font-size:10.5px;color:#fbbf24">EV ${totalEv}/510</span></div>
            <div style="font-size:11.5px;color:#94a3b8;margin-top:2px">HP ${p.hp}/${p.stats.maxHp} • ATK ${p.stats.atk} • DEF ${p.stats.def} • SP.ATK ${p.stats.spAtk} • SP.DEF ${p.stats.spDef} • SPD ${p.stats.spd}</div>
            <div style="display:flex;align-items:center;gap:8px;margin-top:4px">
              <div style="flex:1;max-width:180px;height:5px;background:#0f172a;border-radius:3px;overflow:hidden"><div style="width:${expPct}%;height:100%;background:#38bdf8"></div></div>
              <span style="font-size:10px;color:#94a3b8">EXP ${p.exp}/${p.expToNext}</span>
            </div>
            <div style="font-size:11px;color:#5eead4;margin-top:2px">Chiêu: ${moves}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:5px">
            <button onclick="window.LinhThuSystem.setActive(${idx})" style="background:${idx === activePartyIdx ? '#0d9488' : '#334155'};color:#fff;border:none;border-radius:8px;padding:6px 11px;font-weight:700;font-size:12px;cursor:pointer">
              ${idx === activePartyIdx ? '✅ Xuất trận' : 'Chọn'}
            </button>
            <button onclick="window.LinhThuSystem.inspectParty(${idx})" style="background:#172554;color:#93c5fd;border:1px solid #3b82f6;border-radius:8px;padding:5px 10px;font-weight:700;font-size:11px;cursor:pointer">
              📊 Soi Chỉ Số
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  function initDexView() {
    document.getElementById('ltModalTitle').textContent = '📖 TỪ ĐIỂN & PREVIEW 20-FRAME (ĐỒNG BỘ 100%)';
    const tl = document.getElementById('ltDexTimeline');
    if (!tl.hasChildNodes()) {
      for (let i = 0; i < 20; i++) {
        const b = document.createElement('button');
        b.textContent = String(i + 1).padStart(2, '0');
        b.style.cssText = 'background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:4px;padding:3px 0;font-size:10px;cursor:pointer';
        b.onclick = () => {
          dexPaused = true;
          document.getElementById('ltDexPause').textContent = '▶️';
          if (dexPreviewPlayer) dexPreviewPlayer.frame = i;
        };
        tl.appendChild(b);
      }
    }

    const filterEl = document.getElementById('ltDexFilters');
    filterEl.innerHTML = '';
    [['all', 'Tất cả'], ['level', 'Cấp'], ['evolution', 'Tiến hóa'], ['tm', 'Đĩa TM'], ['hidden', 'Ẩn']].forEach(([k, lbl]) => {
      const b = document.createElement('button');
      b.textContent = lbl;
      b.style.cssText = `background:${dexFilter === k ? '#2ec4b6' : '#1e293b'};color:${dexFilter === k ? '#091018' : '#cbd5e1'};border:1px solid #334155;border-radius:5px;padding:3px 7px;font-size:10.5px;font-weight:700;cursor:pointer`;
      b.onclick = () => { dexFilter = k; initDexView(); };
      filterEl.appendChild(b);
    });

    loadDexMonster(dexSelectedId);
    if (!dexRafId) {
      let last = performance.now();
      const step = (now) => {
        const dt = Math.min(50, now - last);
        last = now;
        const dv = document.getElementById('ltDexView');
        if (dv && dv.style.display !== 'none' && dexPreviewPlayer) {
          if (!dexPaused) dexPreviewPlayer.update(dt);
          const c = document.getElementById('ltDexCanvas');
          const ctx = c.getContext('2d');
          ctx.clearRect(0, 0, c.width, c.height);
          dexPreviewPlayer.draw(ctx, c.width, c.height, dexFacing, document.getElementById('ltDexMesh').checked);
          if (window._dexVfxTimer > 0) {
            window._dexVfxTimer = Math.max(0, window._dexVfxTimer - dt / 1000);
            const p = 1 - (window._dexVfxTimer / 0.55);
            if (!window._dexPvfxImg) {
              window._dexPvfxImg = new Image();
              window._dexPvfxImg.src = '/pvfx-foundry-thirteen-spritesheets/legacy/1.0.0/effects/arcane/arcane-orb-projectile/lit/grid/spritesheet.png';
            }
            if (window._dexPvfxImg && window._dexPvfxImg.complete && window._dexPvfxImg.naturalWidth > 0) {
              const cols = 4;
              const fw = Math.floor(window._dexPvfxImg.naturalWidth / cols);
              const fh = window._dexPvfxImg.naturalHeight;
              const fIdx = Math.min(cols - 1, Math.floor(p * cols));
              ctx.save();
              ctx.imageSmoothingEnabled = false;
              ctx.drawImage(window._dexPvfxImg, fIdx * fw, 0, fw, fh, c.width * 0.5 - 48, c.height * 0.55 - 48, 96, 96);
              ctx.restore();
            } else {
              const col = window._dexVfxColor || '#2dd4bf';
              ctx.save();
              ctx.globalAlpha = Math.max(0, 1 - p);
              ctx.strokeStyle = col;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(c.width * 0.5, c.height * 0.55, 16 + p * 54, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
          }
          const def = dexPreviewPlayer.getAnimDef();
          document.getElementById('ltDexCaption').textContent = `${def.label} • ${(def.labels && def.labels[dexPreviewPlayer.frame]) || ''}`;
          Array.from(document.getElementById('ltDexTimeline').children).forEach((btn, idx) => {
            btn.style.background = idx === dexPreviewPlayer.frame ? '#2ec4b6' : '#1e293b';
            btn.style.color = idx === dexPreviewPlayer.frame ? '#091018' : '#cbd5e1';
          });
        }
        dexRafId = requestAnimationFrame(step);
      };
      dexRafId = requestAnimationFrame(step);
    }
  }

  function drawStatRadarChart(sp, ivs, variant, natureId = null, evs = null) {
    const canvas = document.getElementById('ltRadarCanvas');
    const legendEl = document.getElementById('ltRadarLegend');
    if (!canvas || !sp || !sp.stats) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Axes clockwise from top matching Pokemon stat radar chart
    const axes = [
      { key: 'hp', label: 'HP', color: '#f8fafc', angle: -Math.PI / 2 },
      { key: 'atk', label: 'Attack', color: '#f472b6', angle: -Math.PI / 6 },
      { key: 'def', label: 'Defense', color: '#e2e8f0', angle: Math.PI / 6 },
      { key: 'spd', label: 'Speed', color: '#e2e8f0', angle: Math.PI / 2 },
      { key: 'spDef', label: 'Sp. Def', color: '#e2e8f0', angle: (5 * Math.PI) / 6 },
      { key: 'spAtk', label: 'Sp. Atk', color: '#38bdf8', angle: (-5 * Math.PI) / 6 }
    ];

    const cx = W / 2;
    const cy = H / 2 + 2;
    const R = 58;
    const MAX_STAT = 165;

    // 1. Gray hexagon background + inner 50% guide + radial spokes
    ctx.beginPath();
    axes.forEach((ax, i) => {
      const x = cx + Math.cos(ax.angle) * R;
      const y = cy + Math.sin(ax.angle) * R;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(148, 163, 184, 0.30)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Inner 50% hexagon guide
    ctx.beginPath();
    axes.forEach((ax, i) => {
      const x = cx + Math.cos(ax.angle) * (R * 0.5);
      const y = cy + Math.sin(ax.angle) * (R * 0.5);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Radial spokes
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    axes.forEach((ax) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ax.angle) * R, cy + Math.sin(ax.angle) * R);
      ctx.stroke();
    });

    // Species average vs Individual (IV 0..31 + EV/4 + Nature +10%/-10% + Variant)
    const sampleIvs = ivs || rollIVs(variant);
    const sampleEvs = evs || createZeroEVs();
    const nat = getNatureObj(natureId);
    const avgVals = axes.map((ax) => Number(sp.stats[ax.key] || 50));
    const curVals = axes.map((ax) => {
      const base = Number(sp.stats[ax.key] || 50);
      const iv = Number(sampleIvs[ax.key] ?? 15);
      const ev = Number(sampleEvs[ax.key] || 0);
      // Base equivalent: IV 0..31 -> -15..+15.5 around Base, plus floor(EV/4)/2 effort bonus
      let val = base + (iv - 15.5) * 0.65 + Math.floor(ev / 4) * 0.4;
      if (ax.key !== 'hp') {
        if (nat.up === ax.key) val *= 1.1;
        else if (nat.down === ax.key) val *= 0.9;
      }
      if (variant === 'shadow') {
        if (ax.key === 'atk' || ax.key === 'spAtk') val *= 1.20;
        else if (ax.key === 'def' || ax.key === 'spDef') val *= 0.85;
      } else if (variant === 'shiny') {
        val *= 1.03;
      }
      return Math.max(10, Math.round(val));
    });

    const drawPoly = (vals, fill, stroke, lineW) => {
      ctx.beginPath();
      vals.forEach((v, i) => {
        const ratio = Math.min(1, Math.max(0.08, v / MAX_STAT));
        const x = cx + Math.cos(axes[i].angle) * (R * ratio);
        const y = cy + Math.sin(axes[i].angle) * (R * ratio);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineW;
      ctx.stroke();
    };

    // 2. Lighter yellow polygon = Individual rolled stats (IV + EV + Nature + Variant)
    drawPoly(curVals, 'rgba(254, 240, 138, 0.56)', '#fef08a', 1.6);
    // 3. Darker gold polygon = Species average / base stats
    drawPoly(avgVals, 'rgba(245, 158, 11, 0.58)', '#f59e0b', 1.6);

    // 4. Axis labels + values (+ Nature arrow if applicable)
    ctx.font = 'bold 10.5px system-ui, sans-serif';
    axes.forEach((ax, i) => {
      const lx = cx + Math.cos(ax.angle) * (R + 14);
      const ly = cy + Math.sin(ax.angle) * (R + 14);
      const arrow = nat.up === ax.key ? '▲' : nat.down === ax.key ? '▼' : '';
      ctx.fillStyle = ax.color;
      ctx.textBaseline = 'middle';
      if (Math.abs(Math.cos(ax.angle)) < 0.2) {
        ctx.textAlign = 'center';
      } else if (Math.cos(ax.angle) > 0) {
        ctx.textAlign = 'left';
      } else {
        ctx.textAlign = 'right';
      }
      ctx.fillText(ax.label + arrow, lx, ly - 5);
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`${curVals[i]}/${avgVals[i]}`, lx, ly + 6);
      ctx.font = 'bold 10.5px system-ui, sans-serif';
    });

    if (legendEl) {
      const ivInfo = getIvSummary(sampleIvs);
      const modNote = variant === 'shadow' ? ' • 🌑 +20%Công/-15%Thủ' : variant === 'shiny' ? ' • ✨ IV Cao +3%' : '';
      legendEl.innerHTML = `<span style="color:#f59e0b">■ TB Loài</span><span style="color:#fef08a">■ Cá thể (IV ${ivInfo.pct}% [${ivInfo.grade}] • ${nat.name}${modNote})</span>`;
    }
  }

  function loadDexMonster(id) {
    const reg = getRegistry();
    const sp = getSpecies(id) || reg[0];
    if (!sp || !window.LinhThuData) return;
    if (dexSelectedId !== sp.id || !dexSampleIvs) {
      dexSampleIvs = rollIVs(dexVariant);
      dexSampleNature = rollNature();
      dexSampleEvs = createZeroEVs();
    }
    dexSelectedId = sp.id;

    // Render left list
    const listEl = document.getElementById('ltDexList');
    listEl.innerHTML = '';
    reg.forEach((m) => {
      const btn = document.createElement('div');
      btn.style.cssText = `display:flex;align-items:center;gap:8px;padding:6px;border-radius:8px;cursor:pointer;background:${m.id === sp.id ? '#182b3e' : '#172235'};border:1px solid ${m.id === sp.id ? '#2ec4b6' : 'transparent'}`;
      btn.innerHTML = `
        <img src="${m.baseImage}" style="width:34px;height:34px;object-fit:contain;background:#0b121e;border-radius:6px" />
        <div style="min-width:0;flex:1">
          <div style="font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${m.dexNumber} ${m.name}</div>
          <div style="font-size:10px;color:#94a3b8">${m.element}</div>
        </div>
      `;
      btn.onclick = () => loadDexMonster(m.id);
      listEl.appendChild(btn);
    });

    dexPreviewPlayer = new window.LinhThuData.LinhThuRigPlayer(sp, dexVariant);
    const vTag = dexVariant === 'shiny' ? ' ✨ SHINY' : dexVariant === 'shadow' ? ' 🌑 SHADOW' : '';
    document.getElementById('ltDexTitle').textContent = `${sp.dexNumber} ${sp.name} (${sp.element})${vTag}`;
    document.getElementById('ltDexStats').textContent =
      `HP ${sp.stats.hp} • ATK ${sp.stats.atk} • DEF ${sp.stats.def} • SP.ATK ${sp.stats.spAtk} • SP.DEF ${sp.stats.spDef} • SPD ${sp.stats.spd}`;
    drawStatRadarChart(sp, dexSampleIvs, dexVariant, dexSampleNature, dexSampleEvs);

    const locoEl = document.getElementById('ltDexLoco');
    locoEl.innerHTML = '';
    const locos = ['idle', ...(sp.locomotions || ['move'])];
    const locoTmpl = window.LinhThuData.LOCOMOTION_ANIM_TEMPLATES;
    locos.forEach((k) => {
      const b = document.createElement('button');
      b.textContent = k === 'idle' ? '🌱 Idle' : `🐾 ${locoTmpl[k]?.label || k}`;
      b.style.cssText = `background:${dexAnimKey === k ? '#2ec4b6' : '#1e293b'};color:${dexAnimKey === k ? '#091018' : '#e2e8f0'};border:1px solid #334155;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer`;
      b.onclick = () => {
        dexAnimKey = k;
        dexPaused = false;
        dexPreviewPlayer.play(k, () => { dexAnimKey = 'idle'; loadDexMonster(sp.id); });
        loadDexMonster(sp.id);
      };
      locoEl.appendChild(b);
    });

    const db = getMovesDb();
    const cats = getCatLabels();
    const skEl = document.getElementById('ltDexSkills');
    skEl.innerHTML = '';
    (sp.learnset || []).forEach((entry) => {
      if (dexFilter !== 'all' && entry.source !== dexFilter) return;
      const sk = db[entry.moveId];
      if (!sk) return;
      const pvfxShort = sk.pvfx ? sk.pvfx.split('/')[1] : (sk.vfx || '');
      const b = document.createElement('button');
      b.style.cssText = `display:flex;justify-content:space-between;align-items:center;text-align:left;background:${dexAnimKey === sk.id ? '#2ec4b6' : '#1e293b'};color:${dexAnimKey === sk.id ? '#091018' : '#f1f5f9'};border:1px solid #334155;border-radius:6px;padding:5px 8px;font-size:11px;font-weight:700;cursor:pointer;gap:6px`;
      b.innerHTML = `<span style="min-width:0">${sk.name} <small style="opacity:.75">${sk.damageClass} • ${cats[sk.category] || ''}</small><br><small style="color:${dexAnimKey === sk.id ? '#064e3b' : '#5eead4'};font-size:9.5px">✨ ${sk.pvfx || sk.vfx}</small></span><span style="font-size:10px;opacity:.85;white-space:nowrap">${entry.badge}</span>`;
      b.onclick = () => {
        dexAnimKey = sk.id;
        dexPaused = false;
        document.getElementById('ltDexDesc').innerHTML = `${sk.desc}<br><span style="color:#5eead4;font-weight:700">🎬 PVFX: ${sk.pvfx || sk.vfx} (Neo: ${sk.pvfxAnchor || 'center'})</span>`;
        dexPreviewPlayer.play(sk.id, () => { dexAnimKey = 'idle'; });
      };
      skEl.appendChild(b);
    });

    const allPvfxEl = document.getElementById('ltDexAllPvfx');
    if (allPvfxEl) {
      allPvfxEl.innerHTML = '';
      Object.values(db).forEach((sk) => {
        if (!sk || !sk.pvfx) return;
        const elemColor = ELEMENT_COLORS[sk.type] || '#5eead4';
        const btn = document.createElement('button');
        btn.style.cssText = `display:flex;justify-content:space-between;align-items:center;text-align:left;background:${dexAnimKey === sk.id ? '#0f766e' : '#0f172a'};color:#f1f5f9;border:1px solid ${elemColor}66;border-radius:6px;padding:4px 7px;font-size:10.5px;font-weight:700;cursor:pointer;gap:6px`;
        btn.innerHTML = `<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${sk.name}</span><span style="color:${elemColor};font-size:9.5px;white-space:nowrap">✨ ${sk.pvfx}</span>`;
        btn.onclick = () => {
          dexAnimKey = sk.id;
          dexPaused = false;
          document.getElementById('ltDexDesc').innerHTML = `${sk.desc}<br><span style="color:#5eead4;font-weight:700">🎬 PVFX: ${sk.pvfx} (Neo: ${sk.pvfxAnchor || 'center'})</span>`;
          dexPreviewPlayer.play(sk.id, () => { dexAnimKey = 'idle'; });
        };
        allPvfxEl.appendChild(btn);
      });
    }
    dexPreviewPlayer.play(dexAnimKey, () => { dexAnimKey = 'idle'; });
  }

  // =========================================================================
  // 1v1 TURN-BASED BATTLE ENGINE (WILD & SOLO MODES + TYPE CHART + PP + EXP)
  // =========================================================================
  const ELEMENT_COLORS = {
    'THẢO': '#22c55e',
    'HỎA': '#f97316',
    'THỦY': '#38bdf8',
    'ĐỘC': '#a855f7',
    'ĐẤT': '#d97706',
    'ĐÁ': '#94a3b8',
    'PHONG': '#2dd4bf',
    'LÔI': '#facc15',
    'THƯỜNG': '#cbd5e1'
  };

  const TYPE_CHART = {
    'THẢO': { 'THỦY': 2, 'ĐẤT': 2, 'ĐÁ': 2, 'HỎA': 0.5, 'THẢO': 0.5, 'ĐỘC': 0.5, 'PHONG': 0.5 },
    'HỎA': { 'THẢO': 2, 'PHONG': 1.5, 'THỦY': 0.5, 'HỎA': 0.5, 'ĐÁ': 0.5 },
    'THỦY': { 'HỎA': 2, 'ĐẤT': 2, 'ĐÁ': 2, 'THỦY': 0.5, 'THẢO': 0.5 },
    'ĐỘC': { 'THẢO': 2, 'ĐỘC': 0.5, 'ĐẤT': 0.5, 'ĐÁ': 0.5 },
    'ĐẤT': { 'HỎA': 2, 'LÔI': 2, 'ĐỘC': 2, 'ĐÁ': 2, 'THẢO': 0.5, 'PHONG': 0.5 },
    'PHONG': { 'THẢO': 2, 'HỎA': 1.0, 'LÔI': 0.5, 'ĐÁ': 0.5 },
    'LÔI': { 'THỦY': 2, 'PHONG': 2, 'THẢO': 0.5, 'ĐẤT': 0.5, 'LÔI': 0.5 },
    'THƯỜNG': { 'ĐÁ': 0.5 }
  };

  const MOVE_META = {
    quick_dash: { pp: 30, accuracy: 100, priority: 1 },
    tackle_seed: { pp: 35, accuracy: 100, priority: 0 },
    roar_cry: { pp: 25, accuracy: 100, priority: 0, statusEffect: 'paralyze', statusChance: 0.45 },
    vine_whip: { pp: 25, accuracy: 100, priority: 0 },
    seed_shot: { pp: 20, accuracy: 95, priority: 0 },
    scratch_claw: { pp: 20, accuracy: 100, priority: 0 },
    leaf_blade: { pp: 15, accuracy: 100, priority: 0, critBonus: 0.18 },
    solar_bloom: { pp: 10, accuracy: 95, priority: 0 },
    royal_canopy: { pp: 10, accuracy: 95, priority: 0 },
    emerald_tempest: { pp: 5, accuracy: 90, priority: 0 },
    toxic_spore_tm: { pp: 15, accuracy: 90, priority: 0, statusEffect: 'poison', statusChance: 0.9 },
    solar_beam_tm: { pp: 10, accuracy: 95, priority: 0 },
    synthesis_tm: { pp: 10, accuracy: 100, priority: 0, selfHealPct: 0.5 },
    bite_fang: { pp: 25, accuracy: 100, priority: 0, statusEffect: 'burn', statusChance: 0.2 },
    ember_shot: { pp: 25, accuracy: 100, priority: 0, statusEffect: 'burn', statusChance: 0.3 },
    flame_charge: { pp: 20, accuracy: 95, priority: 1, statusEffect: 'burn', statusChance: 0.2 },
    fire_burst_tm: { pp: 10, accuracy: 90, priority: 0, statusEffect: 'burn', statusChance: 0.45 },
    horn_ram: { pp: 25, accuracy: 100, priority: 0 },
    water_pulse: { pp: 20, accuracy: 100, priority: 0 },
    mud_stomp: { pp: 15, accuracy: 95, priority: 0 },
    hydro_pump_tm: { pp: 5, accuracy: 85, priority: 0 },
    tidal_horn: { pp: 10, accuracy: 95, priority: 0 },
    tsunami_wrath: { pp: 5, accuracy: 90, priority: 0 },
    wind_cutter: { pp: 25, accuracy: 95, priority: 0 },
    aerial_ace: { pp: 20, accuracy: 100, priority: 1 },
    cyclone_tempest: { pp: 5, accuracy: 90, priority: 0 }
  };

  const STATUS_INFO = {
    burn: { label: 'BỎNG', color: '#f97316' },
    poison: { label: 'ĐỘC', color: '#a855f7' },
    paralyze: { label: 'TÊ LIỆT', color: '#eab308' },
    sleep: { label: 'NGỦ', color: '#60a5fa' }
  };

  const SEAL_TIERS = [
    { id: 'linh_cau', name: 'Basic Seal', rarity: 'Thường', rarityColor: '#94a3b8', multiplier: 1.0, icon: 'assets/items/linh_cau.png?v=20261129_2', border: '#818cf8', bg: 'linear-gradient(135deg,#1e1b4b,#312e81)' },
    { id: 'great_seal', name: 'Great Seal', rarity: 'Hiếm', rarityColor: '#fda4af', multiplier: 1.75, icon: 'assets/items/great_seal.png?v=20261129_2', border: '#fb7185', bg: 'linear-gradient(135deg,#4c0519,#881337)' },
    { id: 'ultra_seal', name: 'Ultra Seal', rarity: 'Cực Hiếm', rarityColor: '#fde047', multiplier: 2.75, icon: 'assets/items/ultra_seal.png?v=20261129_2', border: '#fbbf24', bg: 'linear-gradient(135deg,#451a03,#78350f)' },
    { id: 'master_seal', name: 'Master Seal', rarity: 'Thần Thoại', rarityColor: '#f0abfc', multiplier: 255.0, icon: 'assets/items/master_seal.png?v=20261129_2', border: '#e879f9', bg: 'linear-gradient(135deg,#3b0764,#581c87)' }
  ];

  const sealImgCache = {};
  function getSealImage(seal) {
    if (!sealImgCache[seal.id]) {
      const im = new Image();
      im.src = seal.icon;
      sealImgCache[seal.id] = im;
    }
    return sealImgCache[seal.id];
  }
  SEAL_TIERS.forEach(getSealImage);

  function ensureCombatFields(inst) {
    if (!inst) return;
    if (!inst.ivs) inst.ivs = rollIVs(inst.variant || (inst.isShiny ? 'shiny' : 'normal'));
    if (!inst.evs) inst.evs = createZeroEVs();
    if (!inst.nature) inst.nature = rollNature();
    if (!inst.variant) inst.variant = inst.isShiny ? 'shiny' : 'normal';
    if (typeof inst.exp !== 'number') inst.exp = 0;
    if (typeof inst.expToNext !== 'number') inst.expToNext = expNeededForNextLevel(inst.level);
    if (typeof inst.status === 'undefined') inst.status = null;
    if (!inst.movePp) inst.movePp = {};
    const moves = getActiveMoves(inst.speciesId, inst.level);
    moves.forEach((m) => {
      const meta = MOVE_META[m.id] || { pp: m.damageClass === 'STATUS' ? 15 : 20 };
      if (!inst.movePp[m.id]) {
        inst.movePp[m.id] = { cur: meta.pp, max: meta.pp };
      }
    });
  }

  function getTypeEffectiveness(moveType, targetElement) {
    const row = TYPE_CHART[moveType];
    if (!row || !targetElement) return 1;
    return typeof row[targetElement] === 'number' ? row[targetElement] : 1;
  }

  function getSpeciesCatchInfo(sp) {
    if (!sp) return { catchRate: 120, rarityLabel: 'Thường' };
    if (typeof sp.catchRate === 'number') {
      const rarityLabel = sp.catchRate <= 50 ? 'Cực Hiếm' : sp.catchRate <= 90 ? 'Hiếm' : 'Thường';
      return { catchRate: sp.catchRate, rarityLabel };
    }
    if (sp.id === '010_chuon_chuon_kim') return { catchRate: 60, rarityLabel: 'Hiếm' };
    if (sp.evolveLevel === 16) return { catchRate: 135, rarityLabel: 'Thường' };
    if (sp.evolveLevel === 32) return { catchRate: 75, rarityLabel: 'Hiếm' };
    return { catchRate: 40, rarityLabel: 'Cực Hiếm' };
  }

  function calcPixelmonCatchStats(enemy, seal) {
    const sp = getSpecies(enemy.speciesId);
    const { catchRate, rarityLabel } = getSpeciesCatchInfo(sp);
    const maxHp = Math.max(1, enemy.stats.maxHp);
    const curHp = Math.max(1, enemy.hp);
    const hpRatio = Math.min(1, curHp / maxHp);
    const hpPct = Math.round(hpRatio * 100);
    const hpFactor = (3 * maxHp - 2 * curHp) / (3 * maxHp);
    const lowHpBonus = hpRatio <= 0.15 ? 1.35 : hpRatio <= 0.35 ? 1.18 : 1.0;

    if (seal.id === 'master_seal' || seal.multiplier >= 255) {
      return { guaranteed: true, shakeProb: 1, chance: 1, hpPct, hpFactor, lowHpBonus, catchRate, rarityLabel };
    }

    const statusBonus = enemy.status ? (enemy.status === 'sleep' || enemy.status === 'freeze' ? 2.0 : 1.5) : 1.0;
    const a = hpFactor * catchRate * seal.multiplier * lowHpBonus * statusBonus;
    if (a >= 255) {
      return { guaranteed: true, shakeProb: 1, chance: 1, hpPct, hpFactor, lowHpBonus, catchRate, rarityLabel };
    }
    const b = Math.floor(1048560 / Math.floor(Math.sqrt(Math.floor(Math.sqrt(16711680 / Math.max(1, a))))));
    const shakeProb = Math.min(1, b / 65536);
    const chance = Math.pow(shakeProb, 4);
    return { guaranteed: false, shakeProb, chance, hpPct, hpFactor, lowHpBonus, catchRate, rarityLabel };
  }

  function isSpeciesOwned(speciesId) {
    return party.some((p) => p && p.speciesId === speciesId);
  }

  function openBattleOverlay(config) {
    mountUI();
    ensurePartyInitialized();

    // Find first alive ally
    let allyIdx = party.findIndex((p) => p && p.hp > 0);
    if (allyIdx === -1) {
      party.forEach((p) => { if (p) { p.hp = p.stats.maxHp; p.status = null; } });
      allyIdx = 0;
    }
    activePartyIdx = allyIdx;
    const ally = party[allyIdx];
    ensureCombatFields(ally);

    const enemyTeam = config.enemyTeam;
    enemyTeam.forEach((e) => ensureCombatFields(e));
    const enemy = enemyTeam[0];

    const allySp = getSpecies(ally.speciesId);
    const enemySp = getSpecies(enemy.speciesId);
    const Rig = window.LinhThuData.LinhThuRigPlayer;

    battleState = {
      battleType: config.battleType || 'wild', // 'wild' | 'solo'
      trainerName: config.trainerName || 'Huấn Luyện Viên',
      trainerRewardGold: config.rewardGold || 120,
      trainerRewardDrops: config.rewardDrops || [{ id: 'great_seal', qty: 1 }],
      currentMap: config.currentMap || 'home',
      ally,
      enemy,
      enemyTeam,
      enemyIdx: 0,
      allyRig: new Rig(allySp, ally.variant || (ally.isShiny ? 'shiny' : 'normal')),
      enemyRig: new Rig(enemySp, enemy.variant || (enemy.isShiny ? 'shiny' : 'normal')),
      allyDisplayHp: ally.hp,
      enemyDisplayHp: enemy.hp,
      allyAppearT: 0,
      enemyAppearT: 0,
      allyFlash: 0,
      enemyFlash: 0,
      shake: 0,
      busy: false,
      forcedSwitch: false,
      promptSwitchAfterKo: false,
      subMenu: 'main', // 'main' | 'fight' | 'bag' | 'team'
      bagFilter: 'all', // 'all' | 'seal' | 'heal'
      runAttempts: 0,
      activeMove: null,
      activeVfxFrom: 'ally',
      throwAnim: null, // { seal, progress, phase: 'fly'|'shake'|'break', shakeCount }
      popup: null,
      lastFrameTime: performance.now()
    };

    const modal = document.getElementById('linhThuModal');
    const card = document.getElementById('ltModalCard');
    modal.style.padding = '0';
    card.style.cssText = 'background:#090e1a;border:none;border-radius:0;width:100vw;height:100vh;max-width:none;max-height:none;display:flex;flex-direction:column;padding:10px 14px;box-sizing:border-box';
    const eVarTag = enemy.variant === 'shiny' ? ' ✨ SHINY' : enemy.variant === 'shadow' ? ' 🌑 SHADOW' : '';
    document.getElementById('ltModalTitle').textContent =
      battleState.battleType === 'solo'
        ? '🏆 ĐẤU SOLO: ' + battleState.trainerName.toUpperCase()
        : '⚔️ CHẠM TRÁN HOANG DÃ: ' + enemySp.name.toUpperCase() + eVarTag + ' Lv.' + enemy.level;
    document.getElementById('ltTabBar').style.display = 'none';
    document.getElementById('ltCloseBtn').style.display = 'none';
    document.getElementById('ltDexView').style.display = 'none';
    document.getElementById('ltPartyView').style.display = 'none';
    document.getElementById('ltBattleView').style.display = 'flex';
    modal.style.display = 'flex';

    setBattleLog(
      battleState.battleType === 'solo'
        ? '⚔️ ' + battleState.trainerName + ' thách đấu Solo! Đối thủ tung ' + enemySp.name + ' Lv.' + enemy.level + ' ra sân!'
        : '🌿 Một ' + enemySp.name + ' Lv.' + enemy.level + ' hoang dã xuất hiện! Bạn chọn hành động gì?'
    );
    renderCommandPanel();
    requestAnimationFrame(renderBattleFrame);
  }

  function startBattle(wildMob, currentMap) {
    const variant = wildMob.variant || (wildMob.isShiny ? 'shiny' : 'normal');
    const enemy = createInstance(wildMob.speciesId, wildMob.level, variant);
    openBattleOverlay({ battleType: 'wild', enemyTeam: [enemy], currentMap });
  }

  function startSoloBattle(trainerConfig = null, currentMap = 'forest') {
    const cfg = trainerConfig || {
      trainerName: 'Lâm Tặc Hỏa Ngục',
      rewardGold: 150,
      rewardDrops: [{ id: 'great_seal', qty: 1 }],
      team: [
        { speciesId: '004_kien_lua', level: 8 },
        { speciesId: '002_bong_lua', level: 12 },
        { speciesId: '005_kien_canh', level: 15 }
      ]
    };
    const enemyTeam = cfg.team.map((t) => createInstance(t.speciesId, t.level, Boolean(t.isShiny)));
    openBattleOverlay({
      battleType: 'solo',
      trainerName: cfg.trainerName,
      rewardGold: cfg.rewardGold,
      rewardDrops: cfg.rewardDrops,
      enemyTeam,
      currentMap
    });
  }

  function setBattleLog(msg) {
    const el = document.getElementById('ltLog');
    if (el) el.textContent = msg;
  }

  function updateCatchInfoBanner(show) {
    const infoEl = document.getElementById('ltCatchInfo');
    if (!infoEl || !battleState) return;
    if (!show) {
      infoEl.style.display = 'none';
      return;
    }
    infoEl.style.display = 'flex';
    const baseStats = calcPixelmonCatchStats(battleState.enemy, SEAL_TIERS[0]);
    const hpTag = baseStats.hpPct <= 15
      ? '<span style="color:#f87171;font-weight:800">Hấp hối (×1.35)</span>'
      : baseStats.hpPct <= 35
        ? '<span style="color:#fbbf24;font-weight:800">Yếu (×1.18)</span>'
        : '<span style="color:#4ade80">Khỏe</span>';
    infoEl.innerHTML = '<span>🎯 Máu: <strong>' + baseStats.hpPct + '%</strong> (' + hpTag + ')</span><span>💎 Loài: <strong>' + baseStats.rarityLabel + '</strong> (CR ' + baseStats.catchRate + ') • HP ×' + baseStats.hpFactor.toFixed(2) + '</span>';
  }

  function renderCommandPanel() {
    if (!battleState) return;
    const panel = document.getElementById('ltCommandPanel');
    if (!panel) return;
    panel.innerHTML = '';

    if (battleState.promptSwitchAfterKo) {
      updateCatchInfoBanner(false);
      const wrap = document.createElement('div');
      wrap.style.cssText = 'display:flex;flex-direction:column;gap:8px;height:100%;justify-content:center';
      const nextSp = getSpecies(battleState.enemy.speciesId);
      wrap.innerHTML = '<div style="font-size:12.5px;color:#e2e8f0;font-weight:700;text-align:center">' + battleState.trainerName + ' chuẩn bị tung <strong>' + nextSp.name + ' Lv.' + battleState.enemy.level + '</strong>! Bạn muốn giữ nguyên thú hay đổi thú?</div>';
      const row = document.createElement('div');
      row.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px';
      const keepBtn = document.createElement('button');
      keepBtn.textContent = '⚔️ Giữ nguyên thú';
      keepBtn.style.cssText = 'background:linear-gradient(135deg,#0d9488,#0f766e);color:#fff;border:1px solid #2dd4bf;border-radius:9px;padding:12px;font-weight:800;cursor:pointer';
      keepBtn.onclick = () => {
        battleState.promptSwitchAfterKo = false;
        battleState.subMenu = 'main';
        battleState.busy = false;
        setBattleLog('⚔️ Tiếp tục chiến đấu với ' + getSpecies(battleState.ally.speciesId).name + '!');
        renderCommandPanel();
      };
      const swBtn = document.createElement('button');
      swBtn.textContent = '🔄 Đổi thú khác';
      swBtn.style.cssText = 'background:#1e293b;color:#f8fafc;border:1px solid #38bdf8;border-radius:9px;padding:12px;font-weight:800;cursor:pointer';
      swBtn.onclick = () => {
        battleState.forcedSwitch = true;
        battleState.promptSwitchAfterKo = false;
        battleState.subMenu = 'team';
        renderCommandPanel();
      };
      row.appendChild(keepBtn);
      row.appendChild(swBtn);
      wrap.appendChild(row);
      panel.appendChild(wrap);
      return;
    }

    if (battleState.subMenu === 'main') {
      updateCatchInfoBanner(false);
      const grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:8px;height:100%';
      const actions = [
        { label: '⚔️ Đấu (Fight)', bg: 'linear-gradient(135deg,#b91c1c,#991b1b)', border: '#f87171', disabled: battleState.busy, onClick: () => { battleState.subMenu = 'fight'; renderCommandPanel(); } },
        { label: '🎒 Túi đồ (Bag)', bg: 'linear-gradient(135deg,#b45309,#92400e)', border: '#fbbf24', disabled: battleState.busy, onClick: () => { battleState.subMenu = 'bag'; renderCommandPanel(); } },
        { label: '🔄 Đổi thú (Team)', bg: 'linear-gradient(135deg,#0f766e,#115e59)', border: '#2dd4bf', disabled: battleState.busy, onClick: () => { battleState.subMenu = 'team'; renderCommandPanel(); } },
        { label: '🏃 Chạy (Run)', bg: 'linear-gradient(135deg,#1d4ed8,#1e40af)', border: '#60a5fa', disabled: battleState.busy, onClick: () => attemptRun() }
      ];
      actions.forEach((a) => {
        const b = document.createElement('button');
        b.textContent = a.label;
        b.disabled = a.disabled;
        b.style.cssText = 'background:' + a.bg + ';color:#fff;border:1.5px solid ' + a.border + ';border-radius:10px;font-weight:800;font-size:14px;cursor:' + (a.disabled ? 'not-allowed' : 'pointer') + ';opacity:' + (a.disabled ? '0.55' : '1');
        b.onclick = a.onClick;
        grid.appendChild(b);
      });
      panel.appendChild(grid);
      return;
    }

    if (battleState.subMenu === 'fight') {
      updateCatchInfoBanner(false);
      const header = makeSubHeader('⚔️ Chọn Kỹ Năng');
      panel.appendChild(header);
      const grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:6px;flex:1';
      const moves = getActiveMoves(battleState.ally.speciesId, battleState.ally.level);
      moves.forEach((m) => {
        const meta = MOVE_META[m.id] || { pp: 20, accuracy: 100, priority: 0 };
        const ppObj = battleState.ally.movePp[m.id] || { cur: meta.pp, max: meta.pp };
        const elemColor = ELEMENT_COLORS[m.type] || '#cbd5e1';
        const btn = document.createElement('button');
        btn.disabled = battleState.busy || ppObj.cur <= 0;
        btn.style.cssText = 'background:#1e293b;color:#f8fafc;border:1.5px solid ' + elemColor + ';border-radius:8px;padding:7px 9px;text-align:left;cursor:' + (ppObj.cur > 0 ? 'pointer' : 'not-allowed') + ';opacity:' + (ppObj.cur > 0 ? '1' : '0.45') + ';display:flex;flex-direction:column;justify-content:space-between;gap:2px';
        btn.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:12.5px"><span>' + m.name + '</span><span style="font-size:10px;padding:1px 6px;border-radius:99px;background:' + elemColor + '22;color:' + elemColor + ';border:1px solid ' + elemColor + '">' + (m.type || 'THƯỜNG') + '</span></div><div style="display:flex;justify-content:space-between;font-size:10.5px;color:#94a3b8"><span>' + (m.damageClass === 'ATK' ? 'Vật lý' : m.damageClass === 'SP_ATK' ? 'Phép' : 'Hỗ trợ') + (m.power ? ' • ' + m.power : '') + '</span><span style="color:#fde047">PP ' + ppObj.cur + '/' + ppObj.max + '</span></div>';
        btn.onmouseenter = () => {
          if (battleState.busy) return;
          const cls = m.damageClass === 'ATK' ? 'Vật lý (ATK)' : m.damageClass === 'SP_ATK' ? 'Phép (SP.ATK)' : 'Hỗ trợ (STATUS)';
          setBattleLog('📖 ' + m.name + ' — Loại: ' + cls + ' • Sức mạnh: ' + (m.power || 0) + ' • Chính xác: ' + meta.accuracy + '%' + (meta.priority > 0 ? ' • Ưu tiên +' + meta.priority : ''));
        };
        btn.onclick = () => executeTurn({ type: 'fight', move: m });
        grid.appendChild(btn);
      });
      panel.appendChild(grid);
      return;
    }

    if (battleState.subMenu === 'bag') {
      updateCatchInfoBanner(battleState.battleType === 'wild');
      const topRow = document.createElement('div');
      topRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px';
      const tabs = document.createElement('div');
      tabs.style.cssText = 'display:flex;gap:4px';
      [
        { k: 'all', label: 'Tất cả' },
        { k: 'seal', label: '🔮 Linh Ấn' },
        { k: 'heal', label: '🍎 Hồi phục' }
      ].forEach((t) => {
        const tb = document.createElement('button');
        tb.textContent = t.label;
        tb.style.cssText = 'background:' + (battleState.bagFilter === t.k ? '#0d9488' : '#1e293b') + ';color:#fff;border:1px solid #334155;border-radius:6px;padding:3px 8px;font-size:11px;font-weight:700;cursor:pointer';
        tb.onclick = () => { battleState.bagFilter = t.k; renderCommandPanel(); };
        tabs.appendChild(tb);
      });
      topRow.appendChild(tabs);
      topRow.appendChild(makeBackBtn());
      panel.appendChild(topRow);

      const grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:6px;overflow-y:auto;flex:1';

      const bridgeItems = window.GameBattleBridge ? window.GameBattleBridge.getBagItems() : [];
      const counts = window.GameBattleBridge ? window.GameBattleBridge.getCounts() : { linh_cau: 0, great_seal: 0, ultra_seal: 0, master_seal: 0 };

      // Always display all 4 Seals cleanly when filter is all/seal
      if (battleState.bagFilter === 'all' || battleState.bagFilter === 'seal') {
        const isSolo = battleState.battleType === 'solo';
        SEAL_TIERS.forEach((seal) => {
          const cnt = counts[seal.id] || 0;
          const st = calcPixelmonCatchStats(battleState.enemy, seal);
          const pct = Math.min(100, Math.max(1, Math.round(st.chance * 100)));
          const btn = document.createElement('button');
          btn.disabled = battleState.busy || cnt <= 0;
          btn.style.cssText = 'background:' + seal.bg + ';color:#fff;border:1px solid ' + seal.border + ';border-radius:8px;padding:5px 7px;display:flex;align-items:center;gap:6px;text-align:left;cursor:' + (cnt > 0 ? 'pointer' : 'not-allowed') + ';opacity:' + (cnt > 0 && !isSolo ? '1' : '0.45');
          btn.innerHTML = '<img src="' + seal.icon + '" style="width:22px;height:22px;image-rendering:pixelated;flex-shrink:0"><div style="min-width:0;flex:1;line-height:1.2"><div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800"><span>' + seal.name + '</span><span style="color:' + seal.rarityColor + ';font-size:9.5px">' + seal.rarity + '</span></div><div style="font-size:10px;color:#fde047">×' + cnt + ' • ' + (isSolo ? 'Khóa (Solo)' : pct + '%') + '</div></div>';
          btn.onclick = () => {
            if (isSolo) {
              setBattleLog('🚫 Không thể thu phục linh thú đã có chủ!');
              return;
            }
            executeTurn({ type: 'catch', sealId: seal.id });
          };
          grid.appendChild(btn);
        });
      }

      if (battleState.bagFilter === 'all' || battleState.bagFilter === 'heal') {
        const heals = bridgeItems.filter((it) => it.group === 'heal');
        if (heals.length === 0 && battleState.bagFilter === 'heal') {
          const empty = document.createElement('div');
          empty.style.cssText = 'grid-column:1/-1;text-align:center;color:#94a3b8;font-size:12px;padding:12px';
          empty.textContent = 'Không có vật phẩm hồi phục trong túi đồ (Táo Rừng, Thịt chín...).';
          grid.appendChild(empty);
        } else {
          heals.forEach((it) => {
            const btn = document.createElement('button');
            btn.disabled = battleState.busy;
            btn.style.cssText = 'background:#1e293b;color:#f8fafc;border:1px solid #22c55e;border-radius:8px;padding:5px 8px;display:flex;align-items:center;gap:7px;text-align:left;cursor:pointer';
            btn.innerHTML = '<img src="' + it.icon + '" style="width:22px;height:22px;image-rendering:pixelated;flex-shrink:0"><div style="min-width:0;flex:1;line-height:1.2"><div style="font-size:11px;font-weight:800">' + it.name + ' (×' + it.quantity + ')</div><div style="font-size:10px;color:#4ade80">Hồi +' + it.healAmount + ' HP</div></div>';
            btn.onclick = () => executeTurn({ type: 'heal', item: it });
            grid.appendChild(btn);
          });
        }
      }

      panel.appendChild(grid);
      return;
    }

    if (battleState.subMenu === 'team') {
      updateCatchInfoBanner(false);
      const hdr = makeSubHeader(battleState.forcedSwitch ? '⚠️ Chọn Linh Thú kế tiếp ra sân!' : '🔄 Chọn Linh Thú để đổi ra sân (tốn 1 lượt)', !battleState.forcedSwitch);
      panel.appendChild(hdr);
      const grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;overflow-y:auto;flex:1';
      party.slice(0, 6).forEach((p, idx) => {
        const sp = getSpecies(p.speciesId);
        const maxHp = p.stats.maxHp;
        const hpPct = Math.round((p.hp / maxHp) * 100);
        const isCurrent = idx === activePartyIdx;
        const canSwitch = !isCurrent && p.hp > 0 && !battleState.busy;
        const btn = document.createElement('button');
        btn.disabled = !canSwitch;
        btn.style.cssText = 'background:' + (isCurrent ? '#0f766e33' : '#1e293b') + ';color:#f8fafc;border:1px solid ' + (isCurrent ? '#2dd4bf' : p.hp <= 0 ? '#ef4444' : '#334155') + ';border-radius:8px;padding:6px;display:flex;align-items:center;gap:6px;text-align:left;cursor:' + (canSwitch ? 'pointer' : 'not-allowed') + ';opacity:' + (p.hp <= 0 ? '0.45' : '1');
        btn.innerHTML = '<img src="' + sp.baseImage + '" style="width:28px;height:28px;image-rendering:pixelated;flex-shrink:0"><div style="min-width:0;flex:1"><div style="font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + sp.name + ' Lv.' + p.level + '</div><div style="font-size:10px;color:#cbd5e1">' + p.hp + '/' + maxHp + ' HP</div><div style="height:4px;background:#0f172a;border-radius:99px;margin-top:2px;overflow:hidden"><div style="width:' + hpPct + '%;height:100%;background:' + (hpPct > 50 ? '#22c55e' : hpPct > 20 ? '#eab308' : '#ef4444') + '"></div></div></div>';
        btn.onclick = () => {
          if (battleState.forcedSwitch) {
            performSwitch(idx, true);
          } else {
            executeTurn({ type: 'switch', targetIdx: idx });
          }
        };
        grid.appendChild(btn);
      });
      panel.appendChild(grid);
    }
  }

  function makeBackBtn() {
    const b = document.createElement('button');
    b.textContent = '← Quay lại';
    b.style.cssText = 'background:#334155;color:#fff;border:none;border-radius:6px;padding:3px 9px;font-size:11px;font-weight:700;cursor:pointer';
    b.onclick = () => { battleState.subMenu = 'main'; renderCommandPanel(); };
    return b;
  }

  function makeSubHeader(title, showBack = true) {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px';
    row.innerHTML = '<span style="font-size:11.5px;font-weight:800;color:#5eead4">' + title + '</span>';
    if (showBack) row.appendChild(makeBackBtn());
    return row;
  }

  function performSwitch(newIdx, isFreeSwitch) {
    if (!battleState || !party[newIdx]) return;
    activePartyIdx = newIdx;
    const nextAlly = party[newIdx];
    ensureCombatFields(nextAlly);
    battleState.ally = nextAlly;
    battleState.allyDisplayHp = nextAlly.hp;
    battleState.allyAppearT = 0;
    const sp = getSpecies(nextAlly.speciesId);
    battleState.allyRig = new window.LinhThuData.LinhThuRigPlayer(sp, Boolean(nextAlly.isShiny));
    if (typeof renderPixelmonSidebar === 'function') renderPixelmonSidebar();
    setBattleLog('🔄 Ra sân nào, ' + sp.name + ' Lv.' + nextAlly.level + '!');
    if (isFreeSwitch) {
      battleState.forcedSwitch = false;
      battleState.busy = false;
      battleState.subMenu = 'main';
      renderCommandPanel();
    }
  }

  function attemptRun() {
    if (!battleState || battleState.busy) return;
    battleState.busy = true;
    battleState.runAttempts += 1;
    const allySpd = Math.max(1, battleState.ally.stats.spd);
    const enemySpd = Math.max(1, battleState.enemy.stats.spd);
    const escapeOdds = ((allySpd * 128) / enemySpd + 30 * battleState.runAttempts) / 256;
    if (allySpd >= enemySpd || Math.random() < escapeOdds) {
      setBattleLog('🏃 Đã chạy thoát an toàn về bản đồ!');
      encounterCooldown = 3.0;
      setTimeout(closeModal, 650);
    } else {
      setBattleLog('💨 Không thể chạy thoát! Đối thủ chặn đường!');
      const eMove = pickEnemyMove(battleState.enemy);
      setTimeout(() => runAttack('enemy', eMove, () => {
        if (!battleState) return;
        battleState.busy = false;
        battleState.subMenu = 'main';
        renderCommandPanel();
      }), 600);
    }
  }

  function pickEnemyMove(enemy) {
    const moves = getActiveMoves(enemy.speciesId, enemy.level);
    return moves[Math.floor(Math.random() * moves.length)] || { id: 'tackle_seed', name: 'Lao Húc', type: 'THƯỜNG', damageClass: 'ATK', power: 40 };
  }

  function executeTurn(playerAction) {
    if (!battleState || battleState.busy) return;
    battleState.busy = true;
    battleState.subMenu = 'main';
    renderCommandPanel();

    const enemyMove = pickEnemyMove(battleState.enemy);

    // 1. Priority Check: Bag / Catch / Switch always execute before attacks
    if (playerAction.type === 'catch') {
      attemptCatchTurn(playerAction.sealId, enemyMove);
      return;
    }

    if (playerAction.type === 'heal') {
      if (window.GameBattleBridge && !window.GameBattleBridge.consume(playerAction.item.id)) {
        setBattleLog('⚠️ Đã hết ' + playerAction.item.name + '!');
        battleState.busy = false;
        renderCommandPanel();
        return;
      }
      const healed = Math.min(battleState.ally.stats.maxHp - battleState.ally.hp, playerAction.item.healAmount || 15);
      battleState.ally.hp = Math.min(battleState.ally.stats.maxHp, battleState.ally.hp + healed);
      battleState.popup = { text: '+' + healed + ' HP', x: 235, y: 270, color: '#4ade80', timer: 1.0 };
      setBattleLog('🍎 Dùng ' + playerAction.item.name + ', ' + getSpecies(battleState.ally.speciesId).name + ' hồi +' + healed + ' HP!');
      setTimeout(() => runEnemyPhase(enemyMove), 850);
      return;
    }

    if (playerAction.type === 'switch') {
      performSwitch(playerAction.targetIdx, false);
      setTimeout(() => runEnemyPhase(enemyMove), 850);
      return;
    }

    // 2. Both attack -> Compare Move Priority -> Speed (50/50 tie)
    const pMove = playerAction.move;
    const pPrio = (MOVE_META[pMove.id]?.priority) || 0;
    const ePrio = (MOVE_META[enemyMove.id]?.priority) || 0;
    const pSpd = battleState.ally.stats.spd * (battleState.ally.status === 'paralyze' ? 0.5 : 1);
    const eSpd = battleState.enemy.stats.spd * (battleState.enemy.status === 'paralyze' ? 0.5 : 1);

    let playerFirst = true;
    if (pPrio !== ePrio) playerFirst = pPrio > ePrio;
    else if (pSpd !== eSpd) playerFirst = pSpd > eSpd;
    else playerFirst = Math.random() < 0.5;

    if (playerFirst) {
      runAttack('ally', pMove, () => {
        if (!battleState) return;
        if (battleState.enemy.hp <= 0) {
          handleEnemyFainted();
        } else {
          setTimeout(() => runEnemyPhase(enemyMove), 450);
        }
      });
    } else {
      runAttack('enemy', enemyMove, () => {
        if (!battleState) return;
        if (battleState.ally.hp <= 0) {
          handleAllyFainted();
        } else {
          setTimeout(() => {
            runAttack('ally', pMove, () => {
              if (!battleState) return;
              if (battleState.enemy.hp <= 0) handleEnemyFainted();
              else finishTurnWithStatus();
            });
          }, 450);
        }
      });
    }
  }

  function runEnemyPhase(enemyMove) {
    if (!battleState) return;
    runAttack('enemy', enemyMove, () => {
      if (!battleState) return;
      if (battleState.ally.hp <= 0) {
        handleAllyFainted();
      } else {
        finishTurnWithStatus();
      }
    });
  }

  function runAttack(attackerSide, move, onDone) {
    if (!battleState) return;
    const isAlly = attackerSide === 'ally';
    const attacker = isAlly ? battleState.ally : battleState.enemy;
    const defender = isAlly ? battleState.enemy : battleState.ally;
    const attackerRig = isAlly ? battleState.allyRig : battleState.enemyRig;
    const attSp = getSpecies(attacker.speciesId);
    const defSp = getSpecies(defender.speciesId);

    // Status pre-check (Paralyze / Sleep)
    if (attacker.status === 'sleep') {
      if (Math.random() < 0.45) {
        attacker.status = null;
        setBattleLog('☀️ ' + attSp.name + ' đã tỉnh giấc!');
      } else {
        setBattleLog('💤 ' + attSp.name + ' đang ngủ say, không thể ra đòn!');
        setTimeout(onDone, 650);
        return;
      }
    } else if (attacker.status === 'paralyze' && Math.random() < 0.25) {
      setBattleLog('⚡ ' + attSp.name + ' bị Tê liệt, không thể cử động!');
      setTimeout(onDone, 650);
      return;
    }

    if (isAlly && attacker.movePp[move.id]) {
      attacker.movePp[move.id].cur = Math.max(0, attacker.movePp[move.id].cur - 1);
    }

    const meta = MOVE_META[move.id] || { accuracy: 100, critBonus: 0 };
    if (Math.random() * 100 > (meta.accuracy || 100)) {
      setBattleLog('💨 ' + attSp.name + ' dùng ' + move.name + ' nhưng bị TRƯỢT!');
      battleState.popup = { text: 'TRƯỢT!', x: isAlly ? 715 : 235, y: isAlly ? 140 : 280, color: '#94a3b8', timer: 0.9 };
      setTimeout(onDone, 650);
      return;
    }

    battleState.activeMove = move;
    battleState.activeVfxFrom = attackerSide;

    let msg = (isAlly ? '🔥 ' : '⚡ ') + attSp.name + ' dùng ' + move.name + '!';
    if (meta.selfHealPct) {
      const healAmt = Math.max(8, Math.round(attacker.stats.maxHp * meta.selfHealPct));
      attacker.hp = Math.min(attacker.stats.maxHp, attacker.hp + healAmt);
      battleState.popup = { text: '+' + healAmt + ' HP', x: isAlly ? 235 : 715, y: isAlly ? 280 : 140, color: '#4ade80', timer: 1.0 };
      msg += ' Hồi +' + healAmt + ' HP!';
    } else if (move.power > 0) {
      const atkStat = move.damageClass === 'SP_ATK' ? attacker.stats.spAtk : attacker.stats.atk;
      const defStat = move.damageClass === 'SP_ATK' ? defender.stats.spDef : defender.stats.def;
      const eff = getTypeEffectiveness(move.type, defSp.element);
      const isCrit = Math.random() < (0.08 + (meta.critBonus || 0));
      const stab = attSp.element === move.type ? 1.25 : 1.0;
      const burnPenalty = attacker.status === 'burn' && move.damageClass === 'ATK' ? 0.75 : 1.0;
      const raw = ((((2 * attacker.level) / 5 + 2) * move.power * (atkStat / Math.max(1, defStat))) / 32 + 3) * stab * eff * (isCrit ? 1.5 : 1.0) * burnPenalty;
      const dmg = Math.max(4, Math.round(raw));
      defender.hp = Math.max(0, defender.hp - dmg);

      if (isAlly) battleState.enemyFlash = 0.45;
      else battleState.allyFlash = 0.45;
      battleState.shake = isCrit ? 14 : (eff >= 2 ? 9 : 4);

      msg += ' Gây ' + dmg + ' sát thương!';
      if (isCrit) msg += ' 💥 CHÍ MẠNG!';
      if (eff >= 1.5) msg += ' 🌟 Hiệu quả gấp bội!';
      else if (eff < 1) msg += ' 🛡️ Không hiệu quả lắm...';

      battleState.popup = {
        text: '-' + dmg + (isCrit ? ' CRIT!' : eff >= 2 ? ' ×2!' : ''),
        x: isAlly ? 715 : 235,
        y: isAlly ? 135 : 275,
        color: isCrit ? '#fb7185' : eff >= 2 ? '#fde047' : '#f8fafc',
        timer: 1.0
      };
    }

    // Secondary status application
    if (defender.hp > 0 && !defender.status && meta.statusEffect && Math.random() < (meta.statusChance || 0.3)) {
      defender.status = meta.statusEffect;
      msg += ' [' + (STATUS_INFO[meta.statusEffect]?.label || meta.statusEffect) + ']';
    }

    setBattleLog(msg);
    attackerRig.play(move.id, () => {
      if (!battleState) return;
      battleState.activeMove = null;
      onDone();
    });
  }

  function finishTurnWithStatus() {
    if (!battleState) return;
    const msgs = [];
    [
      { inst: battleState.ally, label: getSpecies(battleState.ally.speciesId).name },
      { inst: battleState.enemy, label: getSpecies(battleState.enemy.speciesId).name }
    ].forEach((side) => {
      if (side.inst.hp > 0 && (side.inst.status === 'burn' || side.inst.status === 'poison')) {
        const dot = Math.max(2, Math.round(side.inst.stats.maxHp * 0.08));
        side.inst.hp = Math.max(0, side.inst.hp - dot);
        msgs.push(side.label + ' mất ' + dot + ' HP do ' + STATUS_INFO[side.inst.status].label);
      }
    });
    if (msgs.length > 0) setBattleLog('⚠️ ' + msgs.join(' • '));

    if (battleState.enemy.hp <= 0) {
      setTimeout(handleEnemyFainted, 500);
      return;
    }
    if (battleState.ally.hp <= 0) {
      setTimeout(handleAllyFainted, 500);
      return;
    }
    battleState.busy = false;
    battleState.subMenu = 'main';
    renderCommandPanel();
    if (typeof renderPixelmonSidebar === 'function') renderPixelmonSidebar();
  }

  function attemptCatchTurn(sealId, enemyMove) {
    const seal = SEAL_TIERS.find((s) => s.id === sealId) || SEAL_TIERS[0];
    if (window.GameBattleBridge && !window.GameBattleBridge.consume(seal.id)) {
      setBattleLog('⚠️ Bạn đã hết ' + seal.name + '!');
      battleState.busy = false;
      renderCommandPanel();
      return;
    }
    const { enemy } = battleState;
    const catchStats = calcPixelmonCatchStats(enemy, seal);
    const pct = Math.min(100, Math.max(1, Math.round(catchStats.chance * 100)));
    setBattleLog('✨ Ném ' + seal.name + ' (' + seal.rarity + ') ở ' + catchStats.hpPct + '% HP → Tỉ lệ: ' + pct + '%...');
    battleState.throwAnim = { seal, progress: 0, phase: 'fly', shakeCount: 0 };

    const onCaught = () => {
      if (!battleState) return;
      battleState.throwAnim = null;
      party.push(enemy);
      document.getElementById('linhThuHudBtn').textContent = '🐾 Linh Thú (' + party.length + ')';
      if (typeof renderPixelmonSidebar === 'function') renderPixelmonSidebar();
      battleState.popup = { text: 'THU PHỤC!', x: 715, y: 135, color: '#2dd4bf', timer: 1.1 };
      setBattleLog('🎉 ' + seal.name + ' đã thu phục ' + getSpecies(enemy.speciesId).name + ' Lv.' + enemy.level + '!');
      setTimeout(() => grantExpAndProceed(true), 900);
    };

    if (catchStats.guaranteed) {
      setTimeout(onCaught, 850);
      return;
    }

    let shakes = 0;
    const stepShake = () => {
      if (!battleState) return;
      shakes += 1;
      if (battleState.throwAnim) {
        battleState.throwAnim.phase = 'shake';
        battleState.throwAnim.shakeCount = shakes;
      }
      if (Math.random() < catchStats.shakeProb) {
        battleState.shake = 4;
        if (shakes >= 4) {
          onCaught();
        } else {
          setBattleLog('💫 ' + seal.name + ' đang phong ấn... (Lắc ' + shakes + '/3)');
          setTimeout(stepShake, 460);
        }
      } else {
        battleState.throwAnim = null;
        setBattleLog('💨 ' + getSpecies(enemy.speciesId).name + ' đã phá vỡ ' + seal.name + ' ở lần lắc ' + shakes + '!');
        setTimeout(() => runEnemyPhase(enemyMove), 600);
      }
    };
    setTimeout(stepShake, 650);
  }

  function grantExpAndProceed(wasCaught) {
    if (!battleState) return;
    const { ally, enemy, battleType } = battleState;
    ensureCombatFields(ally);

    // 1. Award EVs (Effort Values) from defeated/caught species + authentic Cubic EXP Yield
    const evGained = awardEVs(ally, enemy.speciesId);
    const baseExpYield = getBaseExpYield(enemy.speciesId);
    const baseExp = Math.round(((baseExpYield * enemy.level) / 5) * (battleType === 'solo' ? 1.5 : 1.0));
    ally.exp += baseExp;

    let levelMsg = '';
    const db = getMovesDb();
    while (ally.exp >= ally.expToNext && ally.level < 50) {
      ally.exp -= ally.expToNext;
      ally.level += 1;
      ally.expToNext = expNeededForNextLevel(ally.level);
      const oldStats = { ...ally.stats };
      let evolvedNow = false;

      const evo = getEvolveTarget(ally.speciesId);
      if (evo && ally.level >= evo.lv) {
        ally.speciesId = evo.to;
        evolvedNow = true;
        // Permanent IVs, EVs, Nature, and Variant are preserved across evolution!
        battleState.allyRig = new window.LinhThuData.LinhThuRigPlayer(getSpecies(ally.speciesId), ally.variant || (ally.isShiny ? 'shiny' : 'normal'));
        levelMsg += ' 🌟 TIẾN HÓA THÀNH ' + getSpecies(ally.speciesId).name.toUpperCase() + '!';
      }

      // Recalculate stats using permanent IVs, Nature, EVs, and Variant
      ally.stats = calcStats(ally.speciesId, ally.level, ally.ivs, ally.variant, ally.evs, ally.nature);
      const hpGain = Math.max(1, ally.stats.maxHp - oldStats.maxHp);
      ally.hp = Math.min(ally.stats.maxHp, ally.hp + hpGain);
      ensureCombatFields(ally);

      const spNow = getSpecies(ally.speciesId);
      const newMoves = (spNow?.learnset || [])
        .filter((e) => (e.source === 'level' && parseBadgeLv(e.badge) === ally.level) || (evolvedNow && e.source === 'evolution'))
        .map((e) => db[e.moveId]?.name)
        .filter(Boolean);
      const moveNote = newMoves.length ? ` 📖 Học chiêu: ${newMoves.join(', ')}!` : '';
      const deltaNote = ` (+${hpGain}HP/+${ally.stats.atk - oldStats.atk}ATK/+${ally.stats.spd - oldStats.spd}SPD)`;
      levelMsg = ' ⬆️ Lên Lv.' + ally.level + '!' + deltaNote + levelMsg + moveNote;
    }

    // Even without leveling up, EV gain updates stats dynamically like modern Pokemon
    if (!levelMsg && evGained.length) {
      ally.stats = calcStats(ally.speciesId, ally.level, ally.ivs, ally.variant, ally.evs, ally.nature);
      levelMsg = ` 💪 ${evGained.join(', ')}`;
    }

    if (typeof renderPixelmonSidebar === 'function') renderPixelmonSidebar();

    if (wasCaught || battleType === 'wild') {
      const gold = wasCaught ? 10 : 15 + enemy.level * 2;
      const drops = !wasCaught && Math.random() < 0.45 ? [{ id: 'plant_fiber', qty: 1 }] : [];
      if (window.GameBattleBridge) window.GameBattleBridge.rewardBattle(gold, drops);
      setBattleLog('🏆 ' + (wasCaught ? 'Thu phục thành công!' : 'Chiến thắng!') + ' +' + Math.round(baseExp) + ' EXP' + (gold ? ' • +' + gold + ' Xu' : '') + levelMsg);
      encounterCooldown = 2.5;
      setTimeout(closeModal, 1200);
      return;
    }

    // Solo mode: check next enemy beast
    if (battleState.enemyIdx + 1 < battleState.enemyTeam.length) {
      battleState.enemyIdx += 1;
      battleState.enemy = battleState.enemyTeam[battleState.enemyIdx];
      battleState.enemyDisplayHp = battleState.enemy.hp;
      battleState.enemyAppearT = 0;
      const nextSp = getSpecies(battleState.enemy.speciesId);
      battleState.enemyRig = new window.LinhThuData.LinhThuRigPlayer(nextSp, Boolean(battleState.enemy.isShiny));
      battleState.promptSwitchAfterKo = true;
      setBattleLog('🏆 Hạ gục đối thủ! +' + Math.round(baseExp) + ' EXP!' + levelMsg);
      renderCommandPanel();
    } else {
      if (window.GameBattleBridge) {
        window.GameBattleBridge.rewardBattle(battleState.trainerRewardGold, battleState.trainerRewardDrops);
      }
      setBattleLog('👑 ĐÁNH BẠI ' + battleState.trainerName.toUpperCase() + '! Nhận +' + battleState.trainerRewardGold + ' Xu & Great Seal!' + levelMsg);
      setTimeout(closeModal, 1500);
    }
  }

  function handleEnemyFainted() {
    if (!battleState) return;
    setBattleLog('💥 ' + getSpecies(battleState.enemy.speciesId).name + ' đối phương đã gục ngã!');
    setTimeout(() => grantExpAndProceed(false), 650);
  }

  function handleAllyFainted() {
    if (!battleState) return;
    if (typeof renderPixelmonSidebar === 'function') renderPixelmonSidebar();
    const hasAlive = party.some((p) => p && p.hp > 0);
    if (!hasAlive) {
      setBattleLog('💀 Toàn bộ đội hình đã gục ngã! Đang đưa bạn về điểm hồi phục an toàn...');
      setTimeout(() => {
        party.forEach((p) => { if (p) { p.hp = p.stats.maxHp; p.status = null; } });
        if (window.GameBattleBridge) window.GameBattleBridge.returnToSafeHeal();
        if (typeof renderPixelmonSidebar === 'function') renderPixelmonSidebar();
        closeModal();
      }, 1300);
      return;
    }
    battleState.forcedSwitch = true;
    battleState.busy = false;
    battleState.subMenu = 'team';
    setBattleLog('💔 ' + getSpecies(battleState.ally.speciesId).name + ' đã gục! Hãy chọn Linh Thú khác ra thay thế!');
    renderCommandPanel();
  }

  let lastKnownMap = 'home';
  const arenaMeadowImg = new Image();
  arenaMeadowImg.src = 'assets/backgrounds/battle_arena_meadow.jpg?v=20261129_5';
  const arenaForestImg = new Image();
  arenaForestImg.src = 'assets/backgrounds/battle_arena_forest.jpg?v=20261129_6';

  function drawArenaBiome(ctx, W, H, mapId) {
    const useForest = mapId === 'forest';
    const bgImg = useForest ? arenaForestImg : arenaMeadowImg;
    if (bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bgImg, 0, 0, W, H);
      // Subtle atmosphere tint only for lake / cave
      if (mapId === 'lake') {
        ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
        ctx.fillRect(0, 0, W, H);
      } else if (mapId === 'cave') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#1e3a8a'); grad.addColorStop(0.5, '#15803d'); grad.addColorStop(1, '#166534');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    }
    // Soft contact shadows on the two dirt arena circles
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(690, 294, 88, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(270, 372, 112, 28, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawBattleHudCard(ctx, x, y, w, h, inst, isAlly, teamDots = null) {
    const sp = getSpecies(inst.speciesId);
    ctx.save();
    ctx.fillStyle = 'rgba(9, 14, 26, 0.9)';
    ctx.strokeStyle = isAlly ? '#2dd4bf' : '#475569';
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    // Name & Level
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    const ownedTag = !isAlly && isSpeciesOwned(inst.speciesId) ? ' 💎' : '';
    ctx.fillText(sp.name + (inst.isShiny ? ' ✨' : '') + ownedTag, x + 12, y + 21);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Lv.' + inst.level, x + w - 12, y + 21);

    // Status badge
    if (inst.status && STATUS_INFO[inst.status]) {
      const st = STATUS_INFO[inst.status];
      ctx.fillStyle = st.color;
      ctx.fillRect(x + w - 76, y + 26, 64, 15);
      ctx.fillStyle = '#090e1a';
      ctx.font = 'bold 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(st.label, x + w - 44, y + 37);
    }

    // Smooth HP Bar
    const dispHp = isAlly ? battleState.allyDisplayHp : battleState.enemyDisplayHp;
    const ratio = Math.max(0, Math.min(1, dispHp / Math.max(1, inst.stats.maxHp)));
    const barW = w - 24;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 12, y + 46, barW, 12);
    ctx.fillStyle = ratio > 0.5 ? '#22c55e' : ratio >= 0.2 ? '#eab308' : '#ef4444';
    ctx.fillRect(x + 12, y + 46, barW * ratio, 12);

    if (isAlly) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 11.5px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(Math.ceil(dispHp) + ' / ' + inst.stats.maxHp + ' HP', x + w - 12, y + 74);

      // EXP Bar at bottom edge
      const expRatio = Math.max(0, Math.min(1, (inst.exp || 0) / Math.max(1, inst.expToNext || 50)));
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 2, y + h - 6, w - 4, 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x + 2, y + h - 6, (w - 4) * expRatio, 4);
    }

    // Solo enemy team dots
    if (!isAlly && Array.isArray(teamDots) && teamDots.length > 1) {
      teamDots.forEach((m, i) => {
        ctx.beginPath();
        ctx.arc(x + 18 + i * 16, y + 33, 5, 0, Math.PI * 2);
        ctx.fillStyle = m.hp > 0 ? '#2dd4bf' : '#475569';
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  function renderBattleFrame(now = performance.now()) {
    if (!battleState) return;
    const c = document.getElementById('ltBattleCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const W = c.width, H = c.height;
    const dt = Math.min(50, now - (battleState.lastFrameTime || now));
    battleState.lastFrameTime = now;

    // Smooth HP tweening
    battleState.allyDisplayHp += (battleState.ally.hp - battleState.allyDisplayHp) * Math.min(1, dt * 0.012);
    battleState.enemyDisplayHp += (battleState.enemy.hp - battleState.enemyDisplayHp) * Math.min(1, dt * 0.012);
    if (battleState.allyAppearT < 1) battleState.allyAppearT = Math.min(1, battleState.allyAppearT + dt / 320);
    if (battleState.enemyAppearT < 1) battleState.enemyAppearT = Math.min(1, battleState.enemyAppearT + dt / 320);

    battleState.allyRig.update(dt);
    battleState.enemyRig.update(dt);
    if (battleState.enemyFlash > 0) battleState.enemyFlash -= dt / 1000;
    if (battleState.allyFlash > 0) battleState.allyFlash -= dt / 1000;

    ctx.clearRect(0, 0, W, H);
    const sx = battleState.shake > 0.3 ? (Math.random() - 0.5) * battleState.shake * 2 : 0;
    const sy = battleState.shake > 0.3 ? (Math.random() - 0.5) * battleState.shake * 2 : 0;
    if (battleState.shake > 0) battleState.shake *= 0.85;

    ctx.save();
    ctx.translate(sx, sy);
    drawArenaBiome(ctx, W, H, battleState.currentMap);

    // Draw Enemy (Top-Right dirt platform) & Ally (Bottom-Left dirt platform)
    const eAlpha = (battleState.enemyFlash > 0 && Math.floor(battleState.enemyFlash * 20) % 2 === 0 ? 0.28 : 1) * (battleState.throwAnim ? 0.25 : 1);
    const eScale = 148 * (0.4 + 0.6 * battleState.enemyAppearT);
    const enemyInfo = battleState.enemyRig.drawAt(ctx, 690, 294, eScale, -1, eAlpha);

    const aAlpha = battleState.allyFlash > 0 && Math.floor(battleState.allyFlash * 20) % 2 === 0 ? 0.28 : 1;
    const aScale = 182 * (0.4 + 0.6 * battleState.allyAppearT);
    const allyInfo = battleState.allyRig.drawAt(ctx, 270, 372, aScale, 1, aAlpha);

    // Active Move VFX (pinned accurately to opponent center=242/320 so ground=294/372)
    if (battleState.activeMove) {
      if (battleState.activeVfxFrom === 'ally' && allyInfo) {
        battleState.allyRig.drawStageVfx(ctx, battleState.activeMove, allyInfo.pose, allyInfo.t, 270, 320, 690, 242);
      } else if (battleState.activeVfxFrom === 'enemy' && enemyInfo) {
        battleState.enemyRig.drawStageVfx(ctx, battleState.activeMove, enemyInfo.pose, enemyInfo.t, 690, 242, 270, 320);
      }
    }

    // Flying Seal Capture Animation
    if (battleState.throwAnim) {
      const ta = battleState.throwAnim;
      ta.progress = Math.min(1, ta.progress + dt / 550);
      const im = getSealImage(ta.seal);
      let bx = 690, by = 240;
      if (ta.phase === 'fly') {
        const t = ta.progress;
        bx = 270 + (690 - 270) * t;
        by = 310 + (240 - 310) * t - Math.sin(t * Math.PI) * 140;
      } else {
        bx = 690 + Math.sin(now * 0.03) * 8;
        by = 240;
      }
      if (im && im.complete) {
        ctx.drawImage(im, bx - 22, by - 22, 44, 44);
      }
    }

    if (battleState.popup && battleState.popup.timer > 0) {
      battleState.popup.timer -= dt / 1000;
      battleState.popup.y -= 0.7;
      ctx.font = '900 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 4;
      ctx.strokeText(battleState.popup.text, battleState.popup.x, battleState.popup.y);
      ctx.fillStyle = battleState.popup.color;
      ctx.fillText(battleState.popup.text, battleState.popup.x, battleState.popup.y);
    }
    ctx.restore();

    drawBattleHudCard(ctx, 24, 18, 290, 68, battleState.enemy, false, battleState.battleType === 'solo' ? battleState.enemyTeam : null);
    drawBattleHudCard(ctx, 635, 366, 300, 86, battleState.ally, true, null);
    requestAnimationFrame(renderBattleFrame);
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'p' && !battleState) openModalTab('dex');
  });

  window.addEventListener('linh-thu-data-ready', () => {
    ensurePartyInitialized();
    getRegistry().forEach((m) => getSprite(m.id));
  });

  window.LinhThuSystem = {
    startSoloBattle,
    setActive(idx) {
      activePartyIdx = idx;
      renderPartyList();
      if (typeof renderPixelmonSidebar === 'function') renderPixelmonSidebar();
    },
    selectSidebarSlot(idx) {
      activePartyIdx = idx;
      if (typeof renderPixelmonSidebar === 'function') renderPixelmonSidebar();
    },
    inspectParty(idx) {
      const p = party[idx];
      if (!p) return;
      ensureCombatFields(p);
      dexSelectedId = p.speciesId;
      dexVariant = p.variant || (p.isShiny ? 'shiny' : 'normal');
      dexSampleIvs = { ...p.ivs };
      dexSampleNature = p.nature;
      dexSampleEvs = { ...p.evs };
      updateDexVariantButtons();
      openModalTab('dex');
      loadDexMonster(p.speciesId);
    },
    update(dt, currentMap, player, isPaused, isInsideRealTallGrass) {
      if (currentMap) lastKnownMap = currentMap;
      mountUI();
      if (!document.getElementById('pixelmonPartySidebar') && typeof renderPixelmonSidebar === 'function') renderPixelmonSidebar();
      if (encounterCooldown > 0) encounterCooldown = Math.max(0, encounterCooldown - dt);
      if (isPaused || battleState || !player) return;

      inTallGrass = Boolean(isInsideRealTallGrass);

      if (lastPlayerPos && inTallGrass && encounterCooldown <= 0) {
        const moved = Math.hypot(player.x - lastPlayerPos.x, player.y - lastPlayerPos.y);
        if (moved > 0.2 && moved < 40) {
          grassStepAccum += moved;
          if (grassStepAccum >= 14) {
            grassStepAccum = 0;
            if (Math.random() < 0.35) {
              const wild = rollWildEncounter(currentMap);
              startBattle(wild, currentMap);
            }
          }
        }
      } else if (!inTallGrass) {
        grassStepAccum = 0;
      }
      lastPlayerPos = { x: player.x, y: player.y };
    },
    collectRenderables(renderables, currentMap, ctx, player) {
      // No fake grass patches drawn! Only show indicator when player steps into real map bushes.
      if (inTallGrass && player) {
        renderables.push({
          sortY: player.y + 20,
          draw: () => {
            ctx.save();
            ctx.font = 'bold 4.2px sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = 'rgba(9, 14, 26, 0.9)';
            ctx.strokeText('🌿 Bụi cỏ...', player.x + 8, player.y - 8);
            ctx.fillStyle = '#86efac';
            ctx.fillText('🌿 Bụi cỏ...', player.x + 8, player.y - 8);
            ctx.restore();
          }
        });
      }
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountUI);
  else mountUI();
})();
