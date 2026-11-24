// ===== 無冠のからあげ（仮） データ定義 =====
// 部門・素材・工程の選択肢はここだけで管理する（データ駆動）。
var KG = (typeof KG !== 'undefined') ? KG : {};

KG.DATA = {
  meats: {
    thigh:   { name: '鶏もも肉', juicy: 74, tender: 66, flavor: 62, pen: 1.0, cook: 1.0, dryK: 55, fat: 70, form: 'free', skin: true },
    breast:  { name: '鶏むね肉', juicy: 52, tender: 50, flavor: 44, pen: 1.1, cook: 1.0, dryK: 95, fat: 20, form: 'free', skin: true, lean: true },
    sasami:  { name: 'ささみ', juicy: 46, tender: 60, flavor: 40, pen: 1.2, cook: 0.8, dryK: 115, fat: 5, form: 'free', skin: false, lean: true },
    wing:    { name: '手羽先', juicy: 62, tender: 60, flavor: 66, pen: 0.8, cook: 0.95, dryK: 40, fat: 60, form: 'wing', skin: true, bone: true },
    drum:    { name: '手羽元', juicy: 66, tender: 58, flavor: 62, pen: 0.75, cook: 1.15, dryK: 45, fat: 50, form: 'drum', skin: true, bone: true },
    cart:    { name: 'やげん軟骨', juicy: 34, tender: 30, flavor: 40, pen: 1.3, cook: 0.55, dryK: 20, fat: 10, form: 'cart', skin: false }
  },
  sizes: [
    { id: 's', name: '一口', f: 0.76, juicy: -5, pen: 1.12 },
    { id: 'm', name: '普通', f: 1.0, juicy: 0, pen: 1.0 },
    { id: 'l', name: '大ぶり', f: 1.28, juicy: 4, pen: 0.88 }
  ],
  preps: [
    { id: 'pat',    name: '水気を拭く' },
    { id: 'sinew',  name: '筋・余分な脂を取る' },
    { id: 'skin',   name: '皮を取る' },
    { id: 'pierce', name: 'フォークで穴をあける' },
    { id: 'pound',  name: 'たたく' }
  ],
  // 1段階あたりの寄与（seasonStep 倍して使う）。0〜seasonMax 段階。
  seasonMax: 5, seasonStep: 0.6,
  seasonings: {
    soy:    { name: '濃口しょうゆ', salt: 19, soy: 24, umami: 6, aroma: 4, brown: 6 },
    salt:   { name: '塩', salt: 20 },
    garlic: { name: 'にんにく', garlic: 28, aroma: 8 },
    ginger: { name: 'しょうが', ginger: 28, aroma: 6, tender: 1.5 },
    sake:   { name: '酒', umami: 3, aroma: 2, tender: 2, juicy: 2 },
    sugar:  { name: '砂糖', sweet: 16, brown: 8, juicy: 2 },
    mirin:  { name: 'みりん', sweet: 10, umami: 2, aroma: 2, brown: 6 },
    sesame: { name: 'ごま油', aroma: 18, oily: 3 },
    pepper: { name: 'こしょう', spice: 14, spicy: 6, aroma: 4 },
    curry:  { name: 'カレー粉', spice: 30, aroma: 12, brown: 4, spicy: 4 },
    citrus: { name: 'ゆず果汁', sour: 16, citrus: 25, aroma: 8, tender: 2 },
    miso:   { name: '味噌', salt: 9, miso: 30, umami: 12, sweet: 4, aroma: 4, brown: 10 },
    chili:  { name: '唐辛子', spicy: 28, spice: 4, aroma: 2 }
  },
  massages: ['なし', '軽く', 'しっかり'],
  marinates: [
    { name: 'なし', f: 0.22 }, { name: '10分', f: 0.36 }, { name: '20分', f: 0.47 }, { name: '30分', f: 0.55 },
    { name: '45分', f: 0.62 }, { name: '1時間', f: 0.68 }, { name: '2時間', f: 0.76 }, { name: '一晩', f: 0.86 }
  ],
  powders: {
    katakuri:  { name: '片栗粉', crisp: 72, crunch: 58, adh: 50, absorb: 40, color: 0.85, powder: 62, moist: 0 },
    komugi:    { name: '小麦粉', crisp: 46, crunch: 34, adh: 76, absorb: 55, color: 1.15, powder: 6, moist: 12 },
    kome:      { name: '米粉', crisp: 80, crunch: 40, adh: 56, absorb: 26, color: 0.82, powder: 30, moist: 0 },
    mix:       { name: '片栗粉＋小麦粉', crisp: 66, crunch: 50, adh: 70, absorb: 45, color: 1.0, powder: 30, moist: 5 },
    karaageko: { name: 'からあげ粉', crisp: 62, crunch: 46, adh: 70, absorb: 48, color: 1.12, powder: 14, moist: 4, salt: 18, umami: 10, garlic: 10, spice: 8, aroma: 6 }
  },
  coatAmts: [{ name: '薄め', t: 22 }, { name: '普通', t: 45 }, { name: '厚め', t: 70 }],
  coatMethods: [
    { id: 'dust', name: 'まぶす' },
    { id: 'mix', name: '漬け汁ごと混ぜる' },
    { id: 'double', name: '二度づけ' }
  ],
  oils: {
    rapeseed: { name: '菜種油', aroma: 0, oily: 0, umami: 0, color: 0 },
    rice:     { name: '米油', aroma: 0, oily: -8, umami: 0, color: 0, crisp: 4 },
    lard:     { name: 'ラード混合', aroma: 8, oily: 8, umami: 5, color: 0.03, juicy: 2 },
    sesame:   { name: 'ごま油混合', aroma: 15, oily: 2, umami: 0, color: 0.06 }
  },
  temps: [160, 165, 170, 175, 180, 185, 190],
  counts: [{ name: '少なめ', f: 0.95, oily: 0 }, { name: '普通', f: 1.0, oily: 3 }, { name: '多め', f: 1.1, oily: 7 }],
  rests: [{ name: 'なし', carry: 0 }, { name: '2分', carry: 0.07 }, { name: '4分', carry: 0.12 }],
  drains: [{ name: 'さっと', oily: 10 }, { name: 'しっかり', oily: 0 }],
  finishes: {
    none:    { name: 'なし' },
    lemon:   { name: 'レモンを搾る', sour: 12, citrus: 18, aroma: 4, appearance: 4 },
    salt:    { name: '追い塩', salt: 10 },
    sauce:   { name: '甘辛だれを絡める', sweet: 26, soy: 16, salt: 7, umami: 4, sauce: 1 },
    spice:   { name: 'スパイスを振る', spice: 16, aroma: 8, spicy: 4 },
    negishio:{ name: 'ねぎ塩だれ', salt: 8, aroma: 12, umami: 3, negi: 1 }
  },
  garnishes: {
    none:    { name: 'なし' },
    cabbage: { name: 'せん切りキャベツ', appearance: 12, oilyFeel: -5 },
    mayo:    { name: 'マヨネーズ', umami: 4, oilyFeel: 6, appearance: 3 },
    tartar:  { name: 'タルタルソース', sour: 5, sweet: 4, umami: 5, oilyFeel: 4, appearance: 6 }
  }
};

