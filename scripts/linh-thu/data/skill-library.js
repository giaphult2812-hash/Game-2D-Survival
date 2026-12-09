/**
 * Kho Chiêu Thức Mở Rộng (20 Chiêu mới phủ đủ 10 Hệ)
 * Tất cả chiêu ở đây đều tự động gộp vào MOVES_DB — chỉ cần copy `id` gắn vào `learnset` trong registry.js!
 */
export const SKILL_LIBRARY_EXTRA = {
  // === THƯỜNG / THÁNH KIẾM ===
  holy_sword_slash: {
    id: 'holy_sword_slash', name: 'Thánh Kiếm Phán Quyết', type: 'THƯỜNG', damageClass: 'SP_ATK', category: 'summon', power: 125,
    pp: 5, accuracy: 95, priority: 0,
    bodyAction: 'ultimate_burst', vfx: 'none', pvfx: 'custom/holy_sword_slash', pvfxAnchor: 'center', pvfxScale: 2.3, pvfxStart: 0.12, pvfxEnd: 0.92, pvfxImpactT: 0.54,
    desc: 'SP.ATK (Phép) • Triệu hồi: Gọi Thánh Kiếm Hoàng Kim giáng xuống chẻ đôi mặt đất!'
  },
  // === HỎA ===
  crimson_flame_slash: {
    id: 'crimson_flame_slash', name: 'Huyết Viêm Trảm', type: 'HỎA', damageClass: 'ATK', category: 'melee', power: 95,
    pp: 15, accuracy: 95, priority: 0, statusEffect: 'burn', statusChance: 0.25,
    bodyAction: 'slash_attack', vfx: 'flame_charge', pvfx: 'fire/fire-dash', pvfxAnchor: 'mid', pvfxScale: 2.7,
    spineVfx: 'seffect_60002', spineZoom: 1.9, spineAnchor: 'center',
    desc: 'ATK (Vật lý) • Áp sát: Chém vệt trăng khuyết lửa đỏ rực, có 25% gây Bỏng.'
  },
  crimson_spear_meteor: {
    id: 'crimson_spear_meteor', name: 'Hỏa Thương Phá Địa', type: 'HỎA', damageClass: 'ATK', category: 'summon', power: 115,
    pp: 10, accuracy: 90, priority: 0, statusEffect: 'burn', statusChance: 0.3,
    bodyAction: 'dash_attack', vfx: 'fire_orb', pvfx: 'explosions/fire-nova', pvfxAnchor: 'center', pvfxScale: 2.8,
    spineVfx: 'seffect_60005', spineZoom: 1.95, spineAnchor: 'ground',
    desc: 'ATK (Vật lý) • Triệu hồi: Phóng thương đỏ từ trên cao nổ tung mặt đất!'
  },
  flame_ring_aoe: {
    id: 'flame_ring_aoe', name: 'Vòng Lửa Hộ Thân', type: 'HỎA', damageClass: 'SP_ATK', category: 'summon', power: 75,
    pp: 15, accuracy: 100, priority: 0, statusEffect: 'burn', statusChance: 0.35,
    bodyAction: 'cast_roar', vfx: 'flame_charge', pvfx: 'fire/flame-ring', pvfxAnchor: 'ground', pvfxScale: 2.8,
    desc: 'SP.ATK (Phép) • Hiệu ứng: Bùng vòng lửa quanh mục tiêu, 35% gây Bỏng.'
  },
  meteor_drop: {
    id: 'meteor_drop', name: 'Thiên Thạch Viêm Hỏa', type: 'HỎA', damageClass: 'SP_ATK', category: 'summon', power: 120,
    pp: 5, accuracy: 90, priority: 0, statusEffect: 'burn', statusChance: 0.4,
    bodyAction: 'ultimate_burst', vfx: 'inferno_pillar', pvfx: 'fire/meteor-strike', pvfxAnchor: 'ground', pvfxScale: 2.9,
    spineVfx: 'seffect_60006', spineZoom: 2.0, spineAnchor: 'ground',
    desc: 'SP.ATK (Phép) • Triệu hồi: Triệu hồi thiên thạch rực lửa giáng thẳng xuống mục tiêu!'
  },
  // === LÔI (MỚI) ===
  thunder_shock: {
    id: 'thunder_shock', name: 'Tia Chớp Sơ Khai', type: 'LÔI', damageClass: 'SP_ATK', category: 'ranged', power: 45,
    pp: 30, accuracy: 100, priority: 0, statusEffect: 'paralyze', statusChance: 0.2,
    bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'lightning/arc-discharge', pvfxAnchor: 'center', pvfxScale: 2.8,
    desc: 'SP.ATK (Phép) • Bắn ra: Phóng tia điện hồ quang (20% gây Tê liệt).'
  },
  thunder_bolt: {
    id: 'thunder_bolt', name: 'Lôi Quang Kích', type: 'LÔI', damageClass: 'SP_ATK', category: 'summon', power: 90,
    pp: 15, accuracy: 95, priority: 0, statusEffect: 'paralyze', statusChance: 0.25,
    bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'lightning/lightning-strike', pvfxAnchor: 'ground', pvfxScale: 3.0,
    desc: 'SP.ATK (Phép) • Triệu hồi: Gọi cột sét giáng thẳng xuống mục tiêu (25% Tê liệt).'
  },
  storm_vortex: {
    id: 'storm_vortex', name: 'Lốc Xoáy Lôi Điện', type: 'LÔI', damageClass: 'SP_ATK', category: 'summon', power: 115,
    pp: 5, accuracy: 90, priority: 0, statusEffect: 'paralyze', statusChance: 0.35,
    bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'lightning/lightning-strike', pvfxAnchor: 'ground', pvfxScale: 2.9,
    spineVfx: 'seffect_60003', spineZoom: 1.95, spineAnchor: 'center',
    desc: 'SP.ATK (Phép) • Triệu hồi: Xoáy plasma điện lam cực đại giam giữ đối thủ!'
  },
  // === BĂNG (MỚI) ===
  frost_breath: {
    id: 'frost_breath', name: 'Hơi Thở Băng Giá', type: 'BĂNG', damageClass: 'SP_ATK', category: 'ranged', power: 60,
    pp: 20, accuracy: 95, priority: 0,
    bodyAction: 'projectile_shoot', vfx: 'water_wave', pvfx: 'ice/frost-breath', pvfxAnchor: 'mid', pvfxScale: 2.8,
    desc: 'SP.ATK (Phép) • Bắn ra: Thổi luồng khí lạnh đóng băng mục tiêu.'
  },
  ice_spike_crush: {
    id: 'ice_spike_crush', name: 'Băng Trụ Đâm Xuyên', type: 'BĂNG', damageClass: 'ATK', category: 'melee', power: 85,
    pp: 15, accuracy: 95, priority: 0,
    bodyAction: 'dash_attack', vfx: 'drill_pierce', pvfx: 'ice/ice-spike', pvfxAnchor: 'ground', pvfxScale: 2.9,
    desc: 'ATK (Vật lý) • Triệu hồi: Trồi gai băng nhọn từ dưới chân đối thủ.'
  },
  blizzard_storm: {
    id: 'blizzard_storm', name: 'Bão Tuyết Vĩnh Cửu', type: 'BĂNG', damageClass: 'SP_ATK', category: 'summon', power: 120,
    pp: 5, accuracy: 85, priority: 0,
    bodyAction: 'ultimate_burst', vfx: 'cyclone_pillar', pvfx: 'ice/blizzard', pvfxAnchor: 'ground', pvfxScale: 2.9,
    desc: 'SP.ATK (Phép) • Triệu hồi: Cơn bão tuyết phủ trắng cả sàn đấu!'
  },
  // === ĐÁ & THỔ (MỚI) ===
  rock_shatter_blow: {
    id: 'rock_shatter_blow', name: 'Nham Thạch Nghiền Nát', type: 'ĐÁ', damageClass: 'ATK', category: 'melee', power: 75,
    pp: 20, accuracy: 95, priority: 0,
    bodyAction: 'dash_attack', vfx: 'earth_quake', pvfx: 'impacts/rock-shatter', pvfxAnchor: 'center', pvfxScale: 2.9,
    desc: 'ATK (Vật lý) • Áp sát: Cú húc vỡ vụn nham thạch.'
  },
  earth_spike_trap: {
    id: 'earth_spike_trap', name: 'Địa Gai Phá Trận', type: 'THỔ', damageClass: 'ATK', category: 'summon', power: 90,
    pp: 15, accuracy: 95, priority: 0,
    bodyAction: 'cast_roar', vfx: 'earth_quake', pvfx: 'nature/earth-spike', pvfxAnchor: 'ground', pvfxScale: 2.9,
    desc: 'ATK (Vật lý) • Triệu hồi: Hàng gai đất nhọn đâm trồi lên từ lòng đất.'
  },
  boulder_crash: {
    id: 'boulder_crash', name: 'Thiên Thạch Đá Tảng', type: 'ĐÁ', damageClass: 'ATK', category: 'ranged', power: 110,
    pp: 10, accuracy: 90, priority: 0,
    bodyAction: 'projectile_shoot', vfx: 'earth_quake', pvfx: 'nature/boulder-toss', pvfxAnchor: 'ground', pvfxScale: 2.9,
    desc: 'ATK (Vật lý) • Bắn ra: Ném khối đá khổng lồ nghiền nát đối thủ.'
  },
  // === ĐỘC ===
  acid_splash_shot: {
    id: 'acid_splash_shot', name: 'Phun Axit Ăn Mòn', type: 'ĐỘC', damageClass: 'SP_ATK', category: 'ranged', power: 65,
    pp: 20, accuracy: 100, priority: 0, statusEffect: 'poison', statusChance: 0.35,
    bodyAction: 'projectile_shoot', vfx: 'toxic_cloud', pvfx: 'nature/acid-splash', pvfxAnchor: 'ground', pvfxScale: 2.8,
    desc: 'SP.ATK (Phép) • Bắn ra: Bắn dung dịch axit (35% gây Trúng Độc).'
  },
  blood_chalice_curse: {
    id: 'blood_chalice_curse', name: 'Huyết Ấn Tà Nguyền', type: 'ĐỘC', damageClass: 'SP_ATK', category: 'summon', power: 105,
    pp: 10, accuracy: 95, priority: 0, statusEffect: 'poison', statusChance: 0.5,
    bodyAction: 'cast_roar', vfx: 'toxic_cloud', pvfx: 'nature/poison-cloud', pvfxAnchor: 'ground', pvfxScale: 2.9,
    spineVfx: 'seffect_60004', spineZoom: 1.9, spineAnchor: 'ground',
    desc: 'SP.ATK (Phép) • Triệu hồi: Nguyền rủa bằng chén huyết ấn (50% gây Trúng Độc).'
  },
  // === THỦY / THẢO / PHI HÀNH ===
  whirlpool_trap: {
    id: 'whirlpool_trap', name: 'Xoáy Nước Cuốn Trôi', type: 'THỦY', damageClass: 'SP_ATK', category: 'summon', power: 80,
    pp: 15, accuracy: 95, priority: 0,
    bodyAction: 'cast_roar', vfx: 'water_wave', pvfx: 'water/whirlpool', pvfxAnchor: 'ground', pvfxScale: 2.9,
    desc: 'SP.ATK (Phép) • Triệu hồi: Tạo xoáy nước khổng lồ cuốn lấy đối thủ.'
  },
  thorn_wall_guard: {
    id: 'thorn_wall_guard', name: 'Tường Gai Hộ Mệnh', type: 'THẢO', damageClass: 'STATUS', category: 'status', power: 0,
    pp: 15, accuracy: 100, priority: 1, selfHealPct: 0.25,
    bodyAction: 'cast_roar', vfx: 'heal_aura', pvfx: 'nature/thorn-wall', pvfxAnchor: 'caster', pvfxScale: 2.9,
    desc: 'STATUS • Hỗ trợ: Dựng tường gai phòng ngự & hồi 25% HP.'
  },
  sonic_wing_burst: {
    id: 'sonic_wing_burst', name: 'Sóng Âm Phá Không', type: 'PHI HÀNH', damageClass: 'SP_ATK', category: 'ranged', power: 85,
    pp: 15, accuracy: 95, priority: 1,
    bodyAction: 'projectile_shoot', vfx: 'wind_slash', pvfx: 'wind/sonic-boom', pvfxAnchor: 'mid', pvfxScale: 2.6,
    desc: 'SP.ATK (Phép) • Ưu tiên +1: Vỗ cánh tạo sóng siêu âm công kích cực nhanh.'
  },
  divine_heal_light: {
    id: 'divine_heal_light', name: 'Ánh Sáng Thánh Phục', type: 'THẢO', damageClass: 'STATUS', category: 'status', power: 0,
    pp: 10, accuracy: 100, priority: 0, selfHealPct: 0.6,
    bodyAction: 'cast_roar', vfx: 'heal_aura', pvfx: 'holy/holy-heal', pvfxAnchor: 'caster', pvfxScale: 2.9,
    desc: 'STATUS • Hỗ trợ: Gọi cột sáng thánh thiện hồi phục tới 60% HP.'
  }
,
  // === 100 CHIÊU MỚI THEO KHO ANIMATION ===
  axe_cleave: { id: 'axe_cleave', name: 'Búa Tạ Bổ Củi', type: 'THƯỜNG', damageClass: 'ATK', category: 'melee', power: 75, pp: 15, accuracy: 95, priority: 0, bodyAction: 'slash_attack', vfx: 'none', pvfx: 'custom/axe_cleave', pvfxAnchor: 'center', pvfxScale: 2.2, pvfxStart: 0.14, pvfxEnd: 0.90, pvfxImpactT: 0.58, desc: 'Bổ rìu cực mạnh vào đối thủ.' },
  dagger_ambush: { id: 'dagger_ambush', name: 'Đoản Kiếm Ám Kích', type: 'THƯỜNG', damageClass: 'ATK', category: 'melee', power: 50, pp: 25, accuracy: 100, priority: 1, bodyAction: 'dash_attack', vfx: 'none', pvfx: 'custom/dagger_ambush', pvfxAnchor: 'center', pvfxScale: 2.2, pvfxStart: 0.14, pvfxEnd: 0.90, pvfxImpactT: 0.56, desc: 'Ưu tiên +1: Ra đòn chớp nhoáng bằng đoản kiếm.' },
  greatsword_arc: { id: 'greatsword_arc', name: 'Đại Kiếm Hoành Tảo', type: 'THƯỜNG', damageClass: 'ATK', category: 'melee', power: 95, pp: 10, accuracy: 95, priority: 0, bodyAction: 'slash_attack', vfx: 'impact_ring', pvfx: 'melee/greatsword-sweep', pvfxAnchor: 'center', pvfxScale: 2.6, desc: 'Vung đại kiếm quét ngang đầy uy lực.' },
  hammer_crush: { id: 'hammer_crush', name: 'Búa Sắt Nghiền Ép', type: 'THƯỜNG', damageClass: 'ATK', category: 'melee', power: 85, pp: 15, accuracy: 90, priority: 0, statusEffect: 'paralyze', statusChance: 0.2, bodyAction: 'dash_attack', vfx: 'impact_ring', pvfx: 'melee/hammer-smash', pvfxAnchor: 'ground', pvfxScale: 2.7, desc: 'Đập búa nặng nề (20% gây Tê liệt).' },
  rapier_combo: { id: 'rapier_combo', name: 'Liên Hoàn Kiếm Pháp', type: 'THƯỜNG', damageClass: 'ATK', category: 'melee', power: 70, pp: 20, accuracy: 100, priority: 0, bodyAction: 'slash_attack', vfx: 'impact_ring', pvfx: 'melee/rapier-flurry', pvfxAnchor: 'mid', pvfxScale: 2.8, desc: 'Đâm liên hoàn tốc độ cao nhiều nhát.' },
  shield_slam: { id: 'shield_slam', name: 'Khiên Sắt Húc Ngược', type: 'THƯỜNG', damageClass: 'ATK', category: 'melee', power: 65, pp: 20, accuracy: 100, priority: 0, bodyAction: 'dash_attack', vfx: 'impact_ring', pvfx: 'melee/shield-bash', pvfxAnchor: 'mid', pvfxScale: 2.7, desc: 'Dùng khiên húc bật lùi kẻ địch.' },
  spin_blade_dance: { id: 'spin_blade_dance', name: 'Toàn Phong Kiếm Vũ', type: 'THƯỜNG', damageClass: 'ATK', category: 'melee', power: 80, pp: 15, accuracy: 95, priority: 0, bodyAction: 'slash_attack', vfx: 'impact_ring', pvfx: 'melee/spin-slash', pvfxAnchor: 'center', pvfxScale: 2.6, desc: 'Xoay tròn chém xoáy diện rộng.' },
  uppercut_sky: { id: 'uppercut_sky', name: 'Thăng Long Quyền', type: 'THƯỜNG', damageClass: 'ATK', category: 'melee', power: 75, pp: 15, accuracy: 100, priority: 0, bodyAction: 'dash_attack', vfx: 'impact_ring', pvfx: 'melee/uppercut', pvfxAnchor: 'ground', pvfxScale: 2.8, desc: 'Cú đấm móc hất tung đối thủ lên không.' },
  crit_pierce_strike: { id: 'crit_pierce_strike', name: 'Điểm Huyệt Chí Mạng', type: 'THƯỜNG', damageClass: 'ATK', category: 'melee', power: 70, pp: 15, accuracy: 100, priority: 0, bodyAction: 'dash_attack', vfx: 'impact_ring', pvfx: 'impacts/crit-hit', pvfxAnchor: 'center', pvfxScale: 2.7, desc: 'Đánh vào yếu huyệt, tỉ lệ chí mạng cực cao.' },
  iron_guard_stance: { id: 'iron_guard_stance', name: 'Thiết Bích Hộ Thể', type: 'THƯỜNG', damageClass: 'STATUS', category: 'status', power: 0, pp: 20, accuracy: 100, priority: 1, selfHealPct: 0.25, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'impacts/block-guard', pvfxAnchor: 'caster', pvfxScale: 2.8, desc: 'Vào thế thủ vững chắc và hồi 25% HP.' },
  nature_aura_pulse: { id: 'nature_aura_pulse', name: 'Linh Khí Rừng Già', type: 'THẢO', damageClass: 'SP_ATK', category: 'ranged', power: 55, pp: 25, accuracy: 100, priority: 0, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'nature/nature-cast', pvfxAnchor: 'caster', pvfxScale: 2.8, desc: 'Giải phóng linh khí thảo mộc tấn công.' },
  pollen_dream: { id: 'pollen_dream', name: 'Phấn Hoa Mê Hoặc', type: 'THẢO', damageClass: 'STATUS', category: 'status', power: 0, pp: 15, accuracy: 85, priority: 0, statusEffect: 'sleep', statusChance: 0.85, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'nature/pollen-drift', pvfxAnchor: 'ground', pvfxScale: 2.8, desc: 'Rắc phấn hoa gây Trạng thái Ngủ (85%).' },
  thorn_barrage: { id: 'thorn_barrage', name: 'Mưa Gai Rừng Rậm', type: 'THẢO', damageClass: 'ATK', category: 'ranged', power: 70, pp: 20, accuracy: 95, priority: 0, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'projectiles/thorn-shot-impact', pvfxAnchor: 'center', pvfxScale: 2.9, desc: 'Bắn loạt gai nhọn xuyên giáp mục tiêu.' },
  wood_splinter_ram: { id: 'wood_splinter_ram', name: 'Mộc Trụ Phá Thành', type: 'THƯỜNG', damageClass: 'ATK', category: 'melee', power: 65, pp: 20, accuracy: 100, priority: 0, bodyAction: 'dash_attack', vfx: 'impact_ring', pvfx: 'impacts/wood-splinter', pvfxAnchor: 'center', pvfxScale: 2.9, desc: 'Lao thân gỗ cứng va chạm vỡ vụn.' },
  holy_sanctuary_bloom: { id: 'holy_sanctuary_bloom', name: 'Thánh Vực Sinh Mệnh', type: 'THẢO', damageClass: 'STATUS', category: 'status', power: 0, pp: 10, accuracy: 100, priority: 0, selfHealPct: 0.55, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'holy/sanctuary', pvfxAnchor: 'caster', pvfxScale: 2.5, desc: 'Tạo thánh vực thảo mộc hồi 55% HP.' },
  regen_leaf_aura: { id: 'regen_leaf_aura', name: 'Mầm Sống Tái Tạo', type: 'THẢO', damageClass: 'STATUS', category: 'status', power: 0, pp: 15, accuracy: 100, priority: 0, selfHealPct: 0.4, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'holy/regen-aura', pvfxAnchor: 'caster', pvfxScale: 2.9, desc: 'Hấp thụ sinh khí hồi phục 40% HP.' },
  holy_sword_nature: { id: 'holy_sword_nature', name: 'Lâm Kiếm Giáng Lâm', type: 'THẢO', damageClass: 'ATK', category: 'summon', power: 105, pp: 10, accuracy: 95, priority: 0, bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'holy/holy-sword-fall', pvfxAnchor: 'ground', pvfxScale: 2.7, desc: 'Triệu hồi đại kiếm ánh sáng xanh giáng xuống.' },
  purify_blossom: { id: 'purify_blossom', name: 'Thanh Tẩy Tâm Hồn', type: 'THẢO', damageClass: 'STATUS', category: 'status', power: 0, pp: 15, accuracy: 100, priority: 1, selfHealPct: 0.35, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'holy/purify', pvfxAnchor: 'caster', pvfxScale: 2.8, desc: 'Thanh tẩy và hồi phục 35% HP nhanh.' },
  vine_whip_crack: { id: 'vine_whip_crack', name: 'Quất Roi Mây Rừng', type: 'THẢO', damageClass: 'ATK', category: 'melee', power: 60, pp: 25, accuracy: 100, priority: 0, bodyAction: 'slash_attack', vfx: 'impact_ring', pvfx: 'melee/whip-crack', pvfxAnchor: 'mid', pvfxScale: 2.8, desc: 'Quất roi dây leo tạo tiếng nổ giòn giã.' },
  sun_beam_smite: { id: 'sun_beam_smite', name: 'Nhật Quang Thẩm Phán', type: 'THẢO', damageClass: 'SP_ATK', category: 'summon', power: 120, pp: 5, accuracy: 90, priority: 0, bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'holy/holy-smite', pvfxAnchor: 'ground', pvfxScale: 2.8, desc: 'Cột sáng mặt trời giáng thẳng thiêu đốt.' },
  fire_breath_cone: { id: 'fire_breath_cone', name: 'Hỏa Long Phun Lửa', type: 'HỎA', damageClass: 'SP_ATK', category: 'ranged', power: 85, pp: 15, accuracy: 95, priority: 0, statusEffect: 'burn', statusChance: 0.3, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'fire/fire-breath', pvfxAnchor: 'mid', pvfxScale: 2.5, desc: 'Phun luồng lửa rồng rộng lớn (30% Bỏng).' },
  flamethrower_jet: { id: 'flamethrower_jet', name: 'Súng Phun Lửa Đỏ', type: 'HỎA', damageClass: 'SP_ATK', category: 'ranged', power: 90, pp: 15, accuracy: 100, priority: 0, statusEffect: 'burn', statusChance: 0.25, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'fire/flamethrower', pvfxAnchor: 'mid', pvfxScale: 2.7, desc: 'Phóng tia lửa liên tục cực nóng.' },
  fire_wall_barrier: { id: 'fire_wall_barrier', name: 'Tường Lửa Địa Ngục', type: 'HỎA', damageClass: 'SP_ATK', category: 'summon', power: 75, pp: 15, accuracy: 95, priority: 0, statusEffect: 'burn', statusChance: 0.35, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'fire/fire-wall', pvfxAnchor: 'ground', pvfxScale: 2.6, desc: 'Dựng bức tường lửa đốt cháy đối thủ.' },
  fire_tornado_spin: { id: 'fire_tornado_spin', name: 'Lốc Xoáy Hỏa Diệm', type: 'HỎA', damageClass: 'SP_ATK', category: 'summon', power: 100, pp: 10, accuracy: 90, priority: 0, statusEffect: 'burn', statusChance: 0.3, bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'fire/fire-tornado', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Tạo cột lốc xoáy lửa cuồng bạo.' },
  ground_flames_burn: { id: 'ground_flames_burn', name: 'Địa Hỏa Thiêu Đốt', type: 'HỎA', damageClass: 'SP_ATK', category: 'summon', power: 65, pp: 20, accuracy: 100, priority: 0, statusEffect: 'burn', statusChance: 0.4, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'fire/ground-flames', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Đốt cháy mặt đất dưới chân kẻ địch.' },
  incinerate_ash: { id: 'incinerate_ash', name: 'Hỏa Thiêu Tro Tàn', type: 'HỎA', damageClass: 'SP_ATK', category: 'ranged', power: 70, pp: 20, accuracy: 100, priority: 0, statusEffect: 'burn', statusChance: 0.3, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'fire/incinerate', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Ngọn lửa dữ dội thiêu rụi vật cản.' },
  lava_eruption: { id: 'lava_eruption', name: 'Dung Nham Phun Trào', type: 'HỎA', damageClass: 'SP_ATK', category: 'summon', power: 110, pp: 10, accuracy: 90, priority: 0, statusEffect: 'burn', statusChance: 0.35, bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'fire/lava-burst', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Dung nham nóng chảy phun trào từ lòng đất.' },
  phoenix_rebirth: { id: 'phoenix_rebirth', name: 'Phượng Hoàng Niết Bàn', type: 'HỎA', damageClass: 'SP_ATK', category: 'summon', power: 135, pp: 5, accuracy: 90, priority: 0, statusEffect: 'burn', statusChance: 0.4, bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'fire/phoenix-burst', pvfxAnchor: 'ground', pvfxScale: 2.7, desc: 'Tuyệt kỹ Phượng Hoàng lửa bùng nổ cực đại!' },
  big_boom_blast: { id: 'big_boom_blast', name: 'Đại Pháo Hỏa Nổ', type: 'HỎA', damageClass: 'SP_ATK', category: 'summon', power: 120, pp: 5, accuracy: 85, priority: 0, statusEffect: 'burn', statusChance: 0.3, bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'explosions/big-explosion', pvfxAnchor: 'ground', pvfxScale: 2.6, desc: 'Vụ nổ chấn động toàn sân đấu.' },
  cluster_fire_bombs: { id: 'cluster_fire_bombs', name: 'Liên Hoàn Hỏa Đạn', type: 'HỎA', damageClass: 'SP_ATK', category: 'ranged', power: 95, pp: 10, accuracy: 90, priority: 0, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'explosions/cluster-bomb', pvfxAnchor: 'ground', pvfxScale: 2.4, desc: 'Mưa bom lửa nổ liên tiếp nhiều đợt.' },
  bubble_pop_shot: { id: 'bubble_pop_shot', name: 'Bong Bóng Nổ Tách', type: 'THỦY', damageClass: 'SP_ATK', category: 'ranged', power: 45, pp: 30, accuracy: 100, priority: 0, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'water/bubble-burst', pvfxAnchor: 'center', pvfxScale: 2.9, desc: 'Bắn bong bóng nước nổ nhẹ nhàng.' },
  bubble_shield_wall: { id: 'bubble_shield_wall', name: 'Bong Bóng Hộ Thân', type: 'THỦY', damageClass: 'STATUS', category: 'status', power: 0, pp: 15, accuracy: 100, priority: 1, selfHealPct: 0.35, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'water/bubble-shield', pvfxAnchor: 'caster', pvfxScale: 2.8, desc: 'Tạo màng bong bóng bảo vệ & hồi 35% HP.' },
  drip_splash_drop: { id: 'drip_splash_drop', name: 'Giọt Thủy Kích', type: 'THỦY', damageClass: 'SP_ATK', category: 'ranged', power: 55, pp: 25, accuracy: 100, priority: 0, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'water/drip-splash', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Giọt nước nén rơi vỡ tạo sóng xung kích.' },
  ripple_aqua_ring: { id: 'ripple_aqua_ring', name: 'Vòng Sóng Gợn Thủy', type: 'THỦY', damageClass: 'SP_ATK', category: 'ranged', power: 65, pp: 20, accuracy: 100, priority: 0, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'water/ripple', pvfxAnchor: 'ground', pvfxScale: 2.7, desc: 'Lan tỏa vòng sóng nước đẩy lùi mục tiêu.' },
  water_cast_aura: { id: 'water_cast_aura', name: 'Thủy Linh Tụ Khí', type: 'THỦY', damageClass: 'STATUS', category: 'status', power: 0, pp: 20, accuracy: 100, priority: 0, selfHealPct: 0.3, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'water/water-cast', pvfxAnchor: 'caster', pvfxScale: 2.9, desc: 'Tụ thủy linh khí hồi 30% HP.' },
  water_whip_lash: { id: 'water_whip_lash', name: 'Thủy Tiên Quất Ngang', type: 'THỦY', damageClass: 'ATK', category: 'melee', power: 85, pp: 15, accuracy: 95, priority: 0, bodyAction: 'slash_attack', vfx: 'impact_ring', pvfx: 'water/water-whip', pvfxAnchor: 'mid', pvfxScale: 2.6, desc: 'Vung roi nước dài sắc bén quất vào địch.' },
  water_bolt_shot: { id: 'water_bolt_shot', name: 'Đạn Thủy Lực', type: 'THỦY', damageClass: 'SP_ATK', category: 'ranged', power: 70, pp: 20, accuracy: 100, priority: 0, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'projectiles/water-bolt-impact', pvfxAnchor: 'center', pvfxScale: 2.9, desc: 'Bắn viên đạn nước áp suất cao.' },
  steam_vent_scald: { id: 'steam_vent_scald', name: 'Hơi Nước Sôi Sục', type: 'THỦY', damageClass: 'SP_ATK', category: 'summon', power: 80, pp: 15, accuracy: 95, priority: 0, statusEffect: 'burn', statusChance: 0.3, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'smoke/steam-vent', pvfxAnchor: 'ground', pvfxScale: 2.8, desc: 'Phun cột hơi nước nóng bỏng (30% Bỏng).' },
  holy_aqua_heal: { id: 'holy_aqua_heal', name: 'Cam Lộ Hồi Sinh', type: 'THỦY', damageClass: 'STATUS', category: 'status', power: 0, pp: 10, accuracy: 100, priority: 0, selfHealPct: 0.6, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'holy/resurrect', pvfxAnchor: 'caster', pvfxScale: 2.9, desc: 'Hồi phục tới 60% HP bằng suối nguồn thánh.' },
  shield_bubble_aqua: { id: 'shield_bubble_aqua', name: 'Thủy Cầu Bất Bại', type: 'THỦY', damageClass: 'STATUS', category: 'status', power: 0, pp: 15, accuracy: 100, priority: 1, selfHealPct: 0.3, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'holy/shield-bubble', pvfxAnchor: 'caster', pvfxScale: 2.8, desc: 'Bọc cầu nước ánh sáng hồi 30% HP.' },
  updraft_gale: { id: 'updraft_gale', name: 'Luồng Gió Thăng Thiên', type: 'PHI HÀNH', damageClass: 'SP_ATK', category: 'summon', power: 70, pp: 20, accuracy: 100, priority: 0, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'wind/updraft', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Thổi cột gió mạnh hất tung đối thủ.' },
  vacuum_pull_wind: { id: 'vacuum_pull_wind', name: 'Chân Không Hút Xoáy', type: 'PHI HÀNH', damageClass: 'SP_ATK', category: 'summon', power: 85, pp: 15, accuracy: 95, priority: 0, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'wind/vacuum-pull', pvfxAnchor: 'center', pvfxScale: 2.7, desc: 'Tạo vùng chân không kéo nghiền mục tiêu.' },
  whirlwind_gust: { id: 'whirlwind_gust', name: 'Cơn Lốc Cuốn Bay', type: 'PHI HÀNH', damageClass: 'SP_ATK', category: 'summon', power: 75, pp: 20, accuracy: 95, priority: 0, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'wind/whirlwind', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Lốc xoáy nhỏ quấy rối đội hình địch.' },
  wind_gust_push: { id: 'wind_gust_push', name: 'Cuồng Phong Đẩy Lùi', type: 'PHI HÀNH', damageClass: 'SP_ATK', category: 'ranged', power: 60, pp: 25, accuracy: 100, priority: 1, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'wind/wind-gust', pvfxAnchor: 'mid', pvfxScale: 2.8, desc: 'Ưu tiên +1: Thổi luồng gió mạnh áp sát.' },
  angel_feather_dance: { id: 'angel_feather_dance', name: 'Vũ Điệu Lông Vũ', type: 'PHI HÀNH', damageClass: 'STATUS', category: 'status', power: 0, pp: 15, accuracy: 100, priority: 0, selfHealPct: 0.4, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'holy/angel-feathers', pvfxAnchor: 'caster', pvfxScale: 2.8, desc: 'Mưa lông vũ thiên thần hồi 40% HP.' },
  arrow_gale_shot: { id: 'arrow_gale_shot', name: 'Tiễn Phong Xuyên Tâm', type: 'PHI HÀNH', damageClass: 'ATK', category: 'ranged', power: 75, pp: 20, accuracy: 100, priority: 0, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'projectiles/arrow-impact', pvfxAnchor: 'center', pvfxScale: 2.9, desc: 'Bắn mũi tên gió chuẩn xác tuyệt đối.' },
  shuriken_wind_toss: { id: 'shuriken_wind_toss', name: 'Phi Tiêu Gió Xoáy', type: 'PHI HÀNH', damageClass: 'ATK', category: 'ranged', power: 65, pp: 25, accuracy: 100, priority: 1, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'projectiles/shuriken-impact', pvfxAnchor: 'center', pvfxScale: 2.9, desc: 'Ưu tiên +1: Ném phi tiêu gió sắc lẹm.' },
  dash_dust_blitz: { id: 'dash_dust_blitz', name: 'Tàn Ảnh Tốc Biến', type: 'PHI HÀNH', damageClass: 'ATK', category: 'melee', power: 80, pp: 15, accuracy: 100, priority: 1, bodyAction: 'dash_attack', vfx: 'impact_ring', pvfx: 'smoke/dash-dust', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Ưu tiên +1: Lướt siêu tốc để lại bụi mù.' },
  blink_sky_strike: { id: 'blink_sky_strike', name: 'Không Gian Tức Thời', type: 'PHI HÀNH', damageClass: 'ATK', category: 'melee', power: 95, pp: 10, accuracy: 100, priority: 1, bodyAction: 'dash_attack', vfx: 'impact_ring', pvfx: 'arcane/blink-dash', pvfxAnchor: 'mid', pvfxScale: 2.7, desc: 'Ưu tiên +1: Dịch chuyển tức thời chém bất ngờ.' },
  halo_sky_bless: { id: 'halo_sky_bless', name: 'Vầng Hào Quang Bầu Trời', type: 'PHI HÀNH', damageClass: 'STATUS', category: 'status', power: 0, pp: 15, accuracy: 100, priority: 0, selfHealPct: 0.45, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'holy/halo-crown', pvfxAnchor: 'caster', pvfxScale: 2.9, desc: 'Triệu hồi vòng hào quang hồi 45% HP.' },
  fissure_split: { id: 'fissure_split', name: 'Địa Chấn Nứt Đất', type: 'THỔ', damageClass: 'ATK', category: 'summon', power: 120, pp: 5, accuracy: 85, priority: 0, bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'nature/fissure', pvfxAnchor: 'ground', pvfxScale: 2.6, desc: 'Xé toạc mặt đất gây sát thương khổng lồ.' },
  mud_splash_bomb: { id: 'mud_splash_bomb', name: 'Bùn Lầy Bắn Tung', type: 'THỔ', damageClass: 'SP_ATK', category: 'ranged', power: 65, pp: 20, accuracy: 95, priority: 0, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'nature/mud-splash', pvfxAnchor: 'ground', pvfxScale: 2.8, desc: 'Ném khối bùn nặng làm giảm tầm nhìn.' },
  quicksand_pit: { id: 'quicksand_pit', name: 'Hố Cát Lún Tử Thần', type: 'THỔ', damageClass: 'SP_ATK', category: 'summon', power: 85, pp: 15, accuracy: 90, priority: 0, statusEffect: 'paralyze', statusChance: 0.3, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'nature/quicksand', pvfxAnchor: 'ground', pvfxScale: 2.7, desc: 'Tạo hố cát lún giữ chân (30% Tê liệt).' },
  ground_slam_quake: { id: 'ground_slam_quake', name: 'Động Đất Cấp Độ Cao', type: 'THỔ', damageClass: 'ATK', category: 'summon', power: 100, pp: 10, accuracy: 95, priority: 0, bodyAction: 'dash_attack', vfx: 'impact_ring', pvfx: 'impacts/ground-slam', pvfxAnchor: 'ground', pvfxScale: 2.7, desc: 'Đập mạnh xuống sàn tạo địa chấn.' },
  crater_smash_earth: { id: 'crater_smash_earth', name: 'Thiên Thạch Hố Sâu', type: 'THỔ', damageClass: 'ATK', category: 'summon', power: 110, pp: 10, accuracy: 90, priority: 0, bodyAction: 'dash_attack', vfx: 'impact_ring', pvfx: 'impacts/crater-impact', pvfxAnchor: 'ground', pvfxScale: 2.8, desc: 'Va chạm tạo hố sâu rung chuyển.' },
  shockwave_quake: { id: 'shockwave_quake', name: 'Sóng Xung Kích Địa Tầng', type: 'THỔ', damageClass: 'ATK', category: 'summon', power: 80, pp: 15, accuracy: 95, priority: 0, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'impacts/shockwave-ring', pvfxAnchor: 'ground', pvfxScale: 2.7, desc: 'Phát sóng xung kích lan khắp mặt đất.' },
  dust_puff_evade: { id: 'dust_puff_evade', name: 'Màn Bụi Che Mắt', type: 'THỔ', damageClass: 'STATUS', category: 'status', power: 0, pp: 20, accuracy: 100, priority: 0, selfHealPct: 0.25, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'smoke/dust-puff', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Tung bụi mù phòng thủ & hồi 25% HP.' },
  landing_dust_stomp: { id: 'landing_dust_stomp', name: 'Trọng Lực Giậm Sàn', type: 'THỔ', damageClass: 'ATK', category: 'melee', power: 70, pp: 20, accuracy: 100, priority: 0, bodyAction: 'dash_attack', vfx: 'none', pvfx: 'custom/stomp_ground', pvfxAnchor: 'center', pvfxScale: 2.2, pvfxStart: 0.12, pvfxEnd: 0.90, pvfxImpactT: 0.56, desc: 'Nhảy lên cao rồi giậm mạnh xuống đất.' },
  spear_earth_pierce: { id: 'spear_earth_pierce', name: 'Địa Thương Đâm Thẳng', type: 'THỔ', damageClass: 'ATK', category: 'melee', power: 85, pp: 15, accuracy: 95, priority: 0, bodyAction: 'dash_attack', vfx: 'impact_ring', pvfx: 'melee/spear-thrust', pvfxAnchor: 'mid', pvfxScale: 2.9, desc: 'Mũi thương đất đá đâm xuyên phòng tuyến.' },
  gravity_well_earth: { id: 'gravity_well_earth', name: 'Hố Trọng Lực Nặng', type: 'THỔ', damageClass: 'SP_ATK', category: 'summon', power: 95, pp: 10, accuracy: 90, priority: 0, statusEffect: 'paralyze', statusChance: 0.25, bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'arcane/gravity-well', pvfxAnchor: 'center', pvfxScale: 2.7, desc: 'Tăng trọng lực ép nát đối thủ xuống đất.' },
  acid_spit_jet: { id: 'acid_spit_jet', name: 'Tia Axit Đậm Đặc', type: 'ĐỘC', damageClass: 'SP_ATK', category: 'ranged', power: 60, pp: 25, accuracy: 100, priority: 0, statusEffect: 'poison', statusChance: 0.3, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'nature/acid-spit', pvfxAnchor: 'mid', pvfxScale: 2.8, desc: 'Phun tia axit ăn mòn (30% Trúng độc).' },
  spore_burst_toxic: { id: 'spore_burst_toxic', name: 'Bào Tử Nổ Độc', type: 'ĐỘC', damageClass: 'SP_ATK', category: 'summon', power: 75, pp: 15, accuracy: 95, priority: 0, statusEffect: 'poison', statusChance: 0.45, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'nature/spore-burst', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Nổ tung bào tử độc (45% Trúng độc).' },
  toxic_explosion_bomb: { id: 'toxic_explosion_bomb', name: 'Bom Độc Tố Hủy Diệt', type: 'ĐỘC', damageClass: 'SP_ATK', category: 'summon', power: 115, pp: 5, accuracy: 90, priority: 0, statusEffect: 'poison', statusChance: 0.5, bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'explosions/toxic-explosion', pvfxAnchor: 'ground', pvfxScale: 2.6, desc: 'Vụ nổ khí độc khổng lồ (50% Trúng độc).' },
  acid_glob_hit: { id: 'acid_glob_hit', name: 'Cầu Axit Nhầy', type: 'ĐỘC', damageClass: 'SP_ATK', category: 'ranged', power: 70, pp: 20, accuracy: 95, priority: 0, statusEffect: 'poison', statusChance: 0.35, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'projectiles/acid-glob-impact', pvfxAnchor: 'ground', pvfxScale: 2.8, desc: 'Ném cầu axit nổ tung trên người địch.' },
  poison_dart_shot: { id: 'poison_dart_shot', name: 'Ám Tiêu Tẩm Độc', type: 'ĐỘC', damageClass: 'ATK', category: 'ranged', power: 55, pp: 25, accuracy: 100, priority: 1, statusEffect: 'poison', statusChance: 0.4, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'projectiles/poison-dart', pvfxAnchor: 'mid', pvfxScale: 2.7, desc: 'Ưu tiên +1: Bắn phi tiêu độc cực nhanh.' },
  slime_splat_toxic: { id: 'slime_splat_toxic', name: 'Nhầy Độc Bám Dính', type: 'ĐỘC', damageClass: 'SP_ATK', category: 'ranged', power: 65, pp: 20, accuracy: 100, priority: 0, statusEffect: 'poison', statusChance: 0.35, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'impacts/slime-splat', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Bắn chất nhầy độc gây Trúng độc.' },
  curse_hex_poison: { id: 'curse_hex_poison', name: 'Ám Chú Tà Độc', type: 'ĐỘC', damageClass: 'STATUS', category: 'status', power: 0, pp: 15, accuracy: 90, priority: 0, statusEffect: 'poison', statusChance: 0.9, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'shadow/curse', pvfxAnchor: 'center', pvfxScale: 2.6, desc: 'Yểm bùa nguyền rủa gây Trúng độc 90%.' },
  shadow_tendril_venom: { id: 'shadow_tendril_venom', name: 'Xúc Tu Độc Hắc Ám', type: 'ĐỘC', damageClass: 'SP_ATK', category: 'summon', power: 90, pp: 10, accuracy: 95, priority: 0, statusEffect: 'poison', statusChance: 0.4, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'shadow/shadow-tendrils', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Xúc tu bóng tối tẩm độc trói siết địch.' },
  scythe_venom_reap: { id: 'scythe_venom_reap', name: 'Lưỡi Hái Tử Thần Độc', type: 'ĐỘC', damageClass: 'ATK', category: 'melee', power: 100, pp: 10, accuracy: 95, priority: 0, statusEffect: 'poison', statusChance: 0.3, bodyAction: 'slash_attack', vfx: 'impact_ring', pvfx: 'melee/scythe-reap', pvfxAnchor: 'center', pvfxScale: 2.7, desc: 'Chém lưỡi hái tẩm độc chí tử.' },
  smoke_bomb_venom: { id: 'smoke_bomb_venom', name: 'Bom Khói Mù Độc', type: 'ĐỘC', damageClass: 'SP_ATK', category: 'summon', power: 70, pp: 15, accuracy: 95, priority: 0, statusEffect: 'poison', statusChance: 0.4, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'smoke/smoke-bomb', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Ném bom khói độc làm ngạt đối thủ.' },
  ball_lightning_orb: { id: 'ball_lightning_orb', name: 'Cầu Sét Lăn Tròn', type: 'LÔI', damageClass: 'SP_ATK', category: 'ranged', power: 75, pp: 15, accuracy: 95, priority: 0, statusEffect: 'paralyze', statusChance: 0.25, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'lightning/ball-lightning', pvfxAnchor: 'mid', pvfxScale: 2.8, desc: 'Phóng quả cầu sét điện cao thế.' },
  chain_lightning_arc: { id: 'chain_lightning_arc', name: 'Chuỗi Sét Liên Hoàn', type: 'LÔI', damageClass: 'SP_ATK', category: 'ranged', power: 95, pp: 10, accuracy: 95, priority: 0, statusEffect: 'paralyze', statusChance: 0.3, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'lightning/chain-lightning', pvfxAnchor: 'mid', pvfxScale: 2.4, desc: 'Tia sét chuyền dòng điện cực mạnh.' },
  lightning_cast_charge: { id: 'lightning_cast_charge', name: 'Tụ Điện Lôi Thần', type: 'LÔI', damageClass: 'STATUS', category: 'status', power: 0, pp: 15, accuracy: 100, priority: 0, selfHealPct: 0.35, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'lightning/lightning-cast', pvfxAnchor: 'caster', pvfxScale: 2.9, desc: 'Nạp năng lượng lôi điện hồi 35% HP.' },
  lightning_dash_flash: { id: 'lightning_dash_flash', name: 'Lôi Tốc Đột Kích', type: 'LÔI', damageClass: 'ATK', category: 'melee', power: 80, pp: 15, accuracy: 100, priority: 1, statusEffect: 'paralyze', statusChance: 0.2, bodyAction: 'dash_attack', vfx: 'impact_ring', pvfx: 'lightning/lightning-dash', pvfxAnchor: 'mid', pvfxScale: 2.7, desc: 'Ưu tiên +1: Lao đi với tốc độ tia chớp.' },
  lightning_whip_snap: { id: 'lightning_whip_snap', name: 'Roi Sét Cuồng Nộ', type: 'LÔI', damageClass: 'ATK', category: 'melee', power: 85, pp: 15, accuracy: 95, priority: 0, statusEffect: 'paralyze', statusChance: 0.25, bodyAction: 'slash_attack', vfx: 'impact_ring', pvfx: 'lightning/lightning-whip', pvfxAnchor: 'mid', pvfxScale: 2.6, desc: 'Quất roi điện xé toạc không khí.' },
  static_burst_shock: { id: 'static_burst_shock', name: 'Tĩnh Điện Bùng Nổ', type: 'LÔI', damageClass: 'SP_ATK', category: 'summon', power: 70, pp: 20, accuracy: 100, priority: 0, statusEffect: 'paralyze', statusChance: 0.4, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'lightning/static-burst', pvfxAnchor: 'center', pvfxScale: 2.6, desc: 'Phóng tĩnh điện xung quanh (40% Tê liệt).' },
  storm_field_zone: { id: 'storm_field_zone', name: 'Lôi Vực Bão Tố', type: 'LÔI', damageClass: 'SP_ATK', category: 'summon', power: 110, pp: 10, accuracy: 90, priority: 0, statusEffect: 'paralyze', statusChance: 0.35, bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'lightning/storm-field', pvfxAnchor: 'ground', pvfxScale: 2.6, desc: 'Tạo vùng bão sét giật liên hồi.' },
  thunder_cloud_drop: { id: 'thunder_cloud_drop', name: 'Mây Sấm Giáng Sét', type: 'LÔI', damageClass: 'SP_ATK', category: 'summon', power: 90, pp: 15, accuracy: 95, priority: 0, statusEffect: 'paralyze', statusChance: 0.3, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'lightning/thunder-cloud', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Gọi mây đen sấm sét đánh thẳng xuống.' },
  thunderclap_boom: { id: 'thunderclap_boom', name: 'Lôi Minh Chấn Động', type: 'LÔI', damageClass: 'SP_ATK', category: 'summon', power: 125, pp: 5, accuracy: 90, priority: 0, statusEffect: 'paralyze', statusChance: 0.4, bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'lightning/thunderclap', pvfxAnchor: 'center', pvfxScale: 2.6, desc: 'Tiếng sấm nổ kinh thiên động địa!' },
  lightning_bolt_hit: { id: 'lightning_bolt_hit', name: 'Lôi Tiễn Xuyên Phá', type: 'LÔI', damageClass: 'SP_ATK', category: 'ranged', power: 65, pp: 20, accuracy: 100, priority: 0, statusEffect: 'paralyze', statusChance: 0.2, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'projectiles/lightning-bolt-impact', pvfxAnchor: 'center', pvfxScale: 2.9, desc: 'Bắn mũi tên sét nổ vang trên mục tiêu.' },
  rockfall_avalanche: { id: 'rockfall_avalanche', name: 'Đá Lở Núi Đổ', type: 'ĐÁ', damageClass: 'ATK', category: 'summon', power: 105, pp: 10, accuracy: 90, priority: 0, bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'nature/rockfall', pvfxAnchor: 'ground', pvfxScale: 2.6, desc: 'Triệu hồi trận mưa đá tảng từ đỉnh núi.' },
  metal_clang_guard: { id: 'metal_clang_guard', name: 'Thép Đá Va Chạm', type: 'ĐÁ', damageClass: 'ATK', category: 'melee', power: 65, pp: 25, accuracy: 100, priority: 0, bodyAction: 'dash_attack', vfx: 'impact_ring', pvfx: 'impacts/metal-clang', pvfxAnchor: 'center', pvfxScale: 2.9, desc: 'Va chạm thân đá cứng như thép.' },
  parry_stone_counter: { id: 'parry_stone_counter', name: 'Phản Đòn Bàn Thạch', type: 'ĐÁ', damageClass: 'ATK', category: 'melee', power: 75, pp: 15, accuracy: 100, priority: 1, bodyAction: 'slash_attack', vfx: 'impact_ring', pvfx: 'impacts/parry', pvfxAnchor: 'center', pvfxScale: 2.7, desc: 'Ưu tiên +1: Gạt đòn và phản công chớp nhoáng.' },
  rune_trap_stone: { id: 'rune_trap_stone', name: 'Cổ Ấn Thạch Trận', type: 'ĐÁ', damageClass: 'SP_ATK', category: 'summon', power: 80, pp: 15, accuracy: 95, priority: 0, statusEffect: 'paralyze', statusChance: 0.25, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'arcane/rune-trap', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Kích hoạt cổ ấn đá dưới chân đối thủ.' },
  shield_shatter_break: { id: 'shield_shatter_break', name: 'Phá Giáp Thạch Kích', type: 'ĐÁ', damageClass: 'ATK', category: 'melee', power: 90, pp: 15, accuracy: 95, priority: 0, bodyAction: 'dash_attack', vfx: 'impact_ring', pvfx: 'arcane/shield-shatter', pvfxAnchor: 'center', pvfxScale: 2.8, desc: 'Đòn đánh xuyên thủng mọi khiên giáp.' },
  magic_hit_crystal: { id: 'magic_hit_crystal', name: 'Tinh Thể Khoáng Thạch', type: 'ĐÁ', damageClass: 'SP_ATK', category: 'ranged', power: 60, pp: 25, accuracy: 100, priority: 0, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'impacts/magic-hit', pvfxAnchor: 'center', pvfxScale: 2.9, desc: 'Bắn mảnh tinh thể đá lấp lánh.' },
  shadow_spikes_obsidian: { id: 'shadow_spikes_obsidian', name: 'Gai Hắc Diện Thạch', type: 'ĐÁ', damageClass: 'ATK', category: 'summon', power: 95, pp: 10, accuracy: 95, priority: 0, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'shadow/shadow-spikes', pvfxAnchor: 'ground', pvfxScale: 2.7, desc: 'Gai đá hắc diện trồi lên đâm xuyên.' },
  barrel_blast_quarry: { id: 'barrel_blast_quarry', name: 'Mìn Phá Đá Nổ Lớn', type: 'ĐÁ', damageClass: 'ATK', category: 'summon', power: 115, pp: 5, accuracy: 85, priority: 0, bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'explosions/barrel-explosion', pvfxAnchor: 'ground', pvfxScale: 2.6, desc: 'Vụ nổ mỏ đá bắn tung đất đá.' },
  soot_burst_ash: { id: 'soot_burst_ash', name: 'Tro Bụi Núi Lửa', type: 'ĐÁ', damageClass: 'SP_ATK', category: 'ranged', power: 70, pp: 20, accuracy: 95, priority: 0, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'smoke/soot-burst', pvfxAnchor: 'mid', pvfxScale: 2.8, desc: 'Bắn tro bụi núi lửa mù mịt.' },
  arcane_orb_geode: { id: 'arcane_orb_geode', name: 'Ngọc Thạch Cổ Đại', type: 'ĐÁ', damageClass: 'SP_ATK', category: 'ranged', power: 85, pp: 15, accuracy: 95, priority: 0, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'arcane/arcane-orb-projectile', pvfxAnchor: 'mid', pvfxScale: 2.7, desc: 'Phóng viên ngọc thạch năng lượng cổ.' },
  freeze_encase_lock: { id: 'freeze_encase_lock', name: 'Băng Phong Vĩnh Viễn', type: 'BĂNG', damageClass: 'STATUS', category: 'status', power: 0, pp: 10, accuracy: 85, priority: 0, statusEffect: 'sleep', statusChance: 0.85, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'ice/freeze-encase', pvfxAnchor: 'ground', pvfxScale: 2.9, desc: 'Đóng băng cứng mục tiêu (85% bất động).' },
  frost_armor_shield: { id: 'frost_armor_shield', name: 'Băng Giáp Hộ Thể', type: 'BĂNG', damageClass: 'STATUS', category: 'status', power: 0, pp: 15, accuracy: 100, priority: 1, selfHealPct: 0.35, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'ice/frost-armor', pvfxAnchor: 'caster', pvfxScale: 2.9, desc: 'Khoác giáp băng & hồi 35% HP.' },
  frost_nova_burst: { id: 'frost_nova_burst', name: 'Băng Tinh Bùng Nổ', type: 'BĂNG', damageClass: 'SP_ATK', category: 'summon', power: 85, pp: 15, accuracy: 95, priority: 0, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'ice/frost-nova', pvfxAnchor: 'ground', pvfxScale: 2.7, desc: 'Tỏa vòng nổ băng giá quanh mục tiêu.' },
  frozen_ground_field: { id: 'frozen_ground_field', name: 'Sân Băng Giá Lạnh', type: 'BĂNG', damageClass: 'SP_ATK', category: 'summon', power: 70, pp: 20, accuracy: 100, priority: 0, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'ice/frozen-ground', pvfxAnchor: 'ground', pvfxScale: 2.7, desc: 'Đóng băng toàn bộ mặt đất sàn đấu.' },
  ice_cast_aura: { id: 'ice_cast_aura', name: 'Hàn Khí Ngưng Tụ', type: 'BĂNG', damageClass: 'STATUS', category: 'status', power: 0, pp: 20, accuracy: 100, priority: 0, selfHealPct: 0.3, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'ice/ice-cast', pvfxAnchor: 'caster', pvfxScale: 2.9, desc: 'Ngưng tụ hàn khí hồi 30% HP.' },
  ice_shatter_break: { id: 'ice_shatter_break', name: 'Băng Toái Xé Nát', type: 'BĂNG', damageClass: 'ATK', category: 'melee', power: 90, pp: 15, accuracy: 95, priority: 0, bodyAction: 'slash_attack', vfx: 'impact_ring', pvfx: 'ice/ice-shatter', pvfxAnchor: 'ground', pvfxScale: 2.8, desc: 'Đập vỡ khối băng gây sát thương cắt.' },
  ice_wall_guard: { id: 'ice_wall_guard', name: 'Băng Tường Phòng Tuyến', type: 'BĂNG', damageClass: 'SP_ATK', category: 'summon', power: 65, pp: 20, accuracy: 100, priority: 0, bodyAction: 'cast_roar', vfx: 'impact_ring', pvfx: 'ice/ice-wall', pvfxAnchor: 'ground', pvfxScale: 2.8, desc: 'Dựng tường băng chắn đòn & phản kích.' },
  icicle_rain_storm: { id: 'icicle_rain_storm', name: 'Mưa Băng Tiễn Rơi', type: 'BĂNG', damageClass: 'SP_ATK', category: 'summon', power: 110, pp: 10, accuracy: 90, priority: 0, bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'ice/icicle-rain', pvfxAnchor: 'ground', pvfxScale: 2.6, desc: 'Hàng chục mũi băng lao từ trời xuống.' },
  snowball_throw: { id: 'snowball_throw', name: 'Cầu Tuyết Nén Lạnh', type: 'BĂNG', damageClass: 'ATK', category: 'ranged', power: 50, pp: 30, accuracy: 100, priority: 0, bodyAction: 'projectile_shoot', vfx: 'impact_ring', pvfx: 'ice/snowball-impact', pvfxAnchor: 'center', pvfxScale: 2.9, desc: 'Ném cầu tuyết nén cứng vào mặt địch.' },
  frost_explosion_ult: { id: 'frost_explosion_ult', name: 'Hàn Băng Đại Nổ', type: 'BĂNG', damageClass: 'SP_ATK', category: 'summon', power: 130, pp: 5, accuracy: 90, priority: 0, bodyAction: 'ultimate_burst', vfx: 'impact_ring', pvfx: 'explosions/frost-explosion', pvfxAnchor: 'ground', pvfxScale: 2.6, desc: 'Tuyệt kỹ vụ nổ băng tinh cực hàn!' }
};
