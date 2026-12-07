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

  const TYPE_ALIAS_MAP = {
    'THƯỜNG': 'NGUYÊN SƠ',
    'THẢO': 'MỘC',
    'PHI HÀNH': 'PHONG DỰC',
    'PHONG': 'PHONG DỰC',
    'THỔ': 'ĐỊA',
    'ĐẤT': 'ĐỊA',
    'ĐÁ': 'NHAM',
    'VÕ': 'VÕ ĐẠO',
    'MA': 'U LINH'
  };

  function normalizeTypeName(t) {
    if (!t) return 'NGUYÊN SƠ';
    return TYPE_ALIAS_MAP[t] || t;
  }

  function getSpeciesElements(sp) {
    if (!sp) return ['NGUYÊN SƠ'];
    const raw = Array.isArray(sp.elements) && sp.elements.length ? sp.elements : [sp.element || 'NGUYÊN SƠ'];
    const norm = [];
    raw.slice(0, 2).forEach((t) => {
      const n = normalizeTypeName(t);
      if (n && !norm.includes(n)) norm.push(n);
    });
    return norm.length ? norm : ['NGUYÊN SƠ'];
  }

  function formatElementsText(sp) {
    return getSpeciesElements(sp).join(' • ');
  }

  function getEvolveTarget(speciesId) {
    const sp = getSpecies(speciesId);
    if (sp && sp.evolveTo && typeof sp.evolveLevel === 'number') {
      return { to: sp.evolveTo, lv: sp.evolveLevel };
    }
    return null;
  }

  function getEvolutionChain(speciesId) {
    const reg = getRegistry();
    let cur = getSpecies(speciesId);
    if (!cur) return [];
    const seen = new Set();
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      const prev = reg.find((m) => m.evolveTo === cur.id);
      if (!prev) break;
      cur = prev;
    }
    const chain = [];
    const walked = new Set();
    while (cur && !walked.has(cur.id)) {
      walked.add(cur.id);
      chain.push({ species: cur, lvToNext: cur.evolveLevel || null });
      cur = cur.evolveTo ? getSpecies(cur.evolveTo) : null;
    }
    return chain;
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
    const stage = sp.evolutionStage || (sp.evolveLevel ? 1 : 2);
    if (stage === 1) return { [sorted[0]]: 1 };
    if (stage === 2) return { [sorted[0]]: 2 };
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
    const stage = sp.evolutionStage || (sp.evolveLevel ? 1 : 2);
    if (stage === 1) return 64;
    if (stage === 2) return 142;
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
  const dexSeen = new Set(['001_hat_lua']);
  const dexCaught = new Set(['001_hat_lua']);
  let hasLoadedSave = false;

  function getLinhThuFallbackKey() {
    try {
      const raw = localStorage.getItem('game2d_profile_v1');
      if (raw) {
        const prof = JSON.parse(raw);
        if (prof && prof.id) return 'game2d_linhthu_v1_' + prof.id;
      }
    } catch (e) {}
    return 'game2d_linhthu_v1_guest';
  }

  function markDexSeen(speciesId) {
    if (speciesId && getSpecies(speciesId)) dexSeen.add(speciesId);
  }

  function markDexCaught(speciesId) {
    if (speciesId && getSpecies(speciesId)) {
      dexSeen.add(speciesId);
      dexCaught.add(speciesId);
    }
  }

  function exportSaveData() {
    ensurePartyInitialized();
    return {
      party: party.map((p) => {
        ensureCombatFields(p);
        return {
          uid: p.uid,
          speciesId: p.speciesId,
          variant: p.variant || (p.isShiny ? 'shiny' : 'normal'),
          isShiny: Boolean(p.isShiny || p.variant === 'shiny'),
          ivs: { ...p.ivs },
          evs: { ...p.evs },
          nature: p.nature || 'hardy',
          level: p.level,
          exp: p.exp || 0,
          expToNext: p.expToNext || expNeededForNextLevel(p.level),
          hp: p.hp,
          status: p.status || null
        };
      }),
      activePartyIdx,
      dexSeen: Array.from(dexSeen),
      dexCaught: Array.from(dexCaught)
    };
  }

  function importSaveData(saved) {
    if (!saved || typeof saved !== 'object') return false;
    hasLoadedSave = true;
    if (Array.isArray(saved.dexSeen)) saved.dexSeen.forEach((id) => markDexSeen(id));
    if (Array.isArray(saved.dexCaught)) saved.dexCaught.forEach((id) => markDexCaught(id));

    if (Array.isArray(saved.party) && saved.party.length > 0) {
      party.length = 0;
      saved.party.forEach((raw) => {
        if (!raw || !getSpecies(raw.speciesId)) return;
        const v = raw.variant || (raw.isShiny ? 'shiny' : 'normal');
        const lv = Math.max(1, Math.min(50, Number(raw.level || 5)));
        const ivs = raw.ivs ? { ...raw.ivs } : rollIVs(v);
        const evs = raw.evs ? { ...createZeroEVs(), ...raw.evs } : createZeroEVs();
        const nature = raw.nature || rollNature();
        const st = calcStats(raw.speciesId, lv, ivs, v, evs, nature);
        const inst = {
          uid: raw.uid || ('lt_' + Math.random().toString(36).slice(2, 8)),
          speciesId: raw.speciesId,
          variant: v,
          isShiny: v === 'shiny',
          ivs,
          evs,
          nature,
          level: lv,
          exp: Number.isFinite(raw.exp) ? Math.max(0, raw.exp) : 0,
          expToNext: expNeededForNextLevel(lv),
          hp: Number.isFinite(raw.hp) ? Math.max(0, Math.min(st.maxHp, raw.hp)) : st.maxHp,
          stats: st,
          status: raw.status || null
        };
        ensureCombatFields(inst);
        markDexCaught(inst.speciesId);
        party.push(inst);
      });
      activePartyIdx = Number.isFinite(saved.activePartyIdx)
        ? Math.max(0, Math.min(Math.max(0, party.length - 1), saved.activePartyIdx))
        : 0;
    }

    const hudBtn = document.getElementById('linhThuHudBtn');
    if (hudBtn) hudBtn.textContent = `🐾 Linh Thú (${party.length || 1})`;
    if (typeof renderPixelmonSidebar === 'function') renderPixelmonSidebar();
    if (document.getElementById('ltDexList')) renderDexList();
    return true;
  }

  function persistLinhThuSave() {
    try {
      const data = exportSaveData();
      localStorage.setItem(getLinhThuFallbackKey(), JSON.stringify(data));
      if (typeof window.savePlayerToStorage === 'function') {
        window.savePlayerToStorage(true);
      }
    } catch (e) {}
  }

  function ensurePartyInitialized() {
    if (!hasLoadedSave && party.length === 0) {
      hasLoadedSave = true;
      try {
        const raw = localStorage.getItem(getLinhThuFallbackKey());
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.party) && parsed.party.length > 0) {
            importSaveData(parsed);
            return;
          }
        }
      } catch (e) {}
    }
    if (party.length === 0 && getSpecies('001_hat_lua')) {
      party.push(createInstance('001_hat_lua', 5));
      markDexCaught('001_hat_lua');
    }
  }

  // Uses game-core.js's exact `currPlayerGrassTiles.size > 0` (the real swaying 3-layer tall grass / reed bushes!)

  const ENCOUNTER_TABLES = {
    home: [
      { speciesId: '001_hat_lua', minLv: 3, maxLv: 5, weight: 14 },
      { speciesId: '004_kien_lua', minLv: 4, maxLv: 6, weight: 12 },
      { speciesId: '007_nghe', minLv: 4, maxLv: 6, weight: 10 },
      { speciesId: '011_ca_vien_chien', minLv: 4, maxLv: 6, weight: 10 },
      { speciesId: '013_vu_sua', minLv: 4, maxLv: 7, weight: 9 },
      { speciesId: '017_huyt', minLv: 4, maxLv: 7, weight: 9 },
      { speciesId: '025_heo_dat', minLv: 4, maxLv: 7, weight: 9 },
      { speciesId: '028_phao', minLv: 4, maxLv: 7, weight: 8 },
      { speciesId: '031_mang', minLv: 4, maxLv: 7, weight: 9 },
      { speciesId: '037_meo_mun', minLv: 5, maxLv: 8, weight: 6 },
      { speciesId: '040_lon_cap_nach', minLv: 6, maxLv: 9, weight: 4 }
    ],
    forest: [
      { speciesId: '001_hat_lua', minLv: 5, maxLv: 9, weight: 8 },
      { speciesId: '004_kien_lua', minLv: 6, maxLv: 10, weight: 8 },
      { speciesId: '013_vu_sua', minLv: 6, maxLv: 10, weight: 7 },
      { speciesId: '019_la_ngon', minLv: 7, maxLv: 12, weight: 8 },
      { speciesId: '023_tuat_da', minLv: 7, maxLv: 12, weight: 8 },
      { speciesId: '027_trai_dau_bay', minLv: 8, maxLv: 13, weight: 7 },
      { speciesId: '031_mang', minLv: 6, maxLv: 11, weight: 8 },
      { speciesId: '034_con_duong', minLv: 8, maxLv: 13, weight: 7 },
      { speciesId: '036_cap_nong_cap_nia', minLv: 10, maxLv: 15, weight: 6 },
      { speciesId: '037_meo_mun', minLv: 8, maxLv: 13, weight: 7 },
      { speciesId: '039_coc', minLv: 9, maxLv: 14, weight: 7 },
      { speciesId: '015_vovinam', minLv: 10, maxLv: 15, weight: 5 },
      { speciesId: '016_hong_treo_gio', minLv: 10, maxLv: 15, weight: 4 },
      { speciesId: '032_tre', minLv: 16, maxLv: 20, weight: 4 },
      { speciesId: '293_dao_suong', minLv: 7, maxLv: 12, weight: 5 },
      { speciesId: '296_linh_dien', minLv: 8, maxLv: 13, weight: 5 },
      { speciesId: '299_da_vang', minLv: 9, maxLv: 14, weight: 5 },
      { speciesId: '301_nom_doc', minLv: 8, maxLv: 13, weight: 5 },
      { speciesId: '304_bep_kieng', minLv: 7, maxLv: 12, weight: 5 },
      { speciesId: '306_soc_dang', minLv: 7, maxLv: 12, weight: 5 },
      { speciesId: '313_bao_tuyet', minLv: 8, maxLv: 13, weight: 5 },
      { speciesId: '316_thach_suong', minLv: 9, maxLv: 14, weight: 5 },
      { speciesId: '318_loc_ban', minLv: 7, maxLv: 12, weight: 6 },
      { speciesId: '320_te_coi', minLv: 7, maxLv: 12, weight: 6 },
      { speciesId: '331_duong_suong', minLv: 8, maxLv: 13, weight: 5 },
      { speciesId: '334_dinh_ti', minLv: 7, maxLv: 12, weight: 6 },
      { speciesId: '338_roi_moc_kiem', minLv: 12, maxLv: 18, weight: 4 },
      { speciesId: '339_roi_moc_ky', minLv: 12, maxLv: 18, weight: 4 },
      { speciesId: '340_roi_moc_xa', minLv: 12, maxLv: 18, weight: 4 },
      { speciesId: '341_thanh_long', minLv: 7, maxLv: 12, weight: 6 },
      { speciesId: '344_chen_bang', minLv: 7, maxLv: 12, weight: 6 },
      { speciesId: '337_thien_hac', minLv: 30, maxLv: 35, weight: 1 },
      { speciesId: '038_linh_mieu', minLv: 20, maxLv: 24, weight: 3 },
      { speciesId: '033_tre_tram_dot', minLv: 32, maxLv: 34, weight: 3 }
    ],
    lake: [
      { speciesId: '007_nghe', minLv: 5, maxLv: 9, weight: 12 },
      { speciesId: '011_ca_vien_chien', minLv: 6, maxLv: 11, weight: 12 },
      { speciesId: '290_chum_mua', minLv: 5, maxLv: 9, weight: 12 },
      { speciesId: '308_rai_u', minLv: 6, maxLv: 11, weight: 9 },
      { speciesId: '310_vit_non', minLv: 6, maxLv: 11, weight: 9 },
      { speciesId: '323_co_con', minLv: 6, maxLv: 11, weight: 9 },
      { speciesId: '326_sa_loi', minLv: 7, maxLv: 12, weight: 8 },
      { speciesId: '329_loi_cau', minLv: 8, maxLv: 13, weight: 7 },
      { speciesId: '021_thoi_loi', minLv: 7, maxLv: 12, weight: 12 },
      { speciesId: '022_ca_da', minLv: 9, maxLv: 14, weight: 9 },
      { speciesId: '030_thuong_luong', minLv: 14, maxLv: 20, weight: 7 },
      { speciesId: '008_suu_nhi', minLv: 16, maxLv: 20, weight: 8 },
      { speciesId: '291_lu_nuoc', minLv: 16, maxLv: 20, weight: 8 },
      { speciesId: '012_ca_kho_to', minLv: 18, maxLv: 22, weight: 8 },
      { speciesId: '014_ma_vu_dai', minLv: 20, maxLv: 24, weight: 6 },
      { speciesId: '026_heo_vang', minLv: 18, maxLv: 22, weight: 5 },
      { speciesId: '029_phao_tet', minLv: 22, maxLv: 26, weight: 3 },
      { speciesId: '009_trau_nuoc', minLv: 32, maxLv: 34, weight: 3 }
    ]
  };

  const VARIANT_ODDS_BY_BIOME = {
    home: { shiny: 0.025, shadow: 0.035 },
    forest: { shiny: 0.035, shadow: 0.055 },
    lake: { shiny: 0.045, shadow: 0.065 }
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
    // Biome-based rare variant odds: Shiny & Shadow in tall grass
    const odds = VARIANT_ODDS_BY_BIOME[biome] || VARIANT_ODDS_BY_BIOME.home;
    const roll = Math.random();
    const variant = roll < odds.shiny ? 'shiny' : roll < (odds.shiny + odds.shadow) ? 'shadow' : 'normal';
    return { id: 'enc_' + Date.now(), speciesId: pick.speciesId, level, variant };
  }

  let inTallGrass = false;
  let lastPlayerPos = null;
  let grassStepAccum = 0;
  let encounterCooldown = 0;
  let pendingEncounter = null; // { wild, map, timer, duration }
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
  let dexSearchQuery = '';
  let dexTypeFilter = 'all';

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
    modal.style.cssText = 'display:none;position:fixed;inset:0;z-index:9999;background:rgba(6,10,18,0.92);backdrop-filter:blur(6px);align-items:center;justify-content:center;padding:12px;font-family:"Inter","Segoe UI",system-ui,-apple-system,sans-serif;color:#f1f5f9;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility';
    modal.innerHTML = `
      <style id="ltDexStyles">
        #linhThuModal * { box-sizing: border-box; }
        #linhThuModal ::-webkit-scrollbar { width: 6px; height: 6px; }
        #linhThuModal ::-webkit-scrollbar-track { background: #0b121e; border-radius: 99px; }
        #linhThuModal ::-webkit-scrollbar-thumb { background: #334155; border-radius: 99px; }
        #linhThuModal ::-webkit-scrollbar-thumb:hover { background: #475569; }
        #ltDexSearch::placeholder { color: #64748b; }
        #ltDexSearch:focus { border-color: #2dd4bf !important; box-shadow: 0 0 0 2px rgba(45,212,191,0.2); }
      </style>
      <div id="ltModalCard" style="background:#0f172a;border:2px solid #2dd4bf;border-radius:16px;max-width:1100px;width:100%;max-height:92vh;display:flex;flex-direction:column;padding:14px;box-shadow:0 24px 60px rgba(0,0,0,0.8)">
        <div id="ltModalHeader" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;flex-shrink:0">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <strong id="ltModalTitle" style="font-size:15px;color:#5eead4">🐾 LINH THÚ &amp; TỪ ĐIỂN</strong>
            <div id="ltTabBar" style="display:flex;gap:6px">
              <button id="ltTabDex" style="background:#0d9488;color:#fff;border:none;border-radius:7px;padding:5px 11px;font-weight:700;font-size:12px;cursor:pointer">📖 Từ Điển &amp; Preview 20-Frame</button>
              <button id="ltTabParty" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:7px;padding:5px 11px;font-weight:700;font-size:12px;cursor:pointer">🎒 Đội Hình</button>
              <button id="ltTabTypes" style="background:#1e293b;color:#fde047;border:1px solid #475569;border-radius:7px;padding:5px 11px;font-weight:700;font-size:12px;cursor:pointer">⚡ Bảng Hệ</button>
              <button id="ltTabSpine" style="background:#1e293b;color:#38bdf8;border:1px solid #475569;border-radius:7px;padding:5px 11px;font-weight:700;font-size:12px;cursor:pointer">🌀 Kho Spine FX (155)</button>
              <button id="ltTabSkills" style="background:#1e293b;color:#4ade80;border:1px solid #475569;border-radius:7px;padding:5px 11px;font-weight:700;font-size:12px;cursor:pointer">📚 Kho Chiêu (186)</button>
              <button id="ltTabSolo" style="background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;border:1px solid #a78bfa;border-radius:7px;padding:5px 11px;font-weight:800;font-size:12px;cursor:pointer">⚔️ Đấu Solo (Trainer)</button>
            </div>
          </div>
          <button id="ltCloseBtn" style="background:#1e293b;color:#cbd5e1;border:1px solid #475569;border-radius:8px;padding:5px 11px;cursor:pointer;font-weight:700">✖ Đóng</button>
        </div>

        <!-- BATTLE VIEW (70% ARENA / 30% BOTTOM CONSOLE) -->
        <div id="ltBattleView" style="display:none;flex:1;min-height:0;flex-direction:column;gap:8px">
          <style id="ltBattleUiStyles">
            .lt-cmd-btn { transition: transform 0.12s ease, filter 0.12s ease, box-shadow 0.12s ease; }
            .lt-cmd-btn:hover:not(:disabled) { transform: translateY(-2px); filter: brightness(1.12); }
            .lt-cmd-btn:active:not(:disabled) { transform: translateY(1px); filter: brightness(0.95); }
            @keyframes ltCaretBlink { 0%, 100% { opacity: 1; transform: translateY(0); } 50% { opacity: 0.35; transform: translateY(2px); } }
            .lt-log-caret { display:inline-block; animation: ltCaretBlink 0.9s infinite; color:#2dd4bf; font-size:11px; margin-left:4px; }
          </style>
          <div style="flex:7;min-height:0;position:relative;display:flex;border-radius:14px;overflow:hidden;border:2px solid #293852;box-shadow:inset 0 0 24px rgba(0,0,0,0.45)">
            <canvas id="ltBattleCanvas" width="960" height="420" style="width:100%;height:100%;object-fit:fill;background:#0b1322;display:block"></canvas>
            <canvas id="ltBattleSpineOverlay" width="960" height="420" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></canvas>
          </div>
          <div style="flex:3;min-height:158px;display:flex;gap:10px;align-items:stretch">
            <div style="flex:0 0 43%;background:linear-gradient(180deg,#0f172a 0%,#080d19 100%);border:2px solid #38bdf866;box-shadow:inset 0 0 0 2px #090e1a, 0 4px 12px rgba(0,0,0,0.4);border-radius:12px;padding:10px 14px;display:flex;flex-direction:column;justify-content:space-between;gap:6px;overflow:hidden;position:relative">
              <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1e293b;padding-bottom:4px;margin-bottom:2px">
                <span style="font-size:10px;font-weight:900;letter-spacing:0.8px;color:#5eead4;text-transform:uppercase">📜 Nhật ký chiến đấu</span>
                <span class="lt-log-caret">▼</span>
              </div>
              <div id="ltLog" style="font-size:13.5px;line-height:1.45;color:#f8fafc;font-weight:700;overflow-y:auto;flex:1;text-shadow:0 1px 2px rgba(0,0,0,0.8)"></div>
              <div id="ltCatchInfo" style="padding:5px 8px;background:#0b1324;border:1px solid #1e293b;border-radius:7px;font-size:11px;color:#cbd5e1;display:none;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px"></div>
            </div>
            <div id="ltCommandPanel" style="flex:1;background:linear-gradient(180deg,#131c2e 0%,#0b111e 100%);border:2px solid #334155;box-shadow:inset 0 0 0 2px #090e1a, 0 4px 12px rgba(0,0,0,0.4);border-radius:12px;padding:9px;display:flex;flex-direction:column;min-width:0;overflow-y:auto"></div>
          </div>
        </div>

        <!-- PARTY VIEW -->
        <div id="ltPartyView" style="display:none;max-height:72vh;overflow-y:auto"></div>

        <!-- TYPE CHART VIEW -->
        <div id="ltTypesView" style="display:none;max-height:74vh;overflow-y:auto;flex-direction:column;gap:10px"></div>

        <!-- SPINE VFX ARCHIVE VIEW -->
        <div id="ltSpineView" style="display:none;flex:1;min-height:0"></div>

        <!-- SKILL LIBRARY VIEW -->
        <div id="ltSkillsView" style="display:none;max-height:74vh;overflow:hidden;flex-direction:column;gap:8px"></div>

        <!-- UNIFIED DEX & 20-FRAME PREVIEW VIEW -->
        <div id="ltDexView" style="display:none;flex:1;min-height:0;grid-template-columns:255px 1fr 305px;gap:10px;overflow:hidden">
          <div style="background:#111927;border:1px solid #24344d;border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:6px;min-height:0;max-height:69vh">
            <div id="ltDexProgress" style="display:flex;justify-content:space-between;align-items:center;background:#090e1a;border:1px solid #1e293b;border-radius:6px;padding:4px 8px;font-size:10.5px;font-weight:700;color:#cbd5e1">
              <span>👁️ Gặp: <strong style="color:#38bdf8">1/165</strong></span>
              <span>🎯 Bắt: <strong style="color:#4ade80">1/165</strong></span>
            </div>
            <div style="display:flex;align-items:center;gap:5px">
              <input id="ltDexSearch" type="search" placeholder="🔍 Tìm tên hoặc mã (#145)..." style="flex:1;min-width:0;background:#090e1a;color:#f8fafc;border:1px solid #334155;border-radius:7px;padding:5px 8px;font-size:11.5px;font-weight:600;outline:none" />
              <span id="ltDexCount" style="font-size:10px;font-weight:800;color:#5eead4;background:#0f292a;border:1px solid #134e4a;border-radius:6px;padding:4px 6px;white-space:nowrap">165/165</span>
            </div>
            <div id="ltDexTypePills" style="display:flex;gap:3px;flex-wrap:wrap"></div>
            <div id="ltDexList" style="flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:4px;padding-right:2px"></div>
          </div>
          <div style="background:#111927;border:1px solid #24344d;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
              <div>
                <strong id="ltDexTitle" style="font-size:15px">#001 Hạt Lúa</strong>
                <div id="ltDexStats" style="font-size:11px;color:#94a3b8;margin-top:2px"></div>
                <div id="ltDexEvoChain" style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:5px"></div>
              </div>
              <div style="display:flex;gap:5px;align-items:center">
                <button id="ltDexPause" style="background:#1e293b;color:#fff;border:1px solid #334155;border-radius:6px;padding:4px 8px;font-size:11px;cursor:pointer">⏸️</button>
                <button id="ltDexFlip" style="background:#1e293b;color:#fff;border:1px solid #334155;border-radius:6px;padding:4px 8px;font-size:11px;cursor:pointer">↔️</button>
                <button id="ltDexShiny" style="background:#1e293b;color:#fde047;border:1px solid #334155;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer">✨ Shiny</button>
                <button id="ltDexShadow" style="background:#1e293b;color:#c084fc;border:1px solid #334155;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:700;cursor:pointer">🌑 Shadow</button>
                <label style="font-size:11px;color:#cbd5e1;cursor:pointer"><input type="checkbox" id="ltDexMesh" /> 🦴 Lưới</label>
              </div>
            </div>
            <div style="position:relative;width:100%;height:300px">
              <canvas id="ltDexCanvas" width="520" height="360" style="width:100%;height:100%;object-fit:contain;border-radius:8px;border:1px solid #24344d;background:radial-gradient(circle at 50% 60%,#244a38 0%,#0d1c16 80%);display:block"></canvas>
              <canvas id="ltDexSpineOverlay" width="520" height="360" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:8px"></canvas>
            </div>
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
            <div id="ltDexDesc" style="font-size:11px;color:#94a3b8;min-height:16px"></div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    if (!document.getElementById('ltEncounterTransition')) {
      const tr = document.createElement('div');
      tr.id = 'ltEncounterTransition';
      tr.style.cssText = 'display:none;position:fixed;inset:0;z-index:10050;pointer-events:none;overflow:hidden';
      tr.innerHTML = `
        <div id="ltTrFlash" style="position:absolute;inset:0;background:#ffffff;opacity:0"></div>
        <div id="ltTrTop" style="position:absolute;left:0;right:0;top:0;height:0%;background:#050811"></div>
        <div id="ltTrBottom" style="position:absolute;left:0;right:0;bottom:0;height:0%;background:#050811"></div>
        <div id="ltTrBars" style="position:absolute;inset:0;display:flex;flex-direction:column">
          ${Array.from({ length: 8 }, () => '<div class="lt-tr-bar" style="flex:1;background:#050811;transform:scaleX(0);transform-origin:left center"></div>').join('')}
        </div>
      `;
      document.body.appendChild(tr);
    }

    document.getElementById('ltCloseBtn').onclick = closeModal;
    document.getElementById('ltTabDex').onclick = () => openModalTab('dex');
    document.getElementById('ltTabParty').onclick = () => openModalTab('party');
    document.getElementById('ltDexSearch').oninput = (e) => {
      dexSearchQuery = String(e.target.value || '');
      renderDexList();
    };
    document.getElementById('ltTabTypes').onclick = () => openModalTab('types');
    document.getElementById('ltTabSpine').onclick = () => openModalTab('spine');
    document.getElementById('ltTabSkills').onclick = () => openModalTab('skills');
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
    if (battleSpinePlayer) battleSpinePlayer.stop();
    if (dexSpinePlayer) dexSpinePlayer.stop();
    if (window.LinhThuData?.stopSpineVfxBrowser) window.LinhThuData.stopSpineVfxBrowser();
    const modal = document.getElementById('linhThuModal');
    if (modal) modal.style.display = 'none';
  }

  function renderPixelmonSidebar() {
    try {
      ensurePartyInitialized();
      const spMap = (typeof SPECIES !== 'undefined') ? SPECIES : ((window.LinhThuRegistry && window.LinhThuRegistry.SPECIES) || {});
      let sb = document.getElementById('pixelmonPartySidebar');
      if (!sb) {
        sb = document.createElement('div');
        sb.id = 'pixelmonPartySidebar';
        sb.style.cssText = 'position:fixed;left:10px;top:50%;transform:translateY(-50%);z-index:250;display:flex;flex-direction:column;gap:6px;pointer-events:auto;font-family:Segoe UI,system-ui,sans-serif;';
        document.body.appendChild(sb);
      }
      let html = '';
      for (let i = 0; i < 6; i++) {
        const p = party[i];
        const sp = p ? getSpecies(p.speciesId) : null;
        if (p && sp) {
        const maxHp = (p.stats && p.stats.maxHp) ? p.stats.maxHp : 50;
        const curHp = Math.max(0, Math.min(maxHp, typeof p.hp === 'number' ? p.hp : maxHp));
        const hpPct = Math.round((curHp / maxHp) * 100);
        const hpColor = hpPct > 50 ? '#22c55e' : (hpPct > 20 ? '#eab308' : '#ef4444');
        const isActive = (i === activePartyIdx);
        html += `<div onclick="window.LinhThuSystem.selectSidebarSlot(${i})" title="${sp.name} Lv.${p.level} (HP: ${curHp}/${maxHp}) - Bấm để chọn ra trận" style="width:142px;display:flex;align-items:center;gap:7px;padding:5px 7px;border-radius:10px;cursor:pointer;background:${isActive ? 'rgba(13,148,136,0.38)' : 'rgba(15,23,42,0.9)'};border:${isActive ? '1.5px solid #2dd4bf' : '1px solid rgba(148,163,184,0.28)'};box-shadow:${isActive ? '0 0 12px rgba(45,212,191,0.35)' : '0 3px 10px rgba(0,0,0,0.4)'};">
          <img src="${sp.baseImage}" style="width:28px;height:28px;object-fit:contain;image-rendering:pixelated;flex-shrink:0;" />
          <div style="flex:1;min-width:0;">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:700;color:#f8fafc;">
              <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${sp.name}</span>
              <span style="color:#fde047;font-size:10px;margin-left:3px;">Lv.${p.level}</span>
            </div>
            <div style="width:100%;height:5px;background:rgba(15,23,42,0.9);border-radius:99px;overflow:hidden;margin-top:3px;border:1px solid rgba(148,163,184,0.2);">
              <div style="width:${hpPct}%;height:100%;background:${hpColor};transition:width 0.25s;"></div>
            </div>
          </div>
        </div>`;
      } else {
        html += `<div style="width:142px;height:38px;border-radius:10px;background:rgba(15,23,42,0.42);border:1px dashed rgba(148,163,184,0.25);display:flex;align-items:center;justify-content:center;font-size:10px;color:rgba(148,163,184,0.45);">Trống</div>`;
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
    card.style.cssText = 'background:#0f172a;border:2px solid #2dd4bf;border-radius:16px;max-width:1100px;width:100%;max-height:92vh;display:flex;flex-direction:column;padding:14px;box-shadow:0 24px 60px rgba(0,0,0,0.8)';
    document.getElementById('ltTabBar').style.display = 'flex';
    document.getElementById('ltCloseBtn').style.display = 'inline-block';
    document.getElementById('ltBattleView').style.display = 'none';
    document.getElementById('ltPartyView').style.display = tab === 'party' ? 'block' : 'none';
    document.getElementById('ltTypesView').style.display = tab === 'types' ? 'flex' : 'none';
    document.getElementById('ltSpineView').style.display = tab === 'spine' ? 'flex' : 'none';
    document.getElementById('ltSkillsView').style.display = tab === 'skills' ? 'flex' : 'none';
    document.getElementById('ltDexView').style.display = tab === 'dex' ? 'grid' : 'none';
    document.getElementById('ltTabDex').style.background = tab === 'dex' ? '#0d9488' : '#1e293b';
    document.getElementById('ltTabParty').style.background = tab === 'party' ? '#0d9488' : '#1e293b';
    document.getElementById('ltTabTypes').style.background = tab === 'types' ? '#0d9488' : '#1e293b';
    document.getElementById('ltTabSpine').style.background = tab === 'spine' ? '#0d9488' : '#1e293b';
    document.getElementById('ltTabSkills').style.background = tab === 'skills' ? '#0d9488' : '#1e293b';

    if (tab === 'party') renderPartyList();
    if (tab === 'types') {
      if (window.LinhThuData?.renderTypeChartView) window.LinhThuData.renderTypeChartView(document.getElementById('ltTypesView'), document.getElementById('ltModalTitle'));
      else renderTypeChartView();
    }
    if (tab === 'spine' && window.LinhThuData?.renderSpineVfxBrowser) {
      window.LinhThuData.renderSpineVfxBrowser(document.getElementById('ltSpineView'), document.getElementById('ltModalTitle'));
    }
    if (tab === 'skills' && window.LinhThuData?.renderSkillLibraryView) {
      window.LinhThuData.renderSkillLibraryView(document.getElementById('ltSkillsView'), document.getElementById('ltModalTitle'), (moveId) => {
        dexAnimKey = moveId;
        dexPaused = false;
        openModalTab('dex');
      });
    }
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
      const evo = getEvolveTarget(p.speciesId);
      const evoTargetSp = evo ? getSpecies(evo.to) : null;
      const canEvolveNow = Boolean(evo && evoTargetSp && p.level >= evo.lv);
      const evoBadgeHtml = evo && evoTargetSp
        ? (canEvolveNow
          ? `<span style="color:#fde047;font-size:10.5px;font-weight:700">🌟 Đủ cấp tiến hóa thành ${evoTargetSp.name}!</span>`
          : `<span style="color:#94a3b8;font-size:10.5px">🌱 Tiến hóa → ${evoTargetSp.name} ở Lv.${evo.lv} (còn ${evo.lv - p.level} cấp)</span>`)
        : '<span style="color:#a78bfa;font-size:10.5px">👑 Dạng Cuối</span>';
      return `
        <div style="display:flex;align-items:center;gap:12px;padding:10px;margin-bottom:8px;background:#1e293b;border:1px solid ${idx === activePartyIdx ? '#2dd4bf' : '#334155'};border-radius:10px">
          <img src="${sp.baseImage}" style="width:50px;height:50px;object-fit:contain;background:#0f172a;border-radius:8px;padding:4px" />
          <div style="flex:1;min-width:0">
            <div style="font-weight:800;font-size:14px;display:flex;align-items:center;gap:6px;flex-wrap:wrap">${sp.dexNumber} ${sp.name} ${varBadge} <span style="color:#fde047">Lv.${p.level}</span> <span style="background:#0f172a;border:1px solid #334155;border-radius:5px;padding:1px 6px;font-size:10.5px;color:#38bdf8">IV ${ivInfo.pct}% [${ivInfo.grade}]</span> <span style="background:#0f172a;border:1px solid #334155;border-radius:5px;padding:1px 6px;font-size:10.5px;color:#a7f3d0">${nat.name} ${natModText}</span> <span style="font-size:10.5px;color:#fbbf24">EV ${totalEv}/510</span></div>
            <div style="font-size:11.5px;color:#94a3b8;margin-top:2px">HP ${p.hp}/${p.stats.maxHp} • ATK ${p.stats.atk} • DEF ${p.stats.def} • SP.ATK ${p.stats.spAtk} • SP.DEF ${p.stats.spDef} • SPD ${p.stats.spd}</div>
            <div style="display:flex;align-items:center;gap:8px;margin-top:4px;flex-wrap:wrap">
              <div style="flex:1;max-width:160px;height:5px;background:#0f172a;border-radius:3px;overflow:hidden"><div style="width:${expPct}%;height:100%;background:#38bdf8"></div></div>
              <span style="font-size:10px;color:#94a3b8">EXP ${p.exp}/${p.expToNext}</span>
              ${evoBadgeHtml}
            </div>
            <div style="font-size:11px;color:#5eead4;margin-top:2px">Chiêu: ${moves}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:5px">
            <button onclick="window.LinhThuSystem.setActive(${idx})" style="background:${idx === activePartyIdx ? '#0d9488' : '#334155'};color:#fff;border:none;border-radius:8px;padding:6px 11px;font-weight:700;font-size:12px;cursor:pointer">
              ${idx === activePartyIdx ? '✅ Xuất trận' : 'Chọn'}
            </button>
            ${canEvolveNow ? `<button onclick="window.LinhThuSystem.evolvePartyMember(${idx})" style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#090e1a;border:none;border-radius:8px;padding:5px 10px;font-weight:800;font-size:11px;cursor:pointer">🌟 Tiến Hóa</button>` : ''}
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
    [['all', 'Tất cả'], ['level', 'Cấp'], ['evolution', 'Tiến hóa'], ['tm', 'Đĩa TM'], ['hidden', 'Ẩn'], ['pvfx', '🎬 Test PVFX']].forEach(([k, lbl]) => {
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
            const col = window._dexVfxColor || '#2dd4bf';
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - p);
            ctx.strokeStyle = col;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(c.width * 0.5, c.height * 0.55, 16 + p * 54, 0, Math.PI * 2);
            ctx.stroke();
            for (let k = 0; k < 6; k++) {
              const ang = (Math.PI * 2 * k) / 6 + p * 2.2;
              const r = 12 + p * 46;
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.arc(c.width * 0.5 + Math.cos(ang) * r, c.height * 0.55 + Math.sin(ang) * r, 3.5 * (1 - p * 0.6), 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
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

  function stripAccents(str) {
    return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  }

  function renderDexTypePills() {
    const wrap = document.getElementById('ltDexTypePills');
    if (!wrap) return;
    wrap.innerHTML = '';
    const items = [{ id: 'all', short: 'Tất cả', icon: '✨' }, ...ELEMENT_LIST];
    items.forEach((el) => {
      const active = dexTypeFilter === el.id;
      const col = el.id === 'all' ? '#2dd4bf' : (ELEMENT_COLORS[el.id] || '#94a3b8');
      const b = document.createElement('button');
      b.type = 'button';
      b.title = el.id === 'all' ? 'Hiện tất cả 12 hệ' : `Lọc hệ ${el.short}`;
      b.textContent = el.id === 'all' ? '✨ Tất cả' : `${el.icon} ${el.short}`;
      b.style.cssText = `padding:2px 6px;border-radius:5px;font-size:10px;font-weight:700;cursor:pointer;line-height:1.35;border:1px solid ${active ? col : '#24344d'};background:${active ? col : '#0b121e'};color:${active ? '#090e1a' : '#cbd5e1'};transition:all 0.12s`;
      b.onclick = () => {
        dexTypeFilter = (dexTypeFilter === el.id && el.id !== 'all') ? 'all' : el.id;
        renderDexTypePills();
        renderDexList();
      };
      wrap.appendChild(b);
    });
  }

  function renderDexList() {
    const reg = getRegistry();
    const listEl = document.getElementById('ltDexList');
    const countEl = document.getElementById('ltDexCount');
    if (!listEl) return;

    const q = stripAccents(dexSearchQuery.trim());
    const filtered = reg.filter((m) => {
      const els = getSpeciesElements(m);
      if (dexTypeFilter !== 'all' && !els.includes(dexTypeFilter)) return false;
      if (!q) return true;
      const hay = stripAccents(`${m.dexNumber} ${m.name} ${m.id} ${els.join(' ')}`);
      return hay.includes(q);
    });

    if (countEl) countEl.textContent = `${filtered.length}/${reg.length}`;
    const progEl = document.getElementById('ltDexProgress');
    if (progEl) {
      progEl.innerHTML = `<span>👁️ Gặp: <strong style="color:#38bdf8">${dexSeen.size}/${reg.length}</strong></span><span>🎯 Bắt: <strong style="color:#4ade80">${dexCaught.size}/${reg.length}</strong></span>`;
    }
    listEl.innerHTML = '';

    if (filtered.length === 0) {
      listEl.innerHTML = '<div style="padding:18px 8px;text-align:center;font-size:11.5px;color:#64748b">Không tìm thấy Linh Thú phù hợp.</div>';
      return;
    }

    filtered.forEach((m) => {
      const isSel = m.id === dexSelectedId;
      const els = getSpeciesElements(m);
      const isCaught = dexCaught.has(m.id);
      const isSeen = dexSeen.has(m.id);
      const statusIcon = isCaught ? '<span title="Đã bắt" style="font-size:10px">🎯</span>' : (isSeen ? '<span title="Đã gặp" style="font-size:10px;opacity:0.75">👁️</span>' : '');
      const badges = els.map((e) => {
        const c = ELEMENT_COLORS[e] || '#94a3b8';
        return `<span style="font-size:9px;font-weight:800;padding:1px 5px;border-radius:4px;background:${c}20;color:${c};border:1px solid ${c}55">${e}</span>`;
      }).join('');
      const btn = document.createElement('div');
      btn.style.cssText = `display:flex;align-items:center;gap:8px;padding:5px 7px;border-radius:8px;cursor:pointer;background:${isSel ? '#13303d' : '#162032'};border:1px solid ${isSel ? '#2dd4bf' : 'transparent'};transition:border-color 0.12s`;
      btn.innerHTML = `
        <img src="${m.baseImage}" style="width:32px;height:32px;object-fit:contain;background:#090e1a;border-radius:6px;flex-shrink:0" />
        <div style="min-width:0;flex:1">
          <div style="font-size:12px;font-weight:700;color:#f8fafc;letter-spacing:0.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;justify-content:space-between;align-items:center;gap:4px"><span style="overflow:hidden;text-overflow:ellipsis"><span style="color:#5eead4">${m.dexNumber}</span> ${m.name}</span>${statusIcon}</div>
          <div style="display:flex;gap:3px;flex-wrap:wrap;margin-top:2px">${badges}</div>
        </div>
      `;
      btn.onclick = () => loadDexMonster(m.id);
      listEl.appendChild(btn);
    });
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

    renderDexTypePills();
    renderDexList();

    dexPreviewPlayer = new window.LinhThuData.LinhThuRigPlayer(sp, dexVariant);
    const vTag = dexVariant === 'shiny' ? ' ✨ SHINY' : dexVariant === 'shadow' ? ' 🌑 SHADOW' : '';
    document.getElementById('ltDexTitle').textContent = `${sp.dexNumber} ${sp.name} (${formatElementsText(sp)})${vTag}`;
    document.getElementById('ltDexStats').textContent =
      `HP ${sp.stats.hp} • ATK ${sp.stats.atk} • DEF ${sp.stats.def} • SP.ATK ${sp.stats.spAtk} • SP.DEF ${sp.stats.spDef} • SPD ${sp.stats.spd}`;

    const evoEl = document.getElementById('ltDexEvoChain');
    if (evoEl) {
      evoEl.innerHTML = '';
      const chain = getEvolutionChain(sp.id);
      if (chain.length <= 1) {
        evoEl.innerHTML = '<span style="font-size:10.5px;color:#64748b;background:#0b121e;border:1px solid #1e293b;border-radius:6px;padding:2px 7px">✨ Linh thú đơn thể (Không tiến hóa • Max Lv.50)</span>';
      } else {
        chain.forEach((node, idx) => {
          const isCur = node.species.id === sp.id;
          const chip = document.createElement('button');
          chip.style.cssText = `display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:6px;font-size:10.5px;font-weight:700;cursor:pointer;border:1px solid ${isCur ? '#2ec4b6' : '#334155'};background:${isCur ? '#134e4a' : '#0b121e'};color:${isCur ? '#5eead4' : '#cbd5e1'}`;
          chip.innerHTML = `<img src="${node.species.baseImage}" style="width:16px;height:16px;object-fit:contain" /><span>${node.species.dexNumber} ${node.species.name}</span>`;
          chip.onclick = () => loadDexMonster(node.species.id);
          evoEl.appendChild(chip);
          if (idx < chain.length - 1 && node.lvToNext) {
            const arr = document.createElement('span');
            arr.style.cssText = 'font-size:10px;color:#fde047;font-weight:700';
            arr.textContent = `─Lv.${node.lvToNext}▶`;
            evoEl.appendChild(arr);
          }
        });
      }
    }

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
    if (dexFilter === 'pvfx') {
      Object.values(db).forEach((sk) => {
        if (!sk || !sk.pvfx) return;
        const elemColor = ELEMENT_COLORS[sk.type] || '#5eead4';
        const b = document.createElement('button');
        b.style.cssText = `display:flex;justify-content:space-between;align-items:center;text-align:left;background:${dexAnimKey === sk.id ? '#2ec4b6' : '#1e293b'};color:${dexAnimKey === sk.id ? '#091018' : '#f1f5f9'};border:1px solid ${elemColor}88;border-radius:6px;padding:5px 8px;font-size:11px;font-weight:700;cursor:pointer;gap:6px`;
        b.innerHTML = `<span>${sk.name} <small style="opacity:.75">${sk.type}</small></span><span style="color:${dexAnimKey === sk.id ? '#064e3b' : elemColor};font-size:10px;white-space:nowrap">✨ ${sk.pvfx}</span>`;
        b.onclick = () => {
          dexAnimKey = sk.id;
          dexPaused = false;
          document.getElementById('ltDexDesc').innerHTML = `${sk.desc}<br><span style="color:#5eead4;font-weight:700">🎬 PVFX: ${sk.pvfx} (Neo: ${sk.pvfxAnchor || 'center'})</span>`;
          dexPreviewPlayer.play(sk.id, () => { dexAnimKey = 'idle'; }); playDexSpineVfx(sk); playDexSpineVfx(sk);
        };
        skEl.appendChild(b);
      });
    } else {
      (sp.learnset || []).forEach((entry) => {
        if (dexFilter !== 'all' && entry.source !== dexFilter) return;
        const sk = db[entry.moveId];
        if (!sk) return;
        const b = document.createElement('button');
        b.style.cssText = `display:flex;justify-content:space-between;align-items:center;text-align:left;background:${dexAnimKey === sk.id ? '#2ec4b6' : '#1e293b'};color:${dexAnimKey === sk.id ? '#091018' : '#f1f5f9'};border:1px solid #334155;border-radius:6px;padding:5px 8px;font-size:11px;font-weight:700;cursor:pointer;gap:6px`;
        b.innerHTML = `<span style="min-width:0">${sk.name} <small style="opacity:.75">${sk.damageClass} • ${cats[sk.category] || ''}</small><br><small style="color:${dexAnimKey === sk.id ? '#064e3b' : '#5eead4'};font-size:9.5px">✨ ${sk.pvfx || sk.vfx}</small></span><span style="font-size:10px;opacity:.85;white-space:nowrap">${entry.badge}</span>`;
        b.onclick = () => {
          dexAnimKey = sk.id;
          dexPaused = false;
          document.getElementById('ltDexDesc').innerHTML = `${sk.desc}<br><span style="color:#5eead4;font-weight:700">🎬 PVFX: ${sk.pvfx || sk.vfx} (Neo: ${sk.pvfxAnchor || 'center'})</span>`;
          dexPreviewPlayer.play(sk.id, () => { dexAnimKey = 'idle'; }); playDexSpineVfx(sk);
        };
        skEl.appendChild(b);
      });
    }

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
          dexPreviewPlayer.play(sk.id, () => { dexAnimKey = 'idle'; }); playDexSpineVfx(sk);
        };
        allPvfxEl.appendChild(btn);
      });
    }
    dexPreviewPlayer.play(dexAnimKey, () => { dexAnimKey = 'idle'; }); if (db[dexAnimKey]) playDexSpineVfx(db[dexAnimKey]);
  }

  // =========================================================================
  // 1v1 TURN-BASED BATTLE ENGINE (WILD & SOLO MODES + TYPE CHART + PP + EXP)
  // =========================================================================
  const ELEMENT_LIST = [
    { id: 'NGUYÊN SƠ', short: 'Nguyên Sơ', icon: '⚪' },
    { id: 'MỘC', short: 'Mộc', icon: '🌿' },
    { id: 'HỎA', short: 'Hỏa', icon: '🔥' },
    { id: 'THỦY', short: 'Thủy', icon: '💧' },
    { id: 'PHONG DỰC', short: 'Phong Dực', icon: '🪽' },
    { id: 'ĐỊA', short: 'Địa', icon: '⛰️' },
    { id: 'NHAM', short: 'Nham', icon: '🪨' },
    { id: 'ĐỘC', short: 'Độc', icon: '☠️' },
    { id: 'LÔI', short: 'Lôi', icon: '⚡' },
    { id: 'BĂNG', short: 'Băng', icon: '❄️' },
    { id: 'VÕ ĐẠO', short: 'Võ Đạo', icon: '🥋' },
    { id: 'U LINH', short: 'U Linh', icon: '👻' },
    { id: 'KIM', short: 'Kim', icon: '⚙️' }
  ];

  const ELEMENT_COLORS = {
    'NGUYÊN SƠ': '#cbd5e1',
    'MỘC': '#22c55e',
    'HỎA': '#f97316',
    'THỦY': '#38bdf8',
    'PHONG DỰC': '#2dd4bf',
    'ĐỊA': '#d97706',
    'NHAM': '#94a3b8',
    'ĐỘC': '#a855f7',
    'LÔI': '#facc15',
    'BĂNG': '#67e8f9',
    'VÕ ĐẠO': '#3b82f6',
    'U LINH': '#c084fc',
    'KIM': '#a3b1c6'
  };

  const TYPE_CHART = {
    'NGUYÊN SƠ': { 'NHAM': 0.5, 'KIM': 0.5, 'U LINH': 0 },
    'MỘC': { 'THỦY': 2, 'ĐỊA': 2, 'NHAM': 2, 'HỎA': 0.5, 'MỘC': 0.5, 'ĐỘC': 0.5, 'PHONG DỰC': 0.5, 'KIM': 0.5 },
    'HỎA': { 'MỘC': 2, 'BĂNG': 2, 'KIM': 2, 'PHONG DỰC': 1.5, 'THỦY': 0.5, 'HỎA': 0.5, 'NHAM': 0.5 },
    'THỦY': { 'HỎA': 2, 'ĐỊA': 2, 'NHAM': 2, 'THỦY': 0.5, 'MỘC': 0.5 },
    'PHONG DỰC': { 'MỘC': 2, 'VÕ ĐẠO': 2, 'LÔI': 0.5, 'NHAM': 0.5, 'KIM': 0.5 },
    'ĐỊA': { 'HỎA': 2, 'ĐỘC': 2, 'LÔI': 2, 'NHAM': 2, 'KIM': 2, 'MỘC': 0.5, 'PHONG DỰC': 0 },
    'NHAM': { 'HỎA': 2, 'BĂNG': 2, 'PHONG DỰC': 2, 'ĐỊA': 0.5, 'VÕ ĐẠO': 0.5, 'KIM': 0.5 },
    'ĐỘC': { 'MỘC': 2, 'ĐỘC': 0.5, 'ĐỊA': 0.5, 'NHAM': 0.5, 'U LINH': 0.5, 'KIM': 0 },
    'LÔI': { 'THỦY': 2, 'PHONG DỰC': 2, 'MỘC': 0.5, 'LÔI': 0.5, 'ĐỊA': 0 },
    'BĂNG': { 'MỘC': 2, 'ĐỊA': 2, 'PHONG DỰC': 2, 'HỎA': 0.5, 'THỦY': 0.5, 'BĂNG': 0.5, 'KIM': 0.5 },
    'VÕ ĐẠO': { 'NGUYÊN SƠ': 2, 'NHAM': 2, 'BĂNG': 2, 'KIM': 2, 'PHONG DỰC': 0.5, 'ĐỘC': 0.5, 'U LINH': 0 },
    'U LINH': { 'U LINH': 2, 'NGUYÊN SƠ': 0 },
    'KIM': { 'BĂNG': 2, 'NHAM': 2, 'HỎA': 0.5, 'THỦY': 0.5, 'LÔI': 0.5, 'KIM': 0.5 }
  };

  let selectedChartType = 'MỘC';
  function renderTypeChartView() {
    document.getElementById('ltModalTitle').textContent = '⚡ BẢNG HỆ & TƯƠNG KHẮC NGUYÊN TỐ (13 HỆ)';
    const tv = document.getElementById('ltTypesView');
    if (!tv) return;

    const sel = selectedChartType;
    const selCol = ELEMENT_COLORS[sel] || '#5eead4';
    const strongVs = ELEMENT_LIST.filter((e) => getTypeEffectiveness(sel, e.id) >= 1.5);
    const weakVs = ELEMENT_LIST.filter((e) => { const v = getTypeEffectiveness(sel, e.id); return v > 0 && v < 1; });
    const immuneVs = ELEMENT_LIST.filter((e) => getTypeEffectiveness(sel, e.id) === 0);
    const counteredBy = ELEMENT_LIST.filter((e) => getTypeEffectiveness(e.id, sel) >= 1.5);

    const badge = (e) => `<span style="display:inline-flex;align-items:center;gap:3px;padding:2px 7px;border-radius:99px;font-size:11px;font-weight:800;background:${ELEMENT_COLORS[e.id]}22;color:${ELEMENT_COLORS[e.id]};border:1px solid ${ELEMENT_COLORS[e.id]}88">${e.icon} ${e.short}</span>`;

    let html = `
      <div style="background:#111927;border:1.5px solid ${selCol};border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
          <div style="font-size:13px;font-weight:800;color:${selCol}">🔍 Tra cứu nhanh hệ: ${ELEMENT_LIST.find((x) => x.id === sel)?.icon || ''} ${sel}</div>
          <div style="display:flex;gap:4px;flex-wrap:wrap">
            ${ELEMENT_LIST.map((e) => `<button onclick="window.LinhThuSystem.selectType('${e.id}')" style="background:${e.id === sel ? ELEMENT_COLORS[e.id] : '#1e293b'};color:${e.id === sel ? '#090e1a' : '#f1f5f9'};border:1px solid ${ELEMENT_COLORS[e.id]}88;border-radius:6px;padding:3px 8px;font-size:11px;font-weight:800;cursor:pointer">${e.icon} ${e.short}</button>`).join('')}
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;font-size:11.5px">
          <div><strong style="color:#4ade80">⚔️ Khắc chế (×2 / ×1.5):</strong> ${strongVs.length ? strongVs.map(badge).join(' ') : '<span style="color:#64748b">Không có</span>'}</div>
          <div><strong style="color:#f87171">🛡️ Bị khắc (Nhận ×2):</strong> ${counteredBy.length ? counteredBy.map(badge).join(' ') : '<span style="color:#64748b">Không có</span>'}</div>
          <div><strong style="color:#fbbf24">🧱 Đánh kém hiệu quả (×0.5):</strong> ${weakVs.length ? weakVs.map(badge).join(' ') : '<span style="color:#64748b">Không có</span>'}</div>
          <div><strong style="color:#94a3b8">🚫 Vô hiệu (×0):</strong> ${immuneVs.length ? immuneVs.map(badge).join(' ') : '<span style="color:#64748b">Không có</span>'}</div>
        </div>
      </div>
      <div style="background:#111927;border:1px solid #24344d;border-radius:10px;padding:10px;overflow-x:auto">
        <div style="font-size:11px;color:#94a3b8;margin-bottom:6px;font-weight:700">MA TRẬN TƯƠNG KHẮC (Hàng dọc: Hệ chiêu tấn công → Hàng ngang: Hệ Linh Thú phòng thủ)</div>
        <table style="width:100%;border-collapse:collapse;font-size:11px;text-align:center">
          <thead>
            <tr>
              <th style="padding:6px;background:#090e1a;border:1px solid #1e293b;color:#5eead4">Công ↓ \\ Thủ →</th>
              ${ELEMENT_LIST.map((d) => `<th style="padding:5px;background:#090e1a;border:1px solid #1e293b;color:${ELEMENT_COLORS[d.id]};white-space:nowrap">${d.icon}<br>${d.short}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${ELEMENT_LIST.map((atk) => `
              <tr>
                <th style="padding:5px 7px;background:#090e1a;border:1px solid #1e293b;color:${ELEMENT_COLORS[atk.id]};text-align:left;white-space:nowrap">${atk.icon} ${atk.short}</th>
                ${ELEMENT_LIST.map((def) => {
                  const mult = getTypeEffectiveness(atk.id, def.id);
                  let cellBg = '#0f172a', cellCol = '#475569', txt = '·';
                  if (mult >= 2) { cellBg = '#14532d'; cellCol = '#4ade80'; txt = '×2'; }
                  else if (mult > 1) { cellBg = '#166534'; cellCol = '#86efac'; txt = '×1.5'; }
                  else if (mult === 0) { cellBg = '#1e293b'; cellCol = '#94a3b8'; txt = '×0'; }
                  else if (mult < 1) { cellBg = '#451a03'; cellCol = '#fbbf24'; txt = '×0.5'; }
                  return `<td style="padding:5px;border:1px solid #1e293b;background:${cellBg};color:${cellCol};font-weight:800">${txt}</td>`;
                }).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    tv.innerHTML = html;
  }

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
    cyclone_tempest: { pp: 5, accuracy: 90, priority: 0 },
    oil_splash: { pp: 25, accuracy: 100, priority: 0, statusEffect: 'burn', statusChance: 0.25 },
    claypot_slam: { pp: 15, accuracy: 95, priority: 0, statusEffect: 'burn', statusChance: 0.2 },
    star_seed_burst: { pp: 10, accuracy: 95, priority: 0 },
    vovinam_kick: { pp: 15, accuracy: 100, priority: 0, critBonus: 0.15 },
    vovinam_dragon_fist: { pp: 5, accuracy: 90, priority: 0, critBonus: 0.2 },
    wind_chime_wave: { pp: 15, accuracy: 100, priority: 0 },
    flute_sonic: { pp: 15, accuracy: 95, priority: 0 },
    venom_nectar: { pp: 20, accuracy: 100, priority: 0, statusEffect: 'poison', statusChance: 0.45 },
    cat_eye_ambush: { pp: 10, accuracy: 95, priority: 1, critBonus: 0.2 },
    mudskipper_slap: { pp: 25, accuracy: 100, priority: 0 },
    betta_uppercut: { pp: 15, accuracy: 95, priority: 0, critBonus: 0.15 },
    stone_guardian_bite: { pp: 20, accuracy: 100, priority: 0 },
    nghe_sacred_roar: { pp: 10, accuracy: 95, priority: 0 },
    piggy_coin_toss: { pp: 25, accuracy: 100, priority: 0 },
    golden_jackpot: { pp: 10, accuracy: 95, priority: 0 },
    helicopter_spin: { pp: 20, accuracy: 100, priority: 1 },
    firecracker_pop: { pp: 25, accuracy: 95, priority: 0, statusEffect: 'burn', statusChance: 0.2 },
    tet_dragon_burst: { pp: 5, accuracy: 90, priority: 0, statusEffect: 'burn', statusChance: 0.35 },
    serpent_surge: { pp: 10, accuracy: 95, priority: 0 },
    bamboo_spear: { pp: 15, accuracy: 100, priority: 0, critBonus: 0.15 },
    hundred_nodes_dragon: { pp: 5, accuracy: 90, priority: 0 },
    cone_barricade: { pp: 15, accuracy: 95, priority: 0 },
    twin_fang_venom: { pp: 10, accuracy: 95, priority: 0, statusEffect: 'poison', statusChance: 0.45 },
    shadow_claw_ma: { pp: 20, accuracy: 100, priority: 1 },
    spirit_ribbon_haunt: { pp: 10, accuracy: 95, priority: 0, statusEffect: 'paralyze', statusChance: 0.3 },
    toad_acid_spit: { pp: 20, accuracy: 95, priority: 0, statusEffect: 'poison', statusChance: 0.3 },
    highland_charge: { pp: 20, accuracy: 100, priority: 0 }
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

  function getTypeEffectiveness(moveType, targetElements) {
    const atk = normalizeTypeName(moveType);
    const row = TYPE_CHART[atk];
    if (!row || !targetElements) return 1;
    const list = Array.isArray(targetElements) ? targetElements.slice(0, 2) : [targetElements];
    return list.reduce((acc, rawDef) => {
      const def = normalizeTypeName(rawDef);
      const m = typeof row[def] === 'number' ? row[def] : 1;
      return acc * m;
    }, 1);
  }

  function getSpeciesCatchInfo(sp) {
    if (!sp) return { catchRate: 120, rarityLabel: 'Thường' };
    if (typeof sp.catchRate === 'number') {
      const rarityLabel = sp.catchRate <= 50 ? 'Cực Hiếm' : sp.catchRate <= 90 ? 'Hiếm' : 'Thường';
      return { catchRate: sp.catchRate, rarityLabel };
    }
    if (sp.id === '010_chuon_chuon_kim') return { catchRate: 60, rarityLabel: 'Hiếm' };
    const stage = sp.evolutionStage || (sp.evolveLevel ? 1 : 2);
    if (stage === 1) return { catchRate: 135, rarityLabel: 'Thường' };
    if (stage === 2) return { catchRate: 75, rarityLabel: 'Hiếm' };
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
      allyTrailHp: ally.hp,
      enemyTrailHp: enemy.hp,
      allyAppearT: 0,
      enemyAppearT: 0,
      allyFlash: 0,
      enemyFlash: 0,
      allyKnockback: 0,
      enemyKnockback: 0,
      hitFx: null,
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
      turnCount: 1,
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
    document.getElementById('ltTypesView').style.display = 'none';
    document.getElementById('ltSpineView').style.display = 'none';
    document.getElementById('ltSkillsView').style.display = 'none';
    document.getElementById('ltBattleView').style.display = 'flex';
    modal.style.display = 'flex';

    // Smoothly reveal battle arena from the encounter shutter transition
    const tr = document.getElementById('ltEncounterTransition');
    if (tr && tr.style.display !== 'none') {
      tr.style.transition = 'opacity 0.45s ease-out';
      tr.style.opacity = '0';
      setTimeout(() => {
        if (tr) {
          tr.style.display = 'none';
          tr.style.transition = '';
          tr.style.opacity = '1';
        }
      }, 460);
    }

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
    markDexSeen(enemy.speciesId);
    persistLinhThuSave();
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
    enemyTeam.forEach((m) => markDexSeen(m.speciesId));
    persistLinhThuSave();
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
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:9px;height:100%';
      const actions = [
        { icon: '⚔️', label: 'CHIẾN ĐẤU', sub: 'Tung kỹ năng', bg: 'linear-gradient(180deg,#dc2626 0%,#991b1b 100%)', border: '#fca5a5', shadow: '#7f1d1d', disabled: battleState.busy, onClick: () => { battleState.subMenu = 'fight'; renderCommandPanel(); } },
        { icon: '🎒', label: 'TÚI ĐỒ', sub: 'Linh Ấn & Thuốc', bg: 'linear-gradient(180deg,#d97706 0%,#92400e 100%)', border: '#fcd34d', shadow: '#78350f', disabled: battleState.busy, onClick: () => { battleState.subMenu = 'bag'; renderCommandPanel(); } },
        { icon: '🔄', label: 'LINH THÚ', sub: 'Đổi đội hình', bg: 'linear-gradient(180deg,#0d9488 0%,#115e59 100%)', border: '#5eead4', shadow: '#134e4a', disabled: battleState.busy, onClick: () => { battleState.subMenu = 'team'; renderCommandPanel(); } },
        { icon: '🏃', label: 'RÚT LUI', sub: 'Thoát trận', bg: 'linear-gradient(180deg,#2563eb 0%,#1e40af 100%)', border: '#93c5fd', shadow: '#1e3a8a', disabled: battleState.busy, onClick: () => attemptRun() }
      ];
      actions.forEach((a) => {
        const b = document.createElement('button');
        b.className = 'lt-cmd-btn';
        b.disabled = a.disabled;
        b.innerHTML = '<div style="display:flex;align-items:center;gap:8px;justify-content:center"><span style="font-size:18px">' + a.icon + '</span><div style="text-align:left;line-height:1.15"><div style="font-size:13.5px;font-weight:900;letter-spacing:0.4px">' + a.label + '</div><div style="font-size:10px;opacity:0.85;font-weight:600">' + a.sub + '</div></div></div>';
        b.style.cssText = 'background:' + a.bg + ';color:#fff;border:1.5px solid ' + a.border + ';box-shadow:0 3px 0 ' + a.shadow + ';border-radius:10px;padding:8px 10px;cursor:' + (a.disabled ? 'not-allowed' : 'pointer') + ';opacity:' + (a.disabled ? '0.55' : '1');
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
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:7px;flex:1';
      const moves = getActiveMoves(battleState.ally.speciesId, battleState.ally.level);
      const enemySp = getSpecies(battleState.enemy.speciesId);
      const enemyElems = enemySp ? getSpeciesElements(enemySp) : [];
      moves.forEach((m) => {
        const meta = MOVE_META[m.id] || { pp: 20, accuracy: 100, priority: 0 };
        const ppObj = battleState.ally.movePp[m.id] || { cur: meta.pp, max: meta.pp };
        const normType = normalizeTypeName(m.type);
        const elemColor = ELEMENT_COLORS[normType] || ELEMENT_COLORS[m.type] || '#cbd5e1';
        const eff = m.power > 0 ? getTypeEffectiveness(normType, enemyElems) : 1;
        const effTag = m.power > 0
          ? (eff >= 2 ? '<span style="font-size:9px;font-weight:900;padding:1px 5px;border-radius:4px;background:#14532d;color:#4ade80;border:1px solid #22c55e">×2 HIỆU QUẢ</span>'
            : eff > 1 ? '<span style="font-size:9px;font-weight:900;padding:1px 5px;border-radius:4px;background:#14532d;color:#86efac">×1.5</span>'
            : eff === 0 ? '<span style="font-size:9px;font-weight:900;padding:1px 5px;border-radius:4px;background:#450a0a;color:#fca5a5;border:1px solid #ef4444">×0 MIỄN</span>'
            : eff < 1 ? '<span style="font-size:9px;font-weight:900;padding:1px 5px;border-radius:4px;background:#3f2e12;color:#fdba74">×0.5 KHÁNG</span>' : '')
          : '';
        const ppRatio = Math.max(0, Math.min(1, ppObj.cur / Math.max(1, ppObj.max)));
        const ppCol = ppRatio > 0.45 ? '#38bdf8' : ppRatio > 0.2 ? '#facc15' : '#ef4444';
        const btn = document.createElement('button');
        btn.className = 'lt-cmd-btn';
        btn.disabled = battleState.busy || ppObj.cur <= 0;
        btn.style.cssText = 'background:linear-gradient(135deg,#162033 0%,#0f172a 100%);color:#f8fafc;border:1.5px solid ' + elemColor + '99;border-left:5px solid ' + elemColor + ';box-shadow:0 2px 0 #050912;border-radius:8px;padding:6px 9px;text-align:left;cursor:' + (ppObj.cur > 0 ? 'pointer' : 'not-allowed') + ';opacity:' + (ppObj.cur > 0 ? '1' : '0.45') + ';display:flex;flex-direction:column;justify-content:space-between;gap:3px';
        btn.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;font-weight:800;font-size:12.5px"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + m.name + '</span><span style="font-size:9.5px;padding:1px 6px;border-radius:99px;background:' + elemColor + '22;color:' + elemColor + ';border:1px solid ' + elemColor + ';white-space:nowrap">' + normType + '</span></div><div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#94a3b8;gap:4px"><span>' + (m.damageClass === 'ATK' ? '⚔️ Vật lý' : m.damageClass === 'SP_ATK' ? '✨ Phép' : '🛡️ Hỗ trợ') + (m.power ? ' • ' + m.power : '') + '</span><span style="display:flex;align-items:center;gap:5px">' + effTag + '<span style="color:#fde047;font-weight:800">PP ' + ppObj.cur + '/' + ppObj.max + '</span></span></div><div style="height:3px;background:#090e1a;border-radius:99px;overflow:hidden"><div style="height:100%;width:' + Math.round(ppRatio * 100) + '%;background:' + ppCol + '"></div></div>';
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

  let dexSpinePlayer = null;
  async function playDexSpineVfx(move) {
    try {
      if (dexSpinePlayer) dexSpinePlayer.stop();
      if (!move || !move.spineVfx || !window.LinhThuData?.SpineVfxPlayer) return;
      const overlay = document.getElementById('ltDexSpineOverlay');
      if (!overlay) return;
      if (!spineCatalogPromise) {
        spineCatalogPromise = fetch('assets/vfx/anime-spine/catalog.json').then((r) => r.json());
      }
      const catalog = await spineCatalogPromise;
      const item = catalog.find((x) => x.id === move.spineVfx);
      if (!item) return;
      if (!dexSpinePlayer) dexSpinePlayer = new window.LinhThuData.SpineVfxPlayer(overlay);
      const isGround = move.spineAnchor === 'ground';
      dexSpinePlayer.load(item, null, {
        loop: false,
        flipX: false,
        screenAnchor: { nx: 0.24, ny: isGround ? 0.80 : 0.66, zoom: (move.spineZoom || 1.95) * 1.1 },
        onComplete: () => { if (dexSpinePlayer) dexSpinePlayer.stop(); }
      });
    } catch (e) {}
  }

  let battleSpinePlayer = null;
  let spineCatalogPromise = null;
  async function playBattleSpineVfx(spineId, nx, ny, flipX, zoom = 1.95) {
    try {
      const overlay = document.getElementById('ltBattleSpineOverlay');
      if (!overlay || !window.LinhThuData?.SpineVfxPlayer) return;
      if (!spineCatalogPromise) {
        spineCatalogPromise = fetch('assets/vfx/anime-spine/catalog.json').then((r) => r.json());
      }
      const catalog = await spineCatalogPromise;
      const item = catalog.find((x) => x.id === spineId);
      if (!item) return;
      if (!battleSpinePlayer) battleSpinePlayer = new window.LinhThuData.SpineVfxPlayer(overlay);
      battleSpinePlayer.load(item, null, {
        loop: false,
        flipX,
        screenAnchor: { nx, ny, zoom },
        onComplete: () => {
          if (battleSpinePlayer) battleSpinePlayer.stop();
        }
      });
    } catch (e) {}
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
      battleState.popup = { text: '+' + healed + ' HP', x: 240, y: 228, color: '#4ade80', timer: 1.0 };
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

  const MOVE_GIF_VFX = {
    seed_shot: '/VFX_skills/dan_hat_ngoc.gif',
    tackle_seed: '/VFX_skills/lao_huc.gif'
  };

  function playGifMoveVfx(gifUrl, isAlly, targetCanvasId = 'ltBattleCanvas') {
    try {
      const canvas = document.getElementById(targetCanvasId);
      const host = canvas ? canvas.parentElement : null;
      if (!host) return;
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      const img = document.createElement('img');
      img.src = gifUrl + '?t=' + Date.now();
      img.style.cssText = `position:absolute;width:112px;height:112px;object-fit:contain;pointer-events:none;z-index:30;left:${isAlly ? '24%' : '68%'};top:${isAlly ? '54%' : '28%'};transform:translate(-50%,-50%) scaleX(${isAlly ? 1 : -1});transition:left 0.42s ease-out,top 0.42s ease-out,opacity 0.2s;`;
      host.appendChild(img);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          img.style.left = isAlly ? '70%' : '24%';
          img.style.top = isAlly ? '28%' : '54%';
        });
      });
      setTimeout(() => { img.style.opacity = '0'; }, 580);
      setTimeout(() => { if (img.parentNode) img.parentNode.removeChild(img); }, 780);
    } catch (e) {}
  }

  document.addEventListener('click', (e) => {
    const dv = document.getElementById('ltDexView');
    if (!dv || dv.style.display === 'none') return;
    const el = e.target && e.target.closest ? e.target.closest('div, button, [data-move-id]') : null;
    if (!el || !dv.contains(el)) return;
    const mid = el.getAttribute('data-move-id') || '';
    const txt = el.textContent || '';
    if (mid === 'seed_shot' || (txt.includes('Đạn Hạt Ngọc') && txt.length < 220)) {
      playGifMoveVfx(MOVE_GIF_VFX.seed_shot, true, 'ltDexCanvas');
    } else if (mid === 'tackle_seed' || (txt.includes('Lao Húc') && txt.length < 220)) {
      playGifMoveVfx(MOVE_GIF_VFX.tackle_seed, true, 'ltDexCanvas');
    }
  }, true);

  function runAttack(attackerSide, move, onDone) {
    if (!battleState) return;
    const isAlly = attackerSide === 'ally';
    const attacker = isAlly ? battleState.ally : battleState.enemy;
    const defender = isAlly ? battleState.enemy : battleState.ally;
    const attackerRig = isAlly ? battleState.allyRig : battleState.enemyRig;
    const attSp = getSpecies(attacker.speciesId);
    const defSp = getSpecies(defender.speciesId);
    if (move && MOVE_GIF_VFX[move.id]) {
      playGifMoveVfx(MOVE_GIF_VFX[move.id], isAlly, 'ltBattleCanvas');
    }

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
      battleState.popup = { text: 'TRƯỢT!', x: isAlly ? 720 : 240, y: 228, color: '#94a3b8', timer: 0.9 };
      setTimeout(onDone, 650);
      return;
    }

    battleState.activeMove = move;
    battleState.activeVfxFrom = attackerSide;

    // Trigger Spine 3.5 WebGL VFX overlay if this move uses a Spine effect
    if (move.spineVfx && window.LinhThuData?.SpineVfxPlayer) {
      const isGround = move.spineAnchor === 'ground';
      const nx = isAlly ? 0.75 : 0.25;
      const ny = isGround ? 0.79 : 0.66;
      playBattleSpineVfx(move.spineVfx, nx, ny, !isAlly, move.spineZoom || 1.95);
    }

    let msg = (isAlly ? '🔥 ' : '⚡ ') + attSp.name + ' dùng ' + move.name + '!';
    if (meta.selfHealPct) {
      const healAmt = Math.max(8, Math.round(attacker.stats.maxHp * meta.selfHealPct));
      attacker.hp = Math.min(attacker.stats.maxHp, attacker.hp + healAmt);
      battleState.popup = { text: '+' + healAmt + ' HP', x: isAlly ? 240 : 720, y: 228, color: '#4ade80', timer: 1.0 };
      msg += ' Hồi +' + healAmt + ' HP!';
    } else if (move.power > 0) {
      const atkStat = move.damageClass === 'SP_ATK' ? attacker.stats.spAtk : attacker.stats.atk;
      const defStat = move.damageClass === 'SP_ATK' ? defender.stats.spDef : defender.stats.def;
      const eff = getTypeEffectiveness(move.type, getSpeciesElements(defSp));
      const isCrit = Math.random() < (0.08 + (meta.critBonus || 0));
      const stab = getSpeciesElements(attSp).includes(normalizeTypeName(move.type)) ? 1.25 : 1.0;
      const burnPenalty = attacker.status === 'burn' && move.damageClass === 'ATK' ? 0.75 : 1.0;
      const raw = ((((2 * attacker.level) / 5 + 2) * move.power * (atkStat / Math.max(1, defStat))) / 32 + 3) * stab * eff * (isCrit ? 1.5 : 1.0) * burnPenalty;
      const dmg = Math.max(4, Math.round(raw));
      defender.hp = Math.max(0, defender.hp - dmg);

      if (isAlly) {
        battleState.enemyFlash = isCrit ? 0.62 : 0.36;
        battleState.enemyKnockback = isCrit ? 24 : 10;
      } else {
        battleState.allyFlash = isCrit ? 0.62 : 0.36;
        battleState.allyKnockback = isCrit ? -24 : -10;
      }
      battleState.shake = isCrit ? 16 : (eff >= 2 ? 9 : 4);
      battleState.hitFx = {
        x: isAlly ? 720 : 240,
        y: 310,
        isCrit,
        eff,
        timer: isCrit ? 0.72 : 0.45,
        duration: isCrit ? 0.72 : 0.45
      };

      msg += ' Gây ' + dmg + ' sát thương!';
      if (isCrit) msg += ' 💥 CHÍ MẠNG!';
      if (eff >= 1.5) msg += ' 🌟 Hiệu quả gấp bội!';
      else if (eff < 1) msg += ' 🛡️ Không hiệu quả lắm...';

      battleState.popup = {
        text: '-' + dmg + (!isCrit && eff >= 2 ? ' ×2!' : (!isCrit && eff < 1 ? ' ×0.5' : '')),
        badge: isCrit ? '💥 CHÍ MẠNG!' : (eff >= 2 ? 'HIỆU QUẢ ×2' : ''),
        x: isAlly ? 720 : 240,
        y: 228,
        color: isCrit ? '#fb7185' : eff >= 2 ? '#fde047' : (eff < 1 ? '#cbd5e1' : '#fbbf24'),
        isCrit,
        timer: isCrit ? 1.25 : 0.95,
        maxTimer: isCrit ? 1.25 : 0.95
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
    battleState.turnCount = (battleState.turnCount || 1) + 1;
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
      markDexCaught(enemy.speciesId);
      persistLinhThuSave();
      document.getElementById('linhThuHudBtn').textContent = '🐾 Linh Thú (' + party.length + ')';
      if (typeof renderPixelmonSidebar === 'function') renderPixelmonSidebar();
      battleState.popup = { text: 'THU PHỤC!', x: 720, y: 228, color: '#2dd4bf', timer: 1.1 };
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
        markDexCaught(ally.speciesId);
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

    persistLinhThuSave();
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
      setBattleLog('💀 Toàn bộ đội hình đã gục ngã! Trận đấu kết thúc — Linh Thú đã được hồi phục tại chỗ.');
      setTimeout(() => {
        party.forEach((p) => { if (p) { p.hp = p.stats.maxHp; p.status = null; } });
        persistLinhThuSave();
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
    const isForest = mapId === 'forest';
    const isLake = mapId === 'lake';
    const isCave = mapId === 'cave';

    // 1. Crisp sunlit sky & distant mountain/waterfall backdrop (reference coliseum style)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 260);
    if (isCave) {
      skyGrad.addColorStop(0, '#0f172a');
      skyGrad.addColorStop(1, '#1e293b');
    } else if (isForest) {
      skyGrad.addColorStop(0, '#1d4ed8');
      skyGrad.addColorStop(0.55, '#38bdf8');
      skyGrad.addColorStop(1, '#bbf7d0');
    } else {
      skyGrad.addColorStop(0, '#2563eb');
      skyGrad.addColorStop(0.55, '#60a5fa');
      skyGrad.addColorStop(1, '#bae6fd');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, 270);

    // Sunlit clouds & distant mountain silhouettes
    ctx.fillStyle = isCave ? 'rgba(51,65,85,0.45)' : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(260, 72, 95, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(690, 62, 110, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Distant cliffs & cascading waterfall in center
    ctx.fillStyle = isCave ? '#1e293b' : (isForest ? '#3f6212' : '#475569');
    ctx.beginPath();
    ctx.moveTo(0, 265);
    ctx.lineTo(130, 145); ctx.lineTo(270, 195); ctx.lineTo(410, 130);
    ctx.lineTo(550, 130); ctx.lineTo(690, 190); ctx.lineTo(840, 140); ctx.lineTo(W, 240);
    ctx.lineTo(W, 275); ctx.lineTo(0, 275);
    ctx.closePath();
    ctx.fill();

    // Waterfall stream in center
    const wfGrad = ctx.createLinearGradient(440, 130, 440, 265);
    wfGrad.addColorStop(0, isCave ? '#38bdf8' : '#e0f2fe');
    wfGrad.addColorStop(1, isLake ? '#0284c7' : '#38bdf8');
    ctx.fillStyle = wfGrad;
    ctx.fillRect(435, 130, 90, 135);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(448, 135, 14, 125);
    ctx.fillRect(482, 140, 10, 120);
    ctx.fillRect(504, 135, 8, 125);

    // 2. Coliseum stone parapet wall & pillars with blue/gold banners
    const wallGrad = ctx.createLinearGradient(0, 225, 0, 286);
    wallGrad.addColorStop(0, isCave ? '#475569' : '#d6b48c');
    wallGrad.addColorStop(1, isCave ? '#334155' : '#9a7b56');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 245, W, 42);
    ctx.fillStyle = isCave ? '#1e293b' : '#785a3a';
    ctx.fillRect(0, 282, W, 6);

    // Stone pillars + banners
    const pillars = [70, 295, 665, 890];
    pillars.forEach((px, idx) => {
      const pw = idx === 0 || idx === 3 ? 44 : 52;
      const ph = idx === 0 || idx === 3 ? 175 : 155;
      const py = 282 - ph;
      ctx.fillStyle = isCave ? '#334155' : '#cfa87e';
      ctx.fillRect(px - pw / 2, py, pw, ph);
      ctx.fillStyle = isCave ? '#475569' : '#e6c8a2';
      ctx.fillRect(px - pw / 2 - 4, py, pw + 8, 12);
      ctx.fillRect(px - pw / 2 - 4, 274, pw + 8, 10);
      if (idx === 1 || idx === 2) {
        // Blue & gold coliseum banner
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.moveTo(px - 16, py + 24);
        ctx.lineTo(px + 16, py + 24);
        ctx.lineTo(px + 16, py + 92);
        ctx.lineTo(px, py + 106);
        ctx.lineTo(px - 16, py + 92);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(px, py + 56, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 3. Wide sunlit marble/stone arena floor
    const floorGrad = ctx.createLinearGradient(0, 286, 0, H);
    if (isCave) {
      floorGrad.addColorStop(0, '#334155');
      floorGrad.addColorStop(1, '#0f172a');
    } else if (isForest) {
      floorGrad.addColorStop(0, '#bfa47a');
      floorGrad.addColorStop(0.45, '#a88c62');
      floorGrad.addColorStop(1, '#7c6240');
    } else {
      floorGrad.addColorStop(0, '#e6cfb0');
      floorGrad.addColorStop(0.45, '#d4b48c');
      floorGrad.addColorStop(1, '#9c7c56');
    }
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 286, W, H - 286);

    // Perspective stone tile lines & center arena ring
    ctx.strokeStyle = isCave ? 'rgba(15,23,42,0.45)' : 'rgba(101,67,33,0.22)';
    ctx.lineWidth = 1.5;
    [318, 354, 396, 444].forEach((ly) => {
      ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(W, ly); ctx.stroke();
    });
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + i * 90, 286);
      ctx.lineTo(W / 2 + i * 165, H);
      ctx.stroke();
    }
    ctx.strokeStyle = isCave ? 'rgba(56,189,248,0.22)' : 'rgba(255,248,220,0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(W / 2, 376, 330, 56, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Crisp side-by-side contact shadows under Ally (240, 344) & Enemy (720, 344)
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath(); ctx.ellipse(240, 344, 80, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(720, 344, 80, 18, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawSlantedCardPath(ctx, x, y, w, h, cut = 14) {
    ctx.beginPath();
    ctx.moveTo(x + cut, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - cut);
    ctx.lineTo(x + w - cut, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + cut);
    ctx.closePath();
  }

  function drawRpgStatIcon(ctx, kind, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    if (kind === 'atk') {
      // Crisp diagonal Sword
      ctx.strokeStyle = '#090e1a'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-4.5, 4.5); ctx.lineTo(4.5, -4.5); ctx.stroke();
      ctx.strokeStyle = '#f87171'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-4, 4); ctx.lineTo(4.5, -4.5); ctx.stroke();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-3.5, 0.5); ctx.lineTo(0.5, 4.5); ctx.stroke();
    } else if (kind === 'spAtk') {
      // Crisp 4-point Magic Star
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#090e1a'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -5.5); ctx.lineTo(1.8, -1.8); ctx.lineTo(5.5, 0);
      ctx.lineTo(1.8, 1.8); ctx.lineTo(0, 5.5); ctx.lineTo(-1.8, 1.8);
      ctx.lineTo(-5.5, 0); ctx.lineTo(-1.8, -1.8); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (kind === 'def') {
      // Crisp Shield
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#090e1a'; ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-4.2, -4.5); ctx.lineTo(4.2, -4.5); ctx.lineTo(4.2, 0.5);
      ctx.lineTo(0, 5.2); ctx.lineTo(-4.2, 0.5); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-1.2, -2.8, 2.4, 4.2);
    } else if (kind === 'spd') {
      // Crisp Speed Bolt / Wing
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#090e1a'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(1, -5.5); ctx.lineTo(-4, 0.5); ctx.lineTo(-0.5, 0.5);
      ctx.lineTo(-1.5, 5.5); ctx.lineTo(4, -0.5); ctx.lineTo(0.5, -0.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBattleHudCard(ctx, x, y, w, h, inst, isAlly, rig, teamDots = null) {
    const sp = getSpecies(inst.speciesId);
    const elems = sp ? getSpeciesElements(sp) : ['NGUYÊN SƠ'];
    const mainEl = elems[0] || 'NGUYÊN SƠ';
    const elCol = ELEMENT_COLORS[mainEl] || '#cbd5e1';
    ctx.save();

    // Soft drop shadow
    ctx.fillStyle = 'rgba(2, 6, 18, 0.62)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x + 3, y + 5, w, h, 14) : ctx.rect(x + 3, y + 5, w, h);
    ctx.fill();

    // Main frosted RPG panel with metallic double-bevel border
    const cardGrad = ctx.createLinearGradient(x, y, x, y + h);
    cardGrad.addColorStop(0, 'rgba(20, 34, 64, 0.96)');
    cardGrad.addColorStop(0.5, 'rgba(13, 22, 44, 0.96)');
    cardGrad.addColorStop(1, 'rgba(7, 12, 26, 0.97)');
    ctx.fillStyle = cardGrad;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, 14) : ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.strokeStyle = isAlly ? '#38bdf8' : '#fb923c';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Subtle inner gold/slate bevel highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x + 2.5, y + 2.5, w - 5, h - 5, 12) : ctx.rect(x + 2.5, y + 2.5, w - 5, h - 5);
    ctx.stroke();

    // Circular Avatar Portrait (left for Ally, right for Enemy)
    const portR = 31;
    const portCx = isAlly ? x + 41 : x + w - 41;
    const portCy = y + 43;
    ctx.save();
    ctx.beginPath();
    ctx.arc(portCx, portCy, portR, 0, Math.PI * 2);
    const pGrad = ctx.createRadialGradient(portCx, portCy - 6, 4, portCx, portCy, portR);
    pGrad.addColorStop(0, elCol + '66');
    pGrad.addColorStop(1, '#091122');
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.clip();
    const avatarImg = rig && rig.getActiveImage ? rig.getActiveImage() : getSprite(inst.speciesId);
    if (avatarImg) {
      ctx.drawImage(avatarImg, portCx - 29, portCy - 29, 58, 58);
    }
    ctx.restore();

    ctx.strokeStyle = '#090e1a';
    ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.arc(portCx, portCy, portR, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(portCx, portCy, portR, 0, Math.PI * 2); ctx.stroke();

    // Crisp Element Medallion on portrait corner
    const orbX = isAlly ? portCx - 22 : portCx + 22;
    const orbY = portCy - 22;
    ctx.fillStyle = '#090e1a';
    ctx.beginPath(); ctx.arc(orbX, orbY, 10.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = elCol;
    ctx.beginPath(); ctx.arc(orbX, orbY, 8.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#090e1a';
    ctx.font = '900 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(mainEl.slice(0, 1), orbX, orbY + 3.2);

    // Inner content area
    const bodyX = isAlly ? x + 80 : x + 14;
    const bodyW = w - 94;

    // Name + Lv badge
    const ownedTag = !isAlly && isSpeciesOwned(inst.speciesId) ? ' 💎' : '';
    const vIcon = inst.variant === 'shiny' || inst.isShiny ? ' ✨' : inst.variant === 'shadow' ? ' 🌑' : '';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 14.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(sp.name + vIcon + ownedTag, bodyX, y + 21);

    // Lv pill (golden-red crest)
    const lvX = bodyX + bodyW - 50;
    const lvG = ctx.createLinearGradient(lvX, y + 6, lvX, y + 24);
    lvG.addColorStop(0, '#dc2626');
    lvG.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = lvG;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(lvX, y + 6, 50, 18, 5) : ctx.rect(lvX, y + 6, 50, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Lv.' + inst.level, lvX + 25, y + 19);

    // Premium RPG HP Bar (metallic frame + glossy fill + centered bold HP/MaxHP)
    const dispHp = isAlly ? battleState.allyDisplayHp : battleState.enemyDisplayHp;
    const trailHp = isAlly ? (battleState.allyTrailHp ?? dispHp) : (battleState.enemyTrailHp ?? dispHp);
    const maxHp = Math.max(1, inst.stats.maxHp);
    const ratio = Math.max(0, Math.min(1, dispHp / maxHp));
    const trailRatio = Math.max(ratio, Math.min(1, trailHp / maxHp));
    const barY = y + 27;
    const barH = 18;

    ctx.fillStyle = '#060a13';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(bodyX, barY, bodyW, barH, 7) : ctx.rect(bodyX, barY, bodyW, barH);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    if (trailRatio > ratio + 0.002) {
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(bodyX + 2, barY + 2, Math.max(0, (bodyW - 4) * trailRatio), barH - 4, 5) : ctx.rect(bodyX + 2, barY + 2, Math.max(0, (bodyW - 4) * trailRatio), barH - 4);
      ctx.fill();
    }

    const hpGrad = ctx.createLinearGradient(bodyX, barY, bodyX, barY + barH);
    if (ratio > 0.5) {
      hpGrad.addColorStop(0, isAlly ? '#4ade80' : '#f87171');
      hpGrad.addColorStop(0.55, isAlly ? '#22c55e' : '#ef4444');
      hpGrad.addColorStop(1, isAlly ? '#15803d' : '#b91c1c');
    } else if (ratio >= 0.2) {
      hpGrad.addColorStop(0, '#fde047');
      hpGrad.addColorStop(1, '#ca8a04');
    } else {
      hpGrad.addColorStop(0, '#fb7185');
      hpGrad.addColorStop(1, '#be123c');
    }
    const fillW = Math.max(0, (bodyW - 4) * ratio);
    if (fillW > 0) {
      ctx.fillStyle = hpGrad;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(bodyX + 2, barY + 2, fillW, barH - 4, 5) : ctx.rect(bodyX + 2, barY + 2, fillW, barH - 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.fillRect(bodyX + 4, barY + 2.5, Math.max(0, fillW - 4), 3.5);
    }

    ctx.font = '900 11.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#050811';
    ctx.lineWidth = 3.5;
    const hpText = Math.ceil(dispHp) + ' / ' + inst.stats.maxHp;
    ctx.strokeText(hpText, bodyX + bodyW / 2, barY + 13);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(hpText, bodyX + bodyW / 2, barY + 13);

    // 4 Compact Stat Pills with crisp vector Canvas icons
    const statItems = [
      { kind: 'atk', val: inst.stats.atk },
      { kind: 'spAtk', val: inst.stats.spAtk },
      { kind: 'def', val: inst.stats.def },
      { kind: 'spd', val: inst.stats.spd }
    ];
    const pillW = Math.floor((bodyW - 12) / 4);
    statItems.forEach((st, idx) => {
      const px = bodyX + idx * (pillW + 4);
      const py = y + 49;
      ctx.fillStyle = 'rgba(11, 19, 36, 0.95)';
      ctx.strokeStyle = '#3b4e6b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(px, py, pillW, 19, 5) : ctx.rect(px, py, pillW, 19);
      ctx.fill();
      ctx.stroke();
      drawRpgStatIcon(ctx, st.kind, px + 11, py + 9.5);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 10.5px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(String(st.val), px + 21, py + 13.5);
    });

    // Element + Status row at bottom of card
    let tagX = bodyX;
    elems.slice(0, 2).forEach((el) => {
      const ec = ELEMENT_COLORS[el] || '#cbd5e1';
      ctx.font = '800 8.5px sans-serif';
      const tw = ctx.measureText(el).width + 8;
      ctx.fillStyle = ec + '26';
      ctx.strokeStyle = ec + 'aa';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(tagX, y + 71, tw, 12, 3) : ctx.rect(tagX, y + 71, tw, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ec;
      ctx.textAlign = 'left';
      ctx.fillText(el, tagX + 4, y + 79.5);
      tagX += tw + 4;
    });

    if (inst.status && STATUS_INFO[inst.status]) {
      const st = STATUS_INFO[inst.status];
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(bodyX + bodyW - 60, y + 70, 60, 13, 4) : ctx.rect(bodyX + bodyW - 60, y + 70, 60, 13);
      ctx.fill();
      ctx.fillStyle = '#090e1a';
      ctx.font = '900 8.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(st.label, bodyX + bodyW - 30, y + 79.5);
    }

    if (isAlly) {
      const expRatio = Math.max(0, Math.min(1, (inst.exp || 0) / Math.max(1, inst.expToNext || 50)));
      ctx.fillStyle = '#090e1a';
      ctx.fillRect(x + 14, y + h - 4, w - 28, 3);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x + 14, y + h - 4, (w - 28) * expRatio, 3);
    }

    // Solo enemy team seal orbs
    if (!isAlly && Array.isArray(teamDots) && teamDots.length > 1) {
      teamDots.forEach((m, i) => {
        const cxDot = bodyX + bodyW - 8 - (teamDots.length - 1 - i) * 13;
        const cyDot = y + 77;
        ctx.beginPath();
        ctx.arc(cxDot, cyDot, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = m.hp > 0 ? '#2dd4bf' : '#334155';
        ctx.fill();
        ctx.strokeStyle = '#090e1a';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  function drawTurnCrest(ctx, cx, cy, turnNum) {
    ctx.save();
    // Shield crest
    ctx.fillStyle = 'rgba(2, 6, 18, 0.55)';
    ctx.beginPath();
    ctx.moveTo(cx - 32, cy - 26); ctx.lineTo(cx + 32, cy - 26);
    ctx.lineTo(cx + 32, cy + 10); ctx.lineTo(cx, cy + 32);
    ctx.lineTo(cx - 32, cy + 10); ctx.closePath();
    ctx.fill();

    const g = ctx.createLinearGradient(cx, cy - 28, cx, cy + 30);
    g.addColorStop(0, '#1d4ed8');
    g.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - 30, cy - 28); ctx.lineTo(cx + 30, cy - 28);
    ctx.lineTo(cx + 30, cy + 8); ctx.lineTo(cx, cy + 30);
    ctx.lineTo(cx - 30, cy + 8); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = '900 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TURN', cx, cy - 11);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px sans-serif';
    ctx.strokeStyle = '#090e1a';
    ctx.lineWidth = 3.5;
    ctx.strokeText(String(turnNum), cx, cy + 15);
    ctx.fillText(String(turnNum), cx, cy + 15);
    ctx.restore();
  }

  function renderBattleFrame(now = performance.now()) {
    if (!battleState) return;
    const c = document.getElementById('ltBattleCanvas');
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = 960, H = 420;
    const targetW = Math.round(W * dpr), targetH = Math.round(H * dpr);
    if (c.width !== targetW || c.height !== targetH) {
      c.width = targetW;
      c.height = targetH;
    }
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const dt = Math.min(50, now - (battleState.lastFrameTime || now));
    battleState.lastFrameTime = now;

    // Smooth HP tweening + delayed trailing damage buffer
    battleState.allyDisplayHp += (battleState.ally.hp - battleState.allyDisplayHp) * Math.min(1, dt * 0.014);
    battleState.enemyDisplayHp += (battleState.enemy.hp - battleState.enemyDisplayHp) * Math.min(1, dt * 0.014);
    if (battleState.allyTrailHp < battleState.allyDisplayHp) battleState.allyTrailHp = battleState.allyDisplayHp;
    else battleState.allyTrailHp += (battleState.ally.hp - battleState.allyTrailHp) * Math.min(1, dt * 0.0038);
    if (battleState.enemyTrailHp < battleState.enemyDisplayHp) battleState.enemyTrailHp = battleState.enemyDisplayHp;
    else battleState.enemyTrailHp += (battleState.enemy.hp - battleState.enemyTrailHp) * Math.min(1, dt * 0.0038);
    if (battleState.allyAppearT < 1) battleState.allyAppearT = Math.min(1, battleState.allyAppearT + dt / 320);
    if (battleState.enemyAppearT < 1) battleState.enemyAppearT = Math.min(1, battleState.enemyAppearT + dt / 320);

    battleState.allyRig.update(dt);
    battleState.enemyRig.update(dt);
    if (battleState.enemyFlash > 0) battleState.enemyFlash -= dt / 1000;
    if (battleState.allyFlash > 0) battleState.allyFlash -= dt / 1000;
    if (Math.abs(battleState.enemyKnockback) > 0.2) battleState.enemyKnockback *= 0.84;
    else battleState.enemyKnockback = 0;
    if (Math.abs(battleState.allyKnockback) > 0.2) battleState.allyKnockback *= 0.84;
    else battleState.allyKnockback = 0;
    if (battleState.hitFx && battleState.hitFx.timer > 0) {
      battleState.hitFx.timer -= dt / 1000;
      if (battleState.hitFx.timer <= 0) battleState.hitFx = null;
    }

    ctx.clearRect(0, 0, W, H);
    const sx = battleState.shake > 0.3 ? (Math.random() - 0.5) * battleState.shake * 2 : 0;
    const sy = battleState.shake > 0.3 ? (Math.random() - 0.5) * battleState.shake * 2 : 0;
    if (battleState.shake > 0) battleState.shake *= 0.85;

    ctx.save();
    ctx.translate(sx, sy);
    drawArenaBiome(ctx, W, H, battleState.currentMap);

    // Side-by-side 2D RPG Arena stance: Ally on Left (240, 344) facing Right, Enemy on Right (720, 344) facing Left
    const eAlpha = (battleState.enemyFlash > 0 && Math.floor(battleState.enemyFlash * 22) % 2 === 0 ? 0.25 : 1) * (battleState.throwAnim ? 0.25 : 1);
    const eScale = 166 * (0.4 + 0.6 * battleState.enemyAppearT);
    const enemyInfo = battleState.enemyRig.drawAt(ctx, 720 + (battleState.enemyKnockback || 0), 344, eScale, -1, eAlpha);

    const aAlpha = battleState.allyFlash > 0 && Math.floor(battleState.allyFlash * 22) % 2 === 0 ? 0.25 : 1;
    const aScale = 166 * (0.4 + 0.6 * battleState.allyAppearT);
    const allyInfo = battleState.allyRig.drawAt(ctx, 240 + (battleState.allyKnockback || 0), 344, aScale, 1, aAlpha);

    // Active Move VFX & Skill Callout Banner
    if (battleState.activeMove) {
      if (battleState.activeVfxFrom === 'ally' && allyInfo) {
        battleState.allyRig.drawStageVfx(ctx, battleState.activeMove, allyInfo.pose, allyInfo.t, 240, 282, 720, 282);
      } else if (battleState.activeVfxFrom === 'enemy' && enemyInfo) {
        battleState.enemyRig.drawStageVfx(ctx, battleState.activeMove, enemyInfo.pose, enemyInfo.t, 720, 282, 240, 282);
      }
      const bx = battleState.activeVfxFrom === 'ally' ? 240 : 720;
      const by = 175;
      const mName = battleState.activeMove.name || '';
      const mCol = ELEMENT_COLORS[normalizeTypeName(battleState.activeMove.type)] || '#38bdf8';
      ctx.save();
      ctx.font = '900 13px sans-serif';
      const bw = Math.max(100, ctx.measureText(mName).width + 26);
      ctx.fillStyle = 'rgba(9, 14, 26, 0.9)';
      ctx.strokeStyle = mCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(bx - bw / 2, by - 14, bw, 28, 8) : ctx.rect(bx - bw / 2, by - 14, bw, 28);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.fillText(mName, bx, by + 4.5);
      ctx.restore();
    }

    // Hit Impact VFX (phân biệt Đòn Chí Mạng vs Đòn Thường)
    if (battleState.hitFx && battleState.allyRig?.drawHitImpactFx) {
      battleState.allyRig.drawHitImpactFx(ctx, battleState.hitFx, W, H);
    }

    // Flying Seal Capture Animation
    if (battleState.throwAnim) {
      const ta = battleState.throwAnim;
      ta.progress = Math.min(1, ta.progress + dt / 550);
      const im = getSealImage(ta.seal);
      let bx = 720, by = 310;
      if (ta.phase === 'fly') {
        const t = ta.progress;
        bx = 240 + (720 - 240) * t;
        by = 310 + (310 - 310) * t - Math.sin(t * Math.PI) * 150;
      } else {
        bx = 720 + Math.sin(now * 0.03) * 8;
        by = 310;
      }
      if (im && im.complete) {
        ctx.drawImage(im, bx - 22, by - 22, 44, 44);
      }
    }

    if (battleState.popup && battleState.popup.timer > 0) {
      const pop = battleState.popup;
      const maxT = pop.maxTimer || 1.0;
      pop.timer -= dt / 1000;
      const prog = Math.max(0, Math.min(1, 1 - pop.timer / maxT));
      const fadeAlpha = prog > 0.72 ? Math.max(0, (1 - prog) / 0.28) : 1;
      const peak = pop.isCrit ? 1.85 : 1.38;
      const settle = pop.isCrit ? 1.18 : 1.0;
      const sc = prog < 0.16 ? 0.5 + (prog / 0.16) * (peak - 0.5)
        : (prog < 0.34 ? peak - ((prog - 0.16) / 0.18) * (peak - settle) : settle);
      const liftY = prog < 0.3 ? -Math.sin((prog / 0.3) * Math.PI) * (pop.isCrit ? 18 : 10) : -(prog - 0.3) * 26;

      ctx.save();
      ctx.globalAlpha = fadeAlpha;
      ctx.translate(pop.x, pop.y + liftY);
      ctx.scale(sc, sc);
      ctx.textAlign = 'center';

      if (pop.badge) {
        ctx.font = pop.isCrit ? '900 13px sans-serif' : '900 11px sans-serif';
        ctx.strokeStyle = '#09050e';
        ctx.lineWidth = 3.5;
        ctx.strokeText(pop.badge, 0, -26);
        ctx.fillStyle = pop.isCrit ? '#fde047' : '#fef08a';
        ctx.fillText(pop.badge, 0, -26);
      }

      ctx.font = pop.isCrit ? '900 30px sans-serif' : '900 24px sans-serif';
      ctx.strokeStyle = pop.isCrit ? '#450a0a' : '#000';
      ctx.lineWidth = pop.isCrit ? 6 : 4.5;
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }
    ctx.restore();

    drawBattleHudCard(ctx, 18, 14, 366, 86, battleState.ally, true, battleState.allyRig, null);
    drawTurnCrest(ctx, 480, 44, battleState.turnCount || 1);
    drawBattleHudCard(ctx, 576, 14, 366, 86, battleState.enemy, false, battleState.enemyRig, battleState.battleType === 'solo' ? battleState.enemyTeam : null);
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
    openModal: openModalTab,
    exportSaveData,
    importSaveData,
    startSoloBattle,
    selectType(typeId) {
      selectedChartType = typeId;
      if (window.LinhThuData?.selectChartType && window.LinhThuData?.renderTypeChartView) {
        window.LinhThuData.selectChartType(typeId);
        window.LinhThuData.renderTypeChartView(document.getElementById('ltTypesView'), document.getElementById('ltModalTitle'));
      } else {
        renderTypeChartView();
      }
    },
    setActive(idx) {
      activePartyIdx = idx;
      persistLinhThuSave();
      renderPartyList();
      if (typeof renderPixelmonSidebar === 'function') renderPixelmonSidebar();
    },
    selectSidebarSlot(idx) {
      activePartyIdx = idx;
      persistLinhThuSave();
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
    evolvePartyMember(idx) {
      const p = party[idx];
      if (!p) return false;
      ensureCombatFields(p);
      const evo = getEvolveTarget(p.speciesId);
      if (!evo || p.level < evo.lv) return false;
      const oldMaxHp = p.stats.maxHp;
      p.speciesId = evo.to;
      markDexCaught(p.speciesId);
      p.stats = calcStats(p.speciesId, p.level, p.ivs, p.variant, p.evs, p.nature);
      p.hp = Math.min(p.stats.maxHp, p.hp + Math.max(1, p.stats.maxHp - oldMaxHp));
      ensureCombatFields(p);
      persistLinhThuSave();
      renderPartyList();
      if (typeof renderPixelmonSidebar === 'function') renderPixelmonSidebar();
      return true;
    },
    update(dt, currentMap, player, isPaused, isInsideRealTallGrass) {
      if (currentMap) lastKnownMap = currentMap;
      mountUI();
      if (!document.getElementById('pixelmonPartySidebar') && typeof renderPixelmonSidebar === 'function') renderPixelmonSidebar();
      if (encounterCooldown > 0) encounterCooldown = Math.max(0, encounterCooldown - dt);
      if (isPaused || battleState || !player) return;

      // Countdown Pokémon-style "!" alert + shutter/flash transition into battle
      if (pendingEncounter) {
        pendingEncounter.timer -= dt;
        const prog = 1 - Math.max(0, pendingEncounter.timer / pendingEncounter.duration);
        const tr = document.getElementById('ltEncounterTransition');
        if (tr) {
          tr.style.display = 'block';
          tr.style.opacity = '1';
          const v = pendingEncounter.wild?.variant || 'normal';
          const barCol = v === 'shiny' ? '#422006' : v === 'shadow' ? '#1e0936' : '#050811';
          const flashCol = v === 'shiny' ? '#fef08a' : v === 'shadow' ? '#c084fc' : '#ffffff';
          const fl = document.getElementById('ltTrFlash');
          const topBar = document.getElementById('ltTrTop');
          const botBar = document.getElementById('ltTrBottom');
          const bars = tr.querySelectorAll('.lt-tr-bar');
          if (fl) {
            fl.style.background = flashCol;
            // 2 crisp flashes right after holding "!" clearly (prog 0.32..0.54)
            const fPulse = (prog >= 0.32 && prog <= 0.54) ? Math.max(0, Math.sin((prog - 0.32) / 0.22 * Math.PI * 2)) * 0.55 : 0;
            fl.style.opacity = String(fPulse.toFixed(2));
          }
          const wipe = prog > 0.50 ? Math.min(1, (prog - 0.50) / 0.46) : 0;
          if (topBar) { topBar.style.background = barCol; topBar.style.height = (wipe * 52) + '%'; }
          if (botBar) { botBar.style.background = barCol; botBar.style.height = (wipe * 52) + '%'; }
          bars.forEach((b, idx) => {
            b.style.background = barCol;
            b.style.transformOrigin = idx % 2 === 0 ? 'left center' : 'right center';
            b.style.transform = `scaleX(${wipe.toFixed(3)})`;
          });
        }
        if (pendingEncounter.timer <= 0) {
          const enc = pendingEncounter;
          pendingEncounter = null;
          startBattle(enc.wild, enc.map);
        }
        lastPlayerPos = { x: player.x, y: player.y };
        return;
      }

      inTallGrass = Boolean(isInsideRealTallGrass);

      if (lastPlayerPos && inTallGrass && encounterCooldown <= 0) {
        const moved = Math.hypot(player.x - lastPlayerPos.x, player.y - lastPlayerPos.y);
        if (moved > 0.2 && moved < 40) {
          grassStepAccum += moved;
          if (grassStepAccum >= 14) {
            grassStepAccum = 0;
            if (Math.random() < 0.35) {
              const wild = rollWildEncounter(currentMap);
              pendingEncounter = { wild, map: currentMap, timer: 1.45, duration: 1.45 };
            }
          }
        }
      } else if (!inTallGrass) {
        grassStepAccum = 0;
      }
      lastPlayerPos = { x: player.x, y: player.y };
    },
    collectRenderables(renderables, currentMap, ctx, player) {
      if (pendingEncounter && player) {
        const prog = 1 - Math.max(0, pendingEncounter.timer / pendingEncounter.duration);
        const bounce = Math.sin(Math.min(1, prog * 2.5) * Math.PI) * 5;
        const v = pendingEncounter.wild?.variant || 'normal';
        renderables.push({
          sortY: player.y + 30,
          draw: () => {
            ctx.save();
            const bx = player.x + 8;
            const by = player.y - 11 - bounce;
            // Pokémon-style alert bubble above player's head
            ctx.fillStyle = v === 'shiny' ? '#fef08a' : v === 'shadow' ? '#3b0764' : '#ffffff';
            ctx.strokeStyle = v === 'shiny' ? '#ca8a04' : v === 'shadow' ? '#c084fc' : '#0f172a';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(bx - 7, by - 9, 14, 12, 3);
            ctx.fill();
            ctx.stroke();

            ctx.font = '900 8.5px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = v === 'shiny' ? '#b45309' : v === 'shadow' ? '#f0abfc' : '#dc2626';
            const mark = v === 'shiny' ? '!✨' : v === 'shadow' ? '!🌑' : '!';
            ctx.fillText(mark, bx, by);
            ctx.restore();
          }
        });
        return;
      }
      // Show subtle indicator when player steps into real map bushes.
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