// ===== 部門定義 =====
// classify: すべての req 条件を満たした部門の中で、適合度＋優先度が最も高い部門に所属する。
// award:    部門評価点＝各評価項目の達成度（0〜1）の重み付き平均。T 以上で金賞。
//           項目は lo→hi で0→1に連続変化（lo>hi なら低いほど良い）。band:[a,b,c,d] は台形（b〜cで満点）。
//           どの項目も連続的に効くので、一つの値をずらしても点は少しずつしか動かない。
//           全部門に「からあげとしての完成度」(quality) が自動で加わる。
// t: 図鑑に表示する判定基準の文（1項目＝1要素）
// group: taste / form / coat / idea（図鑑の並び替え用）
KG.QUALITY_ITEM = { f: 'quality', lo: 66, hi: 88, w: 0, t: 'からあげとしての総合的な完成度' };
KG.AWARD_T = 0.3;  // 各基準の達成度がこれ以上で「満たした」（部門ごとに AWARD_DT で補正）

KG.AWARDS = [
  // ---- 部位・形態系 ----
  { id: 'wing_shio', group: 'form', name: '手羽先 塩部門', priority: 30,
    classify: [{ f: 'form_wing', min: 50, req: true }, { f: 'ft_shio', min: 50, req: true }],
    award: { items: [
      { f: 'crisp', lo: 45, hi: 84, w: 1, t: '表面がパリッとしている' },
      { f: 'salt', band: [30, 40, 54, 66], w: 1, t: '手羽のうま味を引き立てる塩気' },
      { f: 'juicy', lo: 38, hi: 74, w: 1, t: '骨まわりに肉汁が残っている' }] } },
  { id: 'wing_tare', group: 'form', name: '手羽先 たれ部門', priority: 30,
    classify: [{ f: 'form_wing', min: 50, req: true }, { f: 'ft_tare', min: 50, req: true }],
    award: { items: [
      { f: 'color', band: [48, 60, 80, 92], w: 1, t: '濃く香ばしい焼き色' },
      { f: 'depth', lo: 28, hi: 66, w: 1, t: 'たれの味が中まで届いている' },
      { f: 'burnt', lo: 22, hi: 0, w: 1, t: 'たれを焦がしていない' }] } },
  { id: 'wing_spice', group: 'form', name: '手羽先 スパイス部門', priority: 30,
    classify: [{ f: 'form_wing', min: 50, req: true }, { f: 'ft_spice', min: 50, req: true }],
    award: { items: [
      { f: 'aroma', lo: 22, hi: 62, w: 1, t: 'スパイスの香りが立っている' },
      { f: 'crisp', lo: 45, hi: 82, w: 1, t: 'パリッとした表面' },
      { f: 'spicy', band: [5, 18, 50, 70], w: 1, t: '辛さがほどよい' }] } },
  { id: 'drum_tare', group: 'form', name: '手羽元 しょうゆ・たれ部門', priority: 30,
    classify: [{ f: 'form_drum', min: 50, req: true }, { f: 'ft_tare', min: 50, req: true }],
    award: { items: [
      { f: 'depth', lo: 28, hi: 68, w: 1, t: '骨の近くまで下味が届いている' },
      { f: 'juicy', lo: 40, hi: 76, w: 1, t: '肉汁がしっかり保たれている' },
      { f: 'color', band: [45, 58, 78, 90], w: 1, t: '香ばしい焼き色' }] } },
  { id: 'drum_shio', group: 'form', name: '手羽元 塩・スパイス部門', priority: 30,
    classify: [{ f: 'form_drum', min: 50, req: true }, { f: 'ft_tare', max: 50, req: true }],
    award: { items: [
      { f: 'even', lo: 40, hi: 90, w: 1, t: '骨のまわりまで均一に火が通っている' },
      { f: 'juicy', lo: 40, hi: 76, w: 1, t: '肉汁がしっかり保たれている' },
      { f: 'aroma', lo: 10, hi: 50, w: 1, t: '香りが立っている' }] } },
  { id: 'cart_teiban', group: 'form', name: '軟骨 塩・しょうゆ部門', priority: 30,
    classify: [{ f: 'form_cart', min: 50, req: true }, { f: 'ft_notspice', min: 50, req: true }],
    award: { items: [
      { f: 'crunch', lo: 45, hi: 85, w: 1, t: 'コリコリ・ザクザクした強い食感' },
      { f: 'salt', band: [26, 36, 58, 68], w: 1, t: 'つまみとして過不足のない塩気' },
      { f: 'oily', lo: 48, hi: 18, w: 1, t: '小さくても油っぽくない' }] } },
  { id: 'cart_spice', group: 'form', name: '軟骨 スパイス部門', priority: 30,
    classify: [{ f: 'form_cart', min: 50, req: true }, { f: 'ft_spice', min: 50, req: true }],
    award: { items: [
      { f: 'crunch', lo: 45, hi: 85, w: 1, t: 'コリコリした強い食感' },
      { f: 'aroma', lo: 22, hi: 62, w: 1, t: 'スパイスの香り' },
      { f: 'spicy', band: [10, 25, 60, 78], w: 1, t: '酒が進むほどよい辛さ' }] } },
  { id: 'lean', group: 'form', name: 'むね肉・ささみ部門', priority: 22,
    classify: [{ f: 'form_lean', min: 50, req: true }, { f: 'strongAxes', max: 1, req: true }, { f: 'salt', max: 52, req: true }],
    award: { items: [
      { f: 'juicy', lo: 16, hi: 54, w: 1, t: '淡白な肉なのにしっとりしている' },
      { f: 'tender', lo: 26, hi: 62, w: 1, t: '肉が柔らかい' },
      { f: 'salt', band: [24, 32, 48, 58], w: 1, t: '控えめで上品な塩気' }] } },

  // ---- 味付け系 ----
  { id: 'soy', group: 'taste', name: 'しょうゆダレ部門', priority: 12,
    classify: [{ f: 'soy', min: 34, req: true, key: true }, { f: 'garlic', max: 48 }, { f: 'ginger', max: 48 }, { f: 'sweet', max: 38 }, { f: 'miso', max: 15 }],
    award: { items: [
      { f: 'soy', lo: 19, hi: 59, w: 1, t: 'しょうゆの風味がはっきりしている' },
      { f: 'depth', lo: 28, hi: 72, w: 1, t: '下味が中まで染みている' },
      { f: 'color', band: [40, 56, 76, 90], w: 1, t: 'しょうゆらしい香ばしい焼き色' }] } },
  { id: 'shio', group: 'taste', name: '塩ダレ部門', priority: 12,
    classify: [{ f: 'soy', max: 10, req: true }, { f: 'miso', max: 10, req: true }, { f: 'salt', min: 34, max: 61, req: true, key: true }],
    award: { items: [
      { f: 'salt', band: [30, 40, 56, 68], w: 1, t: '塩気がちょうどよい' },
      { f: 'aroma', lo: 5, hi: 42, w: 1, t: '香味が立っている' },
      { f: 'color', band: [28, 40, 64, 80], w: 1, t: '明るく軽やかな揚げ色' }] } },
  { id: 'amakara', group: 'taste', name: '甘辛ダレ部門', priority: 13,
    classify: [{ f: 'sweet', min: 32, req: true, key: true }, { f: 'soy', min: 28, req: true }],
    award: { items: [
      { f: 'gloss', lo: 15, hi: 65, w: 1, t: 'たれの照りがある' },
      { f: 'burnt', lo: 25, hi: 0, w: 1, t: '甘いたれを焦がしていない' },
      { f: 'sweet', band: [28, 40, 60, 74], w: 1, t: '甘みが強すぎない' }] } },
  { id: 'garlic', group: 'taste', name: 'にんにく部門', priority: 12,
    classify: [{ f: 'garlic', min: 44, req: true, key: true }],
    award: { items: [
      { f: 'garlic', lo: 29, hi: 69, w: 1, t: 'パンチのあるにんにくの量' },
      { f: 'aroma', lo: 18, hi: 58, w: 1, t: '香りが立っている' },
      { f: 'juicy', lo: 35, hi: 72, w: 1, t: 'にんにくに負けない肉汁' }] } },
  { id: 'ginger', group: 'taste', name: 'しょうが部門', priority: 12,
    classify: [{ f: 'ginger', min: 44, req: true, key: true }],
    award: { items: [
      { f: 'ginger', lo: 29, hi: 69, w: 1, t: 'しょうががしっかり効いている' },
      { f: 'tender', lo: 45, hi: 78, w: 1, t: 'しょうがの働きで肉が柔らかい' },
      { f: 'oily', lo: 50, hi: 18, w: 1, t: '後味がすっきりしている' }] } },
  { id: 'spice', group: 'taste', name: 'スパイス部門', priority: 12,
    classify: [{ f: 'spice', min: 38, req: true, key: true }],
    award: { items: [
      { f: 'aroma', lo: 25, hi: 66, w: 1, t: 'スパイスの香りが豊か' },
      { f: 'spicy', lo: 62, hi: 25, w: 1, t: '辛さが香りを邪魔していない' },
      { f: 'crisp', lo: 40, hi: 78, w: 1, t: '香りを引き立てる軽い衣' }] } },
  { id: 'citrus', group: 'taste', name: '柑橘部門', priority: 12,
    classify: [{ f: 'citrus', min: 34, req: true, key: true }],
    award: { items: [
      { f: 'sour', band: [4, 12, 40, 56], w: 1, t: '酸味がほどよい' },
      { f: 'crisp', lo: 40, hi: 80, w: 1, t: 'さわやかさを支える軽い衣' },
      { f: 'oily', lo: 60, hi: 25, w: 1, t: '油っぽさがない' }] } },
  { id: 'miso', group: 'taste', name: '味噌部門', priority: 13,
    classify: [{ f: 'miso', min: 34, req: true, key: true }],
    award: { items: [
      { f: 'umami', lo: 25, hi: 62, w: 1, t: 'うま味に厚みがある' },
      { f: 'burnt', lo: 22, hi: 0, w: 1, t: '焦げやすい味噌を焦がしていない' },
      { f: 'depth', lo: 25, hi: 68, w: 1, t: '味噌が中まで染みている' }] } },
  { id: 'spicy', group: 'taste', name: '旨辛部門', priority: 12,
    classify: [{ f: 'spicy', min: 38, req: true, key: true }],
    award: { items: [
      { f: 'umami', lo: 16, hi: 44, w: 1, t: 'うま味が辛さを支えている' },
      { f: 'spicy', band: [30, 42, 68, 86], w: 1, t: '辛さが行き過ぎていない' },
      { f: 'juicy', lo: 35, hi: 72, w: 1, t: '辛さを和らげる肉汁' }] } },

  // ---- 衣・食感系 ----
  { id: 'zaku', group: 'coat', name: 'ザクザク衣部門', priority: 9,
    classify: [{ f: 'thick', min: 58, req: true }, { f: 'crunch', min: 55, req: true, key: true }],
    award: { items: [
      { f: 'crunch', lo: 55, hi: 90, w: 1, t: '強いザクザク感' },
      { f: 'adhesion', lo: 42, hi: 80, w: 1, t: '厚い衣がはがれない' },
      { f: 'burnt', lo: 25, hi: 0, w: 1, t: '衣の凹凸が焦げていない' }] } },
  { id: 'saku', group: 'coat', name: '薄衣サクサク部門', priority: 9,
    classify: [{ f: 'thick', max: 36, req: true }, { f: 'crisp', min: 60, req: true, key: true }],
    award: { items: [
      { f: 'crisp', lo: 45, hi: 85, w: 1, t: '軽いサクサク感' },
      { f: 'oily', lo: 45, hi: 14, w: 1, t: '油っぽさがない' },
      { f: 'thick', lo: 44, hi: 16, w: 1, t: '衣が薄く均一' }] } },
  { id: 'shittori', group: 'coat', name: 'しっとり衣部門', priority: 9,
    classify: [{ f: 'moist', min: 50, req: true, key: true }],
    award: { items: [
      { f: 'moist', lo: 35, hi: 75, w: 1, t: '衣がしっとりしている' },
      { f: 'juicy', lo: 40, hi: 74, w: 1, t: '肉汁が多い' },
      { f: 'oily', lo: 55, hi: 22, w: 1, t: 'しっとりしていても油っぽくない' }] } },
  { id: 'tatsuta', group: 'coat', name: '竜田揚げ部門', priority: 11,
    classify: [{ f: 'coat_katakuri', min: 50, req: true }, { f: 'powder', min: 46, req: true, key: true }, { f: 'soy', min: 22, req: true }],
    award: { items: [
      { f: 'powder', lo: 31, hi: 71, w: 1, t: '白い粉が残った見た目' },
      { f: 'depth', lo: 30, hi: 72, w: 1, t: '下味がよく染みている' },
      { f: 'soy', lo: 18, hi: 48, w: 1, t: 'しょうゆ系の下味' }] } },
  { id: 'shiro', group: 'coat', name: '白揚げ部門', priority: 10,
    classify: [{ f: 'color', max: 46, req: true, key: true, inv: true }],
    award: { items: [
      { f: 'crisp', lo: 38, hi: 76, w: 1, t: '色が淡くても歯ざわりがある' },
      { f: 'juicy', lo: 40, hi: 74, w: 1, t: '短時間で揚げた肉汁の多さ' },
      { f: 'adhesion', lo: 30, hi: 68, w: 1, t: '衣が均一に付いている' }] } },
  { id: 'kongari', group: 'coat', name: 'こんがり揚げ色部門', priority: 10,
    classify: [{ f: 'color', min: 74, req: true, key: true }, { f: 'burnt', max: 11, req: true }],
    award: { items: [
      { f: 'burnt', lo: 28, hi: 0, w: 1, t: '濃い色なのに焦げていない' },
      { f: 'crunch', lo: 35, hi: 76, w: 1, t: '香ばしい衣の歯ごたえ' },
      { f: 'juicy', lo: 30, hi: 66, w: 1, t: 'しっかり揚げても肉汁が残っている' }] } },

  // ---- 調理思想・その他 ----
  { id: 'juicy', group: 'idea', name: 'ジューシー部門', priority: 7,
    classify: [{ f: 'juicy', min: 78, req: true, key: true }],
    award: { items: [
      { f: 'juicy', lo: 63, hi: 93, w: 1, t: 'あふれるほどの肉汁' },
      { f: 'crisp', lo: 35, hi: 72, w: 1, t: '肉汁を閉じ込める衣の歯ざわり' },
      { f: 'tender', lo: 45, hi: 76, w: 1, t: '肉が柔らかい' }] } },
  { id: 'sozai', group: 'idea', name: '素材重視部門', priority: 9,
    // 味付けを控えて肉の味を生かす。薄味（塩気の弱さ）はこの部門では個性として扱う。塩ダレ部門（34以上）より下
    classify: [{ f: 'salt', min: 16, max: 33, req: true, key: true, inv: true }, { f: 'strongAxes', max: 0, req: true }, { f: 'soy', max: 18, req: true }, { f: 'miso', max: 10, req: true }],
    award: { items: [
      { f: 'umami', lo: 18, hi: 42, w: 1, t: '肉そのもののうま味' },
      { f: 'juicy', lo: 45, hi: 78, w: 1, t: '肉汁が多い' },
      { f: 'salt', band: [14, 20, 31, 37], w: 1, t: '素材を生かす控えめな塩気' }] } },
  { id: 'samete', group: 'idea', name: 'テイクアウト部門', priority: 8,
    classify: [{ f: 'keep', min: 62, req: true, key: true }],
    award: { items: [
      { f: 'depth', lo: 45, hi: 82, w: 1, t: '冷めても味がしっかりしている' },
      { f: 'oily', lo: 40, hi: 12, w: 1, t: '冷めても油が重くない' },
      { f: 'adhesion', lo: 45, hi: 80, w: 1, t: '時間がたっても衣が剥がれない' }] } },
  { id: 'kaori', group: 'idea', name: '香り重視部門', priority: 8,
    classify: [{ f: 'aroma', min: 46, req: true, key: true }],
    award: { items: [
      { f: 'aroma', lo: 31, hi: 71, w: 1, t: '立ちのぼる香りの強さ' },
      { f: 'oily', lo: 50, hi: 18, w: 1, t: '香りを損なわない油切れ' }] } },
  { id: 'healthy', group: 'idea', name: 'ヘルシー部門', priority: 8,
    classify: [{ f: 'oily', max: 26, req: true, key: true, inv: true }, { f: 'thick', max: 45, req: true }],
    award: { items: [
      { f: 'oily', lo: 30, hi: 8, w: 1, t: '油っぽさがとても少ない' },
      { f: 'juicy', lo: 35, hi: 68, w: 1, t: '軽く仕上げても肉汁が残っている' },
      { f: 'crisp', lo: 40, hi: 74, w: 1, t: '軽くても歯ざわりがある' }] } },
  { id: 'teishoku', group: 'idea', name: '定食調和部門', priority: 10,
    classify: [{ f: 'garnish_any', min: 50, req: true }, { f: 'salt', max: 54, req: true }, { f: 'appearance', min: 62, req: true, key: true }, { f: 'strongAxes', max: 1 }],
    award: { items: [
      { f: 'appearance', lo: 55, hi: 86, w: 1, t: '皿全体の見た目の整い' },
      { f: 'salt', band: [26, 34, 48, 56], w: 1, t: 'ご飯に合うやさしい塩気' },
      { f: 'oily', lo: 50, hi: 18, w: 1, t: '付け合わせと合う軽さ' }] } },
  // ---- 「欠点」も個性として審査する部門 ----
  { id: 'kotteri', group: 'idea', name: 'こってり部門', priority: 9,
    classify: [{ f: 'oily', min: 48, req: true, key: true }],
    award: { items: [
      { f: 'umami', lo: 20, hi: 55, w: 1, t: '油に負けない濃いうま味' },
      { f: 'juicy', lo: 35, hi: 72, w: 1, t: '肉汁と油が一体になっている' },
      { f: 'aroma', lo: 10, hi: 50, w: 1, t: '揚げ油の香ばしさ' }] } },
  { id: 'koiaji', group: 'taste', name: '濃い味部門', priority: 11,
    classify: [{ f: 'salt', min: 62, req: true, key: true }],
    award: { items: [
      { f: 'depth', lo: 30, hi: 75, w: 1, t: '濃い味が中まで入っている' },
      { f: 'umami', lo: 20, hi: 55, w: 1, t: '塩気を支えるうま味' },
      { f: 'juicy', lo: 30, hi: 68, w: 1, t: 'ご飯が進む肉汁' }] } },
  { id: 'hagotae', group: 'coat', name: '食べ応え部門', priority: 9,
    classify: [{ f: 'tender', max: 42, req: true, key: true, inv: true }],
    award: { items: [
      { f: 'crunch', lo: 35, hi: 78, w: 1, t: '噛みしめる衣の食感' },
      { f: 'depth', lo: 25, hi: 70, w: 1, t: '噛むほど出てくる下味' },
      { f: 'umami', lo: 18, hi: 50, w: 1, t: '肉のうま味' }] } },
  { id: 'kogashi', group: 'coat', name: '香ばし部門', priority: 10,
    classify: [{ f: 'burnt', min: 12, req: true, key: true }],
    award: { items: [
      { f: 'aroma', lo: 15, hi: 55, w: 1, t: '焦げ目の香ばしさ' },
      { f: 'burnt', band: [8, 14, 34, 52], w: 1, t: '苦くなる手前の焦がし具合' },
      { f: 'juicy', lo: 30, hi: 66, w: 1, t: '中は肉汁を保っている' }] } },
  { id: 'amakuchi', group: 'taste', name: '甘み部門', priority: 11,
    classify: [{ f: 'sweet', min: 42, req: true, key: true }, { f: 'soy', max: 28, req: true }],
    award: { items: [
      { f: 'harmony', lo: 45, hi: 90, w: 1, t: '甘さが全体とまとまっている' },
      { f: 'crisp', lo: 35, hi: 75, w: 1, t: '甘さを引き締める衣' },
      { f: 'juicy', lo: 35, hi: 70, w: 1, t: '肉汁がある' }] } },
  { id: 'teiban', group: 'idea', name: '王道からあげ部門', priority: 0,
    classify: [{ catchAll: true }],
    award: { items: [
      { f: 'salt', band: [22, 30, 48, 58], w: 1, t: 'ちょうどよい塩気' },
      { f: 'juicy', lo: 40, hi: 75, w: 1, t: '肉汁がある' },
      { f: 'crisp', lo: 45, hi: 82, w: 1, t: 'カリッとした衣' },
      { f: 'color', band: [40, 52, 72, 84], w: 1, t: 'きれいなきつね色' }] } },
  { id: 'variety', group: 'idea', name: '創作バラエティ部門', priority: 30,  // 強い風味が3つ以上なら、単独の風味の部門より優先する
    classify: [{ f: 'strongAxes', min: 3, req: true, key: true }],
    award: { items: [
      { f: 'harmony', lo: 40, hi: 88, w: 1, t: '複数の強い風味がまとまっている' },
      { f: 'aroma', lo: 30, hi: 66, w: 1, t: '香りが豊か' }] } }
];

