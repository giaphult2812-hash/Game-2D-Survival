/**
 * Unified Linh Thú System (Single Source of Truth: window.LinhThuData)
 * Combines:
 * 1. Overworld Spawning & Calm Movement (Home, Forest, Lake)
 * 2. 2.5D Battle & Capture Arena (ATK / SP.ATK / STATUS, Evolution Lv.16/32, Max Lv.50)
 * 3. Built-in Linh Thú Dex & 20-Frame Soft-Mesh Preview Studio inside http://localhost:3000/
 */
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

  function calcStats(speciesId, lv) {
    const sp = getSpecies(speciesId);
    const b = sp ? sp.stats : { hp: 60, atk: 60, def: 60, spAtk: 60, spDef: 60, spd: 60 };
    const scale = (stat) => Math.floor((stat * 2 * lv) / 100) + lv + 10;
    const maxHp = Math.floor((b.hp * 2 * lv) / 100) + lv + 20;
    return {
      maxHp,
      atk: scale(b.atk),
      def: scale(b.def),
      spAtk: scale(b.spAtk),
      spDef: scale(b.spDef),
      spd: scale(b.spd)
    };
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

  function createInstance(speciesId, level, isShiny = false) {
    const st = calcStats(speciesId, level);
    return {
      uid: 'lt_' + Math.random().toString(36).slice(2, 8),
      speciesId,
      isShiny,
      level: Math.min(50, level),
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

  const wildSpawns = {
    home: [
      { id: 'w_home_1', speciesId: '001_hat_lua', level: 4, isShiny: false, x: 282, y: 268, vx: 8, vy: 4, facing: -1, timer: 2.5 },
      { id: 'w_home_2', speciesId: '004_kien_lua', level: 5, isShiny: false, x: 266, y: 254, vx: -7, vy: 4, facing: 1, timer: 2.8 },
      { id: 'w_home_3', speciesId: '007_nghe', level: 5, isShiny: false, x: 224, y: 274, vx: 6, vy: -5, facing: -1, timer: 3.0 },
      { id: 'w_home_4', speciesId: '010_chuon_chuon_kim', level: 8, isShiny: true, x: 245, y: 235, vx: 9, vy: 4, facing: -1, timer: 2.6 }
    ],
    forest: [
      { id: 'w_for_1', speciesId: '001_hat_lua', level: 6, isShiny: false, x: 220, y: 210, vx: 8, vy: -5, facing: -1, timer: 2.5 },
      { id: 'w_for_2', speciesId: '004_kien_lua', level: 9, isShiny: true, x: 320, y: 295, vx: -8, vy: 6, facing: 1, timer: 2.8 },
      { id: 'w_for_3', speciesId: '002_bong_lua', level: 17, isShiny: false, x: 290, y: 150, vx: 9, vy: 5, facing: -1, timer: 2.5 },
      { id: 'w_for_4', speciesId: '005_kien_canh', level: 18, isShiny: false, x: 175, y: 270, vx: 7, vy: -6, facing: -1, timer: 2.6 },
      { id: 'w_for_5', speciesId: '006_kien_ba_khoang', level: 32, isShiny: false, x: 400, y: 245, vx: -7, vy: -5, facing: 1, timer: 3.0 },
      { id: 'w_for_6', speciesId: '010_chuon_chuon_kim', level: 12, isShiny: false, x: 255, y: 185, vx: 10, vy: 5, facing: -1, timer: 2.4 }
    ],
    lake: [
      { id: 'w_lake_1', speciesId: '007_nghe', level: 7, isShiny: false, x: 210, y: 220, vx: 7, vy: 5, facing: -1, timer: 2.8 },
      { id: 'w_lake_2', speciesId: '008_suu_nhi', level: 18, isShiny: true, x: 310, y: 260, vx: -7, vy: -5, facing: 1, timer: 2.6 },
      { id: 'w_lake_3', speciesId: '009_trau_nuoc', level: 32, isShiny: false, x: 260, y: 175, vx: 6, vy: 4, facing: -1, timer: 3.0 },
      { id: 'w_lake_4', speciesId: '010_chuon_chuon_kim', level: 14, isShiny: false, x: 185, y: 165, vx: 9, vy: -4, facing: -1, timer: 2.5 }
    ]
  };

  let nearestWild = null;
  let battleState = null;
  let uiMounted = false;

  // Embedded Dex Preview state
  let dexPreviewPlayer = null;
  let dexSelectedId = '001_hat_lua';
  let dexFacing = -1;
  let dexPaused = false;
  let dexShiny = false;
  let dexFilter = 'all';
  let dexAnimKey = 'idle';
  let dexRafId = null;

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
    modal.style.cssText = 'display:none;position:fixed;inset:0;z-index:9999;background:rgba(6,10,18,0.86);backdrop-filter:blur(4px);align-items:center;justify-content:center;padding:12px;font-family:system-ui,sans-serif;color:#f1f5f9';
    modal.innerHTML = `
      <div style="background:#0f172a;border:2px solid #2dd4bf;border-radius:16px;max-width:980px;width:100%;max-height:92vh;display:flex;flex-direction:column;padding:14px;box-shadow:0 20px 50px rgba(0,0,0,0.7)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <strong id="ltModalTitle" style="font-size:15px;color:#5eead4">🐾 LINH THÚ &amp; TỪ ĐIỂN</strong>
            <div id="ltTabBar" style="display:flex;gap:6px">
              <button id="ltTabDex" style="background:#0d9488;color:#fff;border:none;border-radius:7px;padding:5px 11px;font-weight:700;font-size:12px;cursor:pointer">📖 Từ Điển &amp; Preview 20-Frame</button>
              <button id="ltTabParty" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:7px;padding:5px 11px;font-weight:700;font-size:12px;cursor:pointer">🎒 Đội Hình</button>
            </div>
          </div>
          <button id="ltCloseBtn" style="background:#1e293b;color:#cbd5e1;border:1px solid #475569;border-radius:8px;padding:5px 11px;cursor:pointer;font-weight:700">✖ Đóng</button>
        </div>

        <!-- BATTLE VIEW -->
        <div id="ltBattleView" style="display:none">
          <canvas id="ltBattleCanvas" width="700" height="320" style="width:100%;max-height:340px;object-fit:contain;border-radius:12px;border:1px solid #334155;background:#0b1322;display:block"></canvas>
          <div id="ltLog" style="margin:8px 0;padding:8px 10px;background:#090e1a;border:1px solid #1e293b;border-radius:8px;font-size:12.5px;color:#fde047;min-height:20px"></div>
          <div id="ltMovesBar" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:8px"></div>
          <div style="display:flex;gap:8px">
            <button id="ltCatchBtn" style="flex:1;background:linear-gradient(135deg,#0d9488,#0f766e);color:#fff;border:none;border-radius:9px;padding:9px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px"><img src="assets/items/linh_cau.png?v=20261129_1" alt="" style="width:18px;height:18px;image-rendering:pixelated"> Ném Linh Cầu</button>
            <button id="ltRunBtn" style="background:#334155;color:#fff;border:none;border-radius:9px;padding:9px 16px;font-weight:700;cursor:pointer">🏃 Rút Lui</button>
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
                <label style="font-size:11px;color:#cbd5e1;cursor:pointer"><input type="checkbox" id="ltDexMesh" /> 🦴 Lưới</label>
              </div>
            </div>
            <canvas id="ltDexCanvas" width="520" height="360" style="width:100%;height:300px;object-fit:contain;border-radius:8px;border:1px solid #24344d;background:radial-gradient(circle at 50% 60%,#244a38 0%,#0d1c16 80%)"></canvas>
            <div id="ltDexCaption" style="font-size:11.5px;color:#fde047;background:#090e1a;padding:6px 8px;border-radius:6px;border:1px solid #1e293b">01. Đang tải...</div>
            <div id="ltDexTimeline" style="display:grid;grid-template-columns:repeat(10,1fr);gap:3px"></div>
          </div>
          <div style="background:#111927;border:1px solid #24344d;border-radius:10px;padding:10px;overflow-y:auto;max-height:66vh;display:flex;flex-direction:column;gap:8px">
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

    document.getElementById('ltCloseBtn').onclick = closeModal;
    document.getElementById('ltRunBtn').onclick = closeModal;
    document.getElementById('ltCatchBtn').onclick = attemptCatch;
    document.getElementById('ltTabDex').onclick = () => openModalTab('dex');
    document.getElementById('ltTabParty').onclick = () => openModalTab('party');
    document.getElementById('ltDexPause').onclick = () => {
      dexPaused = !dexPaused;
      document.getElementById('ltDexPause').textContent = dexPaused ? '▶️' : '⏸️';
    };
    document.getElementById('ltDexFlip').onclick = () => { dexFacing *= -1; };
    document.getElementById('ltDexShiny').onclick = () => {
      dexShiny = !dexShiny;
      document.getElementById('ltDexShiny').style.background = dexShiny ? '#eab308' : '#1e293b';
      document.getElementById('ltDexShiny').style.color = dexShiny ? '#0f172a' : '#fde047';
      loadDexMonster(dexSelectedId);
    };
  }

  function closeModal() {
    battleState = null;
    if (dexRafId) { cancelAnimationFrame(dexRafId); dexRafId = null; }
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
        if (p && spMap[p.speciesId]) {
          const sp = spMap[p.speciesId];
        const maxHp = (p.stats && p.stats.maxHp) ? p.stats.maxHp : 50;
        const curHp = Math.max(0, Math.min(maxHp, typeof p.hp === 'number' ? p.hp : maxHp));
        const hpPct = Math.round((curHp / maxHp) * 100);
        const hpColor = hpPct > 50 ? '#22c55e' : (hpPct > 20 ? '#eab308' : '#ef4444');
        const isActive = (i === activePartyIdx);
        html += `<div onclick="window.LinhThuSystem.selectSidebarSlot(${i})" title="${sp.name} Lv.${p.level} (HP: ${curHp}/${maxHp}) - Bấm để chọn ra trận" style="width:142px;display:flex;align-items:center;gap:7px;padding:5px 7px;border-radius:10px;cursor:pointer;background:${isActive ? 'rgba(13,148,136,0.34)' : 'rgba(15,23,42,0.82)'};border:${isActive ? '1.5px solid #2dd4bf' : '1px solid rgba(148,163,184,0.28)'};box-shadow:${isActive ? '0 0 12px rgba(45,212,191,0.35)' : '0 3px 10px rgba(0,0,0,0.4)'};backdrop-filter:blur(6px);transition:transform 0.12s;">
          <img src="${sp.imgSrc}" style="width:28px;height:28px;object-fit:contain;image-rendering:pixelated;flex-shrink:0;" />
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
    document.getElementById('ltTabBar').style.display = 'flex';
    document.getElementById('ltBattleView').style.display = 'none';
    document.getElementById('ltPartyView').style.display = tab === 'party' ? 'block' : 'none';
    document.getElementById('ltDexView').style.display = tab === 'dex' ? 'grid' : 'none';
    document.getElementById('ltTabDex').style.background = tab === 'dex' ? '#0d9488' : '#1e293b';
    document.getElementById('ltTabParty').style.background = tab === 'party' ? '#0d9488' : '#1e293b';

    if (tab === 'party') renderPartyList();
    if (tab === 'dex') initDexView();
    document.getElementById('linhThuModal').style.display = 'flex';
  }

  function renderPartyList() {
    ensurePartyInitialized();
    document.getElementById('ltModalTitle').textContent = `🎒 ĐỘI HÌNH LINH THÚ (${party.length} con • Max Lv.50)`;
    const pv = document.getElementById('ltPartyView');
    pv.innerHTML = party.map((p, idx) => {
      const sp = getSpecies(p.speciesId);
      if (!sp) return '';
      const moves = getActiveMoves(p.speciesId, p.level).map((m) => m.name).join(', ');
      return `
        <div style="display:flex;align-items:center;gap:12px;padding:10px;margin-bottom:8px;background:#1e293b;border:1px solid ${idx === activePartyIdx ? '#2dd4bf' : '#334155'};border-radius:10px">
          <img src="${sp.baseImage}" style="width:50px;height:50px;object-fit:contain;background:#0f172a;border-radius:8px;padding:4px" />
          <div style="flex:1">
            <div style="font-weight:800;font-size:14px">${sp.dexNumber} ${sp.name} ${p.isShiny ? '<span style="color:#fde047;font-size:11px">✨ SHINY</span>' : ''} <span style="color:#fde047">Lv.${p.level}</span></div>
            <div style="font-size:11.5px;color:#94a3b8">HP ${p.hp}/${p.stats.maxHp} • ATK ${p.stats.atk} • SP.ATK ${p.stats.spAtk} • SPD ${p.stats.spd}</div>
            <div style="font-size:11px;color:#5eead4;margin-top:2px">Chiêu: ${moves}</div>
          </div>
          <button onclick="window.LinhThuSystem.setActive(${idx})" style="background:${idx === activePartyIdx ? '#0d9488' : '#334155'};color:#fff;border:none;border-radius:8px;padding:7px 12px;font-weight:700;cursor:pointer">
            ${idx === activePartyIdx ? '✅ Xuất trận' : 'Chọn'}
          </button>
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

  function loadDexMonster(id) {
    const reg = getRegistry();
    const sp = getSpecies(id) || reg[0];
    if (!sp || !window.LinhThuData) return;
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

    dexPreviewPlayer = new window.LinhThuData.LinhThuRigPlayer(sp, dexShiny);
    document.getElementById('ltDexTitle').textContent = `${sp.dexNumber} ${sp.name} (${sp.element})${dexShiny ? ' ✨ SHINY' : ''}`;
    document.getElementById('ltDexStats').textContent =
      `HP ${sp.stats.hp} • ATK ${sp.stats.atk} • DEF ${sp.stats.def} • SP.ATK ${sp.stats.spAtk} • SP.DEF ${sp.stats.spDef} • SPD ${sp.stats.spd}`;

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
      const b = document.createElement('button');
      b.style.cssText = `display:flex;justify-content:space-between;align-items:center;text-align:left;background:${dexAnimKey === sk.id ? '#2ec4b6' : '#1e293b'};color:${dexAnimKey === sk.id ? '#091018' : '#f1f5f9'};border:1px solid #334155;border-radius:6px;padding:5px 8px;font-size:11px;font-weight:700;cursor:pointer`;
      b.innerHTML = `<span>${sk.name} <small style="opacity:.75">${sk.damageClass} • ${cats[sk.category] || ''}</small></span><span style="font-size:10px;opacity:.85">${entry.badge}</span>`;
      b.onclick = () => {
        dexAnimKey = sk.id;
        dexPaused = false;
        document.getElementById('ltDexDesc').textContent = sk.desc;
        dexPreviewPlayer.play(sk.id, () => { dexAnimKey = 'idle'; });
      };
      skEl.appendChild(b);
    });
    dexPreviewPlayer.play(dexAnimKey, () => { dexAnimKey = 'idle'; });
  }

  function startBattle(wildMob, currentMap) {
    mountUI();
    ensurePartyInitialized();
    const ally = party[activePartyIdx];
    ally.hp = ally.stats.maxHp;
    const enemy = createInstance(wildMob.speciesId, wildMob.level, Boolean(wildMob.isShiny));

    const allySp = getSpecies(ally.speciesId);
    const enemySp = getSpecies(enemy.speciesId);
    const Rig = window.LinhThuData.LinhThuRigPlayer;

    battleState = {
      wildMob, currentMap, ally, enemy,
      allyRig: new Rig(allySp, Boolean(ally.isShiny)),
      enemyRig: new Rig(enemySp, Boolean(enemy.isShiny)),
      activeMove: null,
      lastFrameTime: performance.now(),
      busy: false, shake: 0, popup: null, enemyFlash: 0, allyFlash: 0
    };

    document.getElementById('ltTabBar').style.display = 'none';
    document.getElementById('ltModalTitle').textContent = `⚔️ CHẠM TRÁN ${enemySp.name.toUpperCase()}${enemy.isShiny ? ' ✨ SHINY' : ''} Lv.${enemy.level}!`;
    document.getElementById('ltPartyView').style.display = 'none';
    document.getElementById('ltDexView').style.display = 'none';
    document.getElementById('ltBattleView').style.display = 'block';
    document.getElementById('ltLog').textContent = `✨ ${allySp.name} Lv.${ally.level} xuất trận! Chọn chiêu hoặc Ném Cầu Bắt Thú.`;
    renderMoveButtons();
    document.getElementById('linhThuModal').style.display = 'flex';
    requestAnimationFrame(renderBattleFrame);
  }

  function renderMoveButtons() {
    if (!battleState) return;
    const bar = document.getElementById('ltMovesBar');
    const moves = getActiveMoves(battleState.ally.speciesId, battleState.ally.level);
    bar.innerHTML = '';
    moves.forEach((m) => {
      const btn = document.createElement('button');
      btn.disabled = battleState.busy;
      btn.style.cssText = 'background:#1e293b;color:#f8fafc;border:1px solid #38bdf8;border-radius:9px;padding:9px 10px;text-align:left;cursor:pointer;font-weight:700;font-size:12.5px';
      btn.innerHTML = `${m.name} <span style="float:right;color:#fde047;font-size:11px">${m.damageClass} ${m.power ? '• ' + m.power : ''}</span>`;
      btn.onclick = () => executePlayerMove(m);
      bar.appendChild(btn);
    });
  }

  function executePlayerMove(move) {
    if (!battleState || battleState.busy) return;
    battleState.busy = true;
    renderMoveButtons();

    const { ally, enemy } = battleState;
    let dmg = 0;
    if (move.power > 0) {
      const atkStat = move.damageClass === 'SP_ATK' ? ally.stats.spAtk : ally.stats.atk;
      const defStat = move.damageClass === 'SP_ATK' ? enemy.stats.spDef : enemy.stats.def;
      dmg = Math.max(8, Math.round((((2 * ally.level) / 5 + 2) * move.power * (atkStat / defStat)) / 36 + 4));
      enemy.hp = Math.max(0, enemy.hp - dmg);
    }

    battleState.activeMove = move;
    battleState.allyRig.play(move.id, () => {
      if (!battleState) return;
      battleState.activeMove = null;
      if (enemy.hp <= 0) {
        winBattle(false);
        return;
      }
      const eMoves = getActiveMoves(enemy.speciesId, enemy.level);
      const eMove = eMoves[Math.floor(Math.random() * eMoves.length)];
      const eDmg = eMove && eMove.power > 0 ? Math.max(5, Math.round(eMove.power * 0.25)) : 0;
      ally.hp = Math.max(1, ally.hp - eDmg);
      battleState.allyFlash = 0.35;
      battleState.shake = 5;
      battleState.enemyRig.play(eMove ? eMove.id : 'tackle_seed', () => {
        if (!battleState) return;
        battleState.busy = false;
        renderMoveButtons();
      });
      document.getElementById('ltLog').textContent = `⚡ ${getSpecies(enemy.speciesId).name} phản công bằng ${eMove?.name || 'Lao Húc'}${eDmg > 0 ? ` (-${eDmg} HP)!` : '!'}`;
    });

    if (dmg > 0) {
      battleState.enemyFlash = 0.45;
      battleState.shake = move.power >= 80 ? 10 : 5;
    }
    battleState.popup = { text: dmg > 0 ? `-${dmg} (${move.damageClass})` : 'HIỆU ỨNG!', x: 520, y: 95, color: '#fde047', timer: 1.0 };
    document.getElementById('ltLog').textContent = `🔥 ${getSpecies(ally.speciesId).name} dùng ${move.name}${dmg > 0 ? ` gây ${dmg} sát thương!` : '!'}`;
  }

  function attemptCatch() {
    if (!battleState || battleState.busy) return;
    battleState.busy = true;
    renderMoveButtons();
    const { enemy } = battleState;
    const rate = 0.45 + (1 - enemy.hp / enemy.stats.maxHp) * 0.5;
    document.getElementById('ltLog').textContent = '🎯 Đang ném Cầu Bắt Thú...';

    setTimeout(() => {
      if (!battleState) return;
      if (Math.random() <= rate) {
        party.push(enemy);
        document.getElementById('linhThuHudBtn').textContent = `🐾 Linh Thú (${party.length})`;
        battleState.popup = { text: 'THU PHỤC!', x: 520, y: 95, color: '#2dd4bf', timer: 1.0 };
        document.getElementById('ltLog').textContent = `🎉 Đã bắt được ${getSpecies(enemy.speciesId).name} Lv.${enemy.level}!`;
        setTimeout(() => winBattle(true), 850);
      } else {
        document.getElementById('ltLog').textContent = '💨 Quái thú thoát khỏi cầu! Hãy đánh yếu nó thêm!';
        battleState.busy = false;
        renderMoveButtons();
      }
    }, 750);
  }

  function winBattle(caught) {
    if (!battleState) return;
    const { ally, enemy, wildMob } = battleState;
    const gainedLv = enemy.level >= ally.level ? 2 : 1;
    ally.level = Math.min(50, ally.level + gainedLv);
    const evo = getEvolveTarget(ally.speciesId);
    let evoMsg = '';
    if (evo && ally.level >= evo.lv) {
      ally.speciesId = evo.to;
      evoMsg = ` 🌟 TIẾN HÓA THÀNH ${getSpecies(ally.speciesId).name.toUpperCase()}!`;
    }
    ally.stats = calcStats(ally.speciesId, ally.level);
    ally.hp = ally.stats.maxHp;

    if (caught) {
      wildMob.x = 140 + Math.random() * 260;
      wildMob.y = 140 + Math.random() * 220;
    }

    document.getElementById('ltLog').textContent = `🏆 Chiến thắng! ${getSpecies(ally.speciesId).name} lên Lv.${ally.level}!${evoMsg}`;
    setTimeout(closeModal, 1100);
  }

  function renderBattleFrame(now = performance.now()) {
    if (!battleState) return;
    const c = document.getElementById('ltBattleCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const W = c.width, H = c.height;
    const dt = Math.min(50, now - (battleState.lastFrameTime || now));
    battleState.lastFrameTime = now;

    battleState.allyRig.update(dt);
    battleState.enemyRig.update(dt);
    if (battleState.enemyFlash > 0) battleState.enemyFlash -= dt / 1000;
    if (battleState.allyFlash > 0) battleState.allyFlash -= dt / 1000;

    ctx.clearRect(0, 0, W, H);

    const sx = battleState.shake > 0 ? (Math.random() - 0.5) * battleState.shake * 2 : 0;
    const sy = battleState.shake > 0 ? (Math.random() - 0.5) * battleState.shake * 2 : 0;
    if (battleState.shake > 0) battleState.shake *= 0.85;

    ctx.save();
    ctx.translate(sx, sy);
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#172554'); grad.addColorStop(0.55, '#1e3a5f'); grad.addColorStop(1, '#14532d');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(520, 200, 95, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(180, 300, 115, 32, 0, 0, Math.PI * 2); ctx.fill();

    // HD 512x512 Soft-Mesh Enemy (top-right, facing left) & Ally (bottom-left, flipped facing right)
    const eAlpha = battleState.enemyFlash > 0 && Math.floor(battleState.enemyFlash * 20) % 2 === 0 ? 0.28 : 1;
    battleState.enemyRig.drawAt(ctx, 520, 204, 155, -1, eAlpha);

    const aAlpha = battleState.allyFlash > 0 && Math.floor(battleState.allyFlash * 20) % 2 === 0 ? 0.28 : 1;
    const allyInfo = battleState.allyRig.drawAt(ctx, 180, 304, 185, 1, aAlpha);

    // Synced Cel-Shaded VFX from Rig Engine onto Enemy!
    if (battleState.activeMove && allyInfo) {
      battleState.allyRig.drawStageVfx(
        ctx,
        battleState.activeMove,
        allyInfo.pose,
        allyInfo.t,
        180 - allyInfo.pose.dx * 0.5,
        215,
        520,
        135
      );
    }

    if (battleState.popup && battleState.popup.timer > 0) {
      battleState.popup.timer -= dt / 1000;
      battleState.popup.y -= 0.6;
      ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
      ctx.strokeStyle = '#000'; ctx.lineWidth = 4;
      ctx.strokeText(battleState.popup.text, battleState.popup.x, battleState.popup.y);
      ctx.fillStyle = battleState.popup.color;
      ctx.fillText(battleState.popup.text, battleState.popup.x, battleState.popup.y);
    }
    ctx.restore();

    drawHp(ctx, 24, 20, `${getSpecies(battleState.enemy.speciesId).name}${battleState.enemy.isShiny ? ' ✨' : ''} Lv.${battleState.enemy.level}`, battleState.enemy.hp, battleState.enemy.stats.maxHp);
    drawHp(ctx, 410, 250, `${getSpecies(battleState.ally.speciesId).name}${battleState.ally.isShiny ? ' ✨' : ''} Lv.${battleState.ally.level}`, battleState.ally.hp, battleState.ally.stats.maxHp);
    requestAnimationFrame(renderBattleFrame);
  }

  function drawHp(ctx, x, y, label, hp, maxHp) {
    ctx.fillStyle = 'rgba(15,23,42,0.88)'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
    ctx.fillRect(x, y, 260, 52); ctx.strokeRect(x, y, 260, 52);
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 12.5px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(label, x + 10, y + 19);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(x + 10, y + 28, 240, 12);
    const ratio = Math.max(0, hp / maxHp);
    ctx.fillStyle = ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#eab308' : '#ef4444';
    ctx.fillRect(x + 10, y + 28, 240 * ratio, 12);
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'b' && nearestWild && !battleState) startBattle(nearestWild.mob, nearestWild.map);
    else if (k === 'p' && !battleState) openModalTab('dex');
  });

  window.addEventListener('linh-thu-data-ready', () => {
    ensurePartyInitialized();
    getRegistry().forEach((m) => getSprite(m.id));
  });

  window.LinhThuSystem = {
    setActive(idx) {
      activePartyIdx = idx;
      renderPartyList();
    },
    update(dt, currentMap, player, isPaused) {
      mountUI();
      if (!document.getElementById('pixelmonPartySidebar')) renderPixelmonSidebar();
      if (isPaused || battleState) return;
      const list = wildSpawns[currentMap] || [];
      nearestWild = null;
      let bestDist = 42;

      for (const m of list) {
        m.timer -= dt;
        if (m.timer <= 0) {
          m.timer = 2.8 + Math.random() * 2.5;
          if (Math.random() < 0.5) { m.vx = 0; m.vy = 0; }
          else { m.vx = (Math.random() - 0.5) * 14; m.vy = (Math.random() - 0.5) * 14; }
        }
        m.x = Math.max(48, Math.min(460, m.x + m.vx * dt));
        m.y = Math.max(48, Math.min(460, m.y + m.vy * dt));
        if (Math.abs(m.vx) > 0.5) m.facing = m.vx > 0 ? 1 : -1;

        if (player) {
          const d = Math.hypot(m.x - player.x, m.y - player.y);
          if (d < bestDist) { bestDist = d; nearestWild = { mob: m, map: currentMap }; }
        }
      }
    },
    collectRenderables(renderables, currentMap, ctx) {
      const list = wildSpawns[currentMap] || [];
      const now = performance.now();
      for (const m of list) {
        const sp = getSpecies(m.speciesId);
        if (!sp) continue;
        renderables.push({
          sortY: m.y + 8,
          draw: () => {
            const im = getSprite(m.speciesId, Boolean(m.isShiny));
            const pxKey = `${m.speciesId}_${m.isShiny ? 'shiny' : 'norm'}`;
            const pxSprite = pixelCache[pxKey] || (im && im.complete && im.naturalWidth > 0 ? buildPixelSprite(im, m.speciesId, Boolean(m.isShiny)) : null);
            const isMoving = Math.abs(m.vx) > 0.5 || Math.abs(m.vy) > 0.5;
            const calmSway = isMoving ? Math.sin(now * 0.008 + m.x) * 0.04 : 0;
            const isFlying = (sp.locomotions || []).includes('fly');
            const hoverY = isFlying ? -2.0 - Math.cos(now * 0.012 + m.x) * 0.45 : 0;
            const drawSize = (m.speciesId === '001_hat_lua' || m.speciesId === '004_kien_lua' || m.speciesId === '007_nghe' || m.speciesId === '010_chuon_chuon_kim') ? 11 : (m.speciesId === '002_bong_lua' || m.speciesId === '005_kien_canh' || m.speciesId === '008_suu_nhi') ? 13 : 15;
            const cx = Math.round(m.x + 8), footY = Math.round(m.y + 8);

            ctx.save();
            ctx.imageSmoothingEnabled = false; // Crisp Pixel Art on 16x16 world map!
            ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
            ctx.beginPath(); ctx.ellipse(cx, footY, drawSize * 0.38, 1.9, 0, 0, Math.PI * 2); ctx.fill();

            if (pxSprite) {
              ctx.save();
              ctx.translate(cx, Math.round(footY - drawSize * 0.5 + hoverY));
              ctx.rotate(calmSway);
              if (m.facing > 0) ctx.scale(-1, 1);
              ctx.drawImage(pxSprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
              ctx.restore();
            }

            ctx.font = 'bold 4.2px sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = 'rgba(9, 14, 26, 0.92)';
            const lbl = `${m.isShiny ? '✨ ' : ''}${sp.name} Lv.${m.level}`;
            ctx.strokeText(lbl, cx, footY - drawSize - 1.5);
            ctx.fillStyle = m.isShiny ? '#5eead4' : '#fef08a';
            ctx.fillText(lbl, cx, footY - drawSize - 1.5);

            if (nearestWild && nearestWild.mob === m) {
              ctx.fillStyle = 'rgba(13,148,136,0.95)';
              ctx.fillRect(cx - 17, footY - drawSize - 11.5, 34, 6.5);
              ctx.fillStyle = '#fff';
              ctx.font = 'bold 4.2px sans-serif';
              ctx.fillText('[B] Bắt / Đấu', cx, footY - drawSize - 7);
            }
            ctx.restore();
          }
        });
      }
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountUI);
  else mountUI();
})();