// 部門ごとの金賞ライン補正（calibrate.js で自動調整）
// 
KG.AWARD_DT = {"wing_shio":-0.275,"wing_tare":-0.181,"wing_spice":-0.28,"drum_tare":-0.28,"drum_shio":-0.252,"cart_teiban":-0.28,"cart_spice":-0.28,"lean":0.075,"soy":-0.073,"shio":-0.217,"amakara":-0.28,"garlic":-0.28,"ginger":-0.28,"spice":-0.28,"citrus":-0.247,"miso":0.072,"spicy":-0.28,"zaku":-0.178,"saku":-0.275,"shittori":-0.28,"tatsuta":0.04,"shiro":-0.28,"kongari":-0.219,"juicy":-0.022,"sozai":0.009,"samete":-0.28,"kaori":-0.28,"healthy":0,"teishoku":-0.254,"kotteri":-0.28,"koiaji":-0.28,"hagotae":0.5,"kogashi":-0.28,"amakuchi":-0.28,"teiban":-0.28,"variety":0};
// 部門ごと・基準ごとの金賞ライン（calibrate.js が書き込む）
KG.AWARD_IT = {"wing_shio":[53.6,-18.3,53.4],"wing_tare":[-12.1,38.7,-22.1],"wing_spice":[16.7,47.4,-12],"drum_tare":[34.8,56.1,-16.9],"drum_shio":[65.2,57.3,8.8],"cart_teiban":[52.2,-13.4,-56.5],"cart_spice":[52,15.8,-18.6],"lean":[29.9,51.5,-6.8],"soy":[38.1,56.2,-16.8],"shio":[-3.1,6.5,-20.9],"amakara":[12.7,-22.1,-12.5],"garlic":[63.2,28.7,26.6],"ginger":[60.4,45.8,-60.2],"spice":[36,-41.5,39.4],"citrus":[-9.2,42.7,-59.3],"miso":[40.5,-22.1,53.6],"spicy":[19.7,-16.1,29],"zaku":[73.8,52.1,-9],"saku":[73.8,-45.3,-27.9],"shittori":[62.6,38.3,-64.3],"tatsuta":[74.3,53.7,25.7],"shiro":[50.6,43,49.6],"kongari":[-8.3,29.5,51.3],"juicy":[79.5,49.9,68.8],"sozai":[24.1,60.1,-0.3],"samete":[74.2,-45.6,65],"kaori":[71.5,-64.9],"healthy":[-23.8,35.6,62.9],"teishoku":[65.4,-6.8,-51.7],"kotteri":[26.7,49.8,12.3],"koiaji":[57.5,21.9,27.7],"hagotae":[58.2,43.9,13.4],"kogashi":[9.8,-24.8,43.7],"amakuchi":[79.9,31.9,30.9],"teiban":[-2.9,56.2,53.6,-4],"variety":[55.9,33.5]};

KG.GROUPS = { taste: '味付け', form: '部位・形態', coat: '衣・食感', idea: '調理思想' };

if (typeof module !== 'undefined') module.exports = KG;

// ===== 操作ごとの影響（短い札で表示。▲＝増える ▼＝減る。良し悪しは書かない） =====
KG.TAGS = {
  meat: { thigh: ['肉汁▲', 'うま味▲'], breast: ['淡白', '加熱に弱い'], sasami: ['柔らかさ', '加熱に弱い'], wing: ['皮パリッ', '骨付き'], wing_noskin: ['皮なし', '骨付き'], drum: ['骨付き', '火の通り▼'], cart: ['コリコリ', '火の通り▲'] },
  prep: { pat: ['衣の付き▲', 'カリッ▲'], sinew: ['柔らかさ▲', '見た目▲'], skin: ['油っぽさ▼', '肉汁▼'], pierce: ['味の染み▲'], pound: ['火が均一', '柔らかさ▲'] },
  season: {
    soy: ['塩気', 'しょうゆ', '色▲'], salt: ['塩気'], garlic: ['にんにく', '香り▲'], ginger: ['しょうが', '柔らかさ▲'],
    sake: ['柔らかさ▲', 'うま味▲'], sugar: ['甘み', '色▲▲', '焦げ▲'], mirin: ['甘み', '色▲', '焦げ▲'], sesame: ['香り▲▲', '油っぽさ▲'],
    pepper: ['スパイス'], curry: ['スパイス▲▲', '香り▲'], citrus: ['酸味', 'さわやか'], miso: ['味噌', 'うま味▲', '色▲▲', '焦げ▲'], chili: ['辛み▲▲']
  },
  drain: { 1: ['衣が軽い'], 0: ['しっとり', '衣の付き▲', '油っぽさ▲'] },
  powder: { katakuri: ['カリッ', '粉吹き'], komugi: ['衣の付き▲', '色▲'], kome: ['サクサク', '油っぽさ▼'], mix: ['カリッ', '衣の付き▲'], karaageko: ['味付き'] },
  coatMethod: { dust: [], mix: ['しっとり', '衣の付き▲'], double: ['ゴツゴツ', 'ザクザク▲'] },
  egg: ['衣の付き▲', 'しっとり'], shake: ['粉が残らない', '焦げ▼'],
  oil: { rapeseed: ['クセなし'], rice: ['油っぽさ▼', 'カリッ▲'], lard: ['香り▲', 'コク▲'], sesame: ['香り▲▲', '色▲'] },
  // 二度揚げは、選んだ肉によって効き方が違う
  refry: {
    thigh: ['カリッ▲▲', '色▲', '油っぽさ▼', '肉汁▼'], breast: ['カリッ▲▲', '色▲', '肉汁▼▼'], sasami: ['カリッ▲▲', '色▲', '肉汁▼▼'],
    wing: ['皮パリッ▲▲', '油っぽさ▼▼', '肉汁▼'], wing_noskin: ['カリッ▲▲', '色▲', '肉汁▼'], drum: ['カリッ▲▲', '色▲', '肉汁▼'], cart: ['カリッ▲▲', '色▲', '柔らかさ▼']
  },
  finish: { none: [], lemon: ['酸味', 'さわやか'], salt: ['塩気▲'], sauce: ['甘辛', '照り', 'しっとり'], spice: ['スパイス', '香り▲'], negishio: ['塩気', '香り▲'] },
  garnish: { none: [], cabbage: ['見た目▲', '軽い'], mayo: ['こってり'], tartar: ['こってり', '酸味'] }
};
// 段階を選ぶ項目は、両端で何が起きるかだけを示す
KG.AXES = {
  size: ['肉汁▲', '火の通り▼', '味の染み▼'], massage: ['味の染み▲', '柔らかさ▲'], marinate: ['味の染み▲', '柔らかさ▲'],
  coatAmt: ['ザクザク▲', '油っぽさ▲', '火の通り▼'], temp: ['色の付き▲', 'カリッ▲', '油っぽさ▼'], count: ['油温▼', '油っぽさ▲'],
  rest: ['余熱で火が入る', '肉汁▲'], drainTime: ['油っぽさ▼']
};

// ===== からあげカルテ（結果画面でおおまかに表示する特徴値） =====
KG.KARTE = [
  { g: '衣', rows: [['thick', '衣の厚さ'], ['crisp', 'カリッと感'], ['crunch', 'ザクザク感'], ['moist', 'しっとり感'], ['adhesion', '衣の付き'], ['powder', '粉吹き']] },
  { g: '揚げ', rows: [['color', '揚げ色'], ['burnt', '焦げ'], ['oily', '油っぽさ'], ['gloss', '照り']] },
  { g: '肉', rows: [['centerDone', '中心の火の通り'], ['juicy', '肉汁'], ['tender', '柔らかさ'], ['depth', '味の染み'], ['even', '火の均一さ']] },
  { g: '味', rows: [['salt', '塩気'], ['sweet', '甘み'], ['sour', '酸味'], ['spicy', '辛み'], ['umami', 'うま味'], ['aroma', '香り'],
    ['soy', 'しょうゆ'], ['garlic', 'にんにく'], ['ginger', 'しょうが'], ['spice', 'スパイス'], ['citrus', '柑橘'], ['miso', '味噌'], ['harmony', 'まとまり']] },
  { g: '皿', rows: [['appearance', '見た目'], ['quality', '総合的な完成度']] }
];
// 0なら表示しない行（味の個性）
KG.KARTE_OPTIONAL = { sweet: 1, sour: 1, spicy: 1, soy: 1, garlic: 1, ginger: 1, spice: 1, citrus: 1, miso: 1, gloss: 1, powder: 1, burnt: 1, moist: 1 };

// ===== からあげのコツ =====
KG.TIPS = [
  { h: '肉と下処理', items: [
    'もも肉は肉汁が多く失敗しにくい。むね肉・ささみは加熱しすぎるとすぐパサつく。',
    '大きく切るほど肉汁は残るが、火が通りにくく、味も入りにくい。',
    '水気を拭くと衣がよく付き、カリッとしやすい。表面が水っぽい日は特に有効。',
    'たたくと、厚みがそろって、大きい肉でも火の通りが均一になる。']},
  { h: '下味', items: [
    '味の染み具合は、漬け込み時間・もみ込み・肉の大きさ・肉のきめで決まる。',
    'しょうゆ・砂糖・みりん・味噌は揚げ色を濃くする。入れすぎると焦げやすい。',
    '強い風味を三つ以上重ねると、まとまりに欠けやすい。',
    '漬け汁を切らずに衣を付けると、衣はしっとりし、付きがよくなるが、油を吸いやすい。']},
  { h: '衣', items: [
    '片栗粉はカリッと、小麦粉は衣の付きがよくしっとり寄り、米粉は軽くて油を吸いにくい。',
    '衣を厚くするとザクザク感が出るが、油を吸いやすく、火の通りも遅くなる。',
    '粉をはたかないと白い粉が残る。見た目の特徴にはなるが焦げやすい。',
    '湿気た粉は衣がもったりして、カリッと感が落ちる。']},
  { h: '揚げ', items: [
    '低温はゆっくり揚がり油を吸いやすい。高温は色が早く付き、中まで火が通る前に焦げやすい。',
    '一度にたくさん入れると油温が下がる。冷たい肉も油温を下げる。',
    '泡が細かく少なくなり、音が高く軽くなり、肉が浮いてくると、中まで火が通ってきた合図。',
    '早めに引き上げても、休ませれば余熱で火が入る。その分、肉汁が保たれやすい。',
    '二度揚げは短時間でカリッとさせる。長く揚げても効果は頭打ちで、色だけが濃くなっていく。',
    '使い込んだ油は色が付きやすく、油っぽく仕上がる。']},
  { h: '仕上げ', items: [
    '油切りをしっかりすると軽く仕上がる。',
    'たれを絡めると照りとしっとり感が出るが、カリッと感は大きく落ちる。',
    '付け合わせは見た目や軽さの印象を変える。']}
];

// ===== 審査部門が決まった理由（結果画面「審査部門」） =====
KG.WHY = {
  wing_shio: '手羽先を塩味で仕上げていた', wing_tare: '手羽先をたれ味で仕上げていた', wing_spice: '手羽先にスパイスが効いていた',
  drum_tare: '手羽元をしょうゆ・たれ味で仕上げていた', drum_shio: '手羽元を塩やスパイスで仕上げていた',
  cart_teiban: '軟骨を塩やしょうゆで仕上げていた', cart_spice: '軟骨にスパイスが効いていた',
  lean: 'むね肉・ささみを控えめな味で仕上げていた',
  soy: 'しょうゆの風味がもっとも強く表れていた', shio: 'しょうゆや味噌を使わない塩味が主役だった', amakara: '甘みとしょうゆがどちらも強く出ていた',
  garlic: 'にんにくがもっとも強く効いていた', ginger: 'しょうががもっとも強く効いていた', spice: 'スパイスの香りがもっとも強く表れていた',
  citrus: '柑橘の風味がもっとも強く表れていた', miso: '味噌の風味がもっとも強く表れていた', spicy: '辛さがもっとも強く表れていた',
  koiaji: '塩気がとても強かった', amakuchi: 'しょうゆを使わずに甘みが主役だった',
  zaku: '厚い衣と強いザクザク感が際立っていた', saku: '薄い衣のサクサク感が際立っていた', shittori: '衣のしっとり感が際立っていた',
  tatsuta: '片栗粉の白い衣と、しょうゆの下味だった', shiro: '揚げ色がとても淡かった', kongari: '焦がさずに、揚げ色をとても濃く付けていた',
  hagotae: '肉の食べ応えが強かった', kogashi: '焦げ目がはっきり付いていた',
  juicy: '肉汁の多さが際立っていた', sozai: '味付けを控えめにして、肉の味を生かしていた',
  samete: '冷めても味と衣が持ちそうな仕上がりだった', kaori: '香りの強さが際立っていた', healthy: '油っぽさが少なく、衣が薄かった',
  teishoku: '付け合わせを添え、皿全体が整っていた', kotteri: '油のこってり感が際立っていた',
  variety: '強い風味をいくつも組み合わせていた', teiban: '王道の味わいだった'
};
