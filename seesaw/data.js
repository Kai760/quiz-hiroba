// もちもの： id: [よみかた, おもさ(kgのめやす)]
const ITEMS = {
  // くだもの
  suika:['すいか',6], ringo:['りんご',.3], banana:['ばなな',.5], cherry:['さくらんぼ',.01], pine:['ぱいなっ ぷる',1.4],
  kaki:['かき',.2], lemon:['れもん',.13], melon:['めろん',2], mikan:['みかん',.1], momo:['もも',.25], ichigo:['いちご',.02], budou:['ぶどう',.4],
  // やさい
  tamanegi:['たまねぎ',.22], satsuma:['さつまいも',.7], jaga:['じゃが いも',.15], kabocha:['かぼちゃ',3], broccoli:['ぶろっ こりー',.6],
  kyuri:['きゅうり',.1], piman:['ぴーまん',.04], tomato:['とまと',.18], ninjin:['にんじん',.8], corn:['とうもろ こし',.35],
  // たべもの
  tamago:['たまご',.06], cake:['けーき',1.2], pan:['ぱん',.35], cookie:['くっきー',.02], donut:['どーなつ',.07], burger:['はんばー がー',.25], onigiri:['おにぎり',.22], ice:['あいす',.12],
  // どうぶつ
  zou:['ぞう',5000], nezumi:['ねずみ',.04], hamster:['はむ すたー',.12], usagi:['うさぎ',2], neko:['ねこ',4], inu:['いぬ',10], inu2:['こいぬ',5],
  lion:['らいおん',190], panda:['ぱんだ',110], kirin:['きりん',900], saru:['さる',11], hitsuji:['ひつじ',45], ushi:['うし',600], niwatori:['にわとり',2.5],
  hiyoko:['ひよこ',.04], gorilla:['ごりら',160], shimauma:['しまうま',300], penguin:['ぺんぎん',6], tora:['とら',220], kuma:['くま',350], risu:['りす',.25],
  kame:['かめ',40], kani:['かに',.1], sai:['さい',2000], kaba:['かば',1500], uma:['うま',450], koala:['こあら',8], kujira:['くじら',30000], iruka:['いるか',150], same:['さめ',800],
  // むし
  kabuto:['かぶとむし',.01], tentou:['てんとうむし',.0001], chou:['ちょうちょ',.0005],
  // のりもの
  shinkansen:['しんかん せん',44000], hikouki:['ひこうき',180000], shoubou:['しょう ぼうしゃ',15000], shovel:['しょべる かー',80000], truck:['とらっく',12000], tractor:['とらく たー',2500],
  sanrinsha:['さんりん しゃ',4], jitensha:['じてん しゃ',15], car2:['くるま',850], bike:['ばいく',190], patcar:['ぱとかー',1500], densha:['でんしゃ',31000], bus:['ばす',11000],
  // もの
  soccer:['さっかー ぼーる',.43], yakyu:['やきゅうの ぼーる',.145], tennis:['てにすの ぼーる',.058], fuusen:['ふうせん',.003], hane:['はね',.0005], kuma_toy:['ぬいぐるみ',.4],
  tv:['てれび',25], kutsu:['くつ',.8], boushi:['ぼうし',.15], piano:['ぴあの',250], enpitsu:['えんぴつ',.005], bowling:['ぼうりんぐ',6],
  // いろちがい（おもさは もんだいごとに きめる）
  ball_aka:['あかい ぼーる'], ball_ao:['あおい ぼーる'], ball_kiiro:['きいろい ぼーる'], ball_midori:['みどりの ぼーる'], ball_murasaki:['むらさきの ぼーる'], ball_pink:['ぴんくの ぼーる'],
  gift_aka:['あかい はこ'], gift_ao:['あおい はこ'], gift_kiiro:['きいろい はこ'], gift_midori:['みどりの はこ'], gift_pink:['ぴんくの はこ'],
  car_aka:['あかい くるま',1200], car_ao:['あおい くるま',1200], car_kiiro:['きいろい くるま',1200], car_midori:['みどりの くるま',1200],
};

// なかま（1もんの なかは おなじ なかまから えらぶ。'mix' は ごちゃまぜ）
const THEMES = {
  fruit: ['suika', 'ringo', 'banana', 'cherry', 'pine', 'kaki', 'lemon', 'melon', 'mikan', 'momo', 'ichigo', 'budou'],
  yasai: ['tamanegi', 'satsuma', 'jaga', 'kabocha', 'broccoli', 'kyuri', 'piman', 'tomato', 'ninjin', 'corn'],
  food: ['tamago', 'cake', 'pan', 'cookie', 'donut', 'burger', 'onigiri', 'ice'],
  animal: ['zou', 'nezumi', 'hamster', 'usagi', 'neko', 'inu', 'inu2', 'lion', 'panda', 'kirin', 'saru', 'hitsuji', 'ushi', 'niwatori', 'hiyoko', 'gorilla', 'shimauma', 'penguin', 'tora', 'kuma', 'risu', 'kame', 'kani', 'sai', 'kaba', 'uma', 'koala', 'kujira', 'iruka', 'same'],
  norimono: ['shinkansen', 'hikouki', 'shoubou', 'shovel', 'truck', 'tractor', 'sanrinsha', 'jitensha', 'car2', 'bike', 'patcar', 'densha', 'bus'],
  mono: ['soccer', 'yakyu', 'tennis', 'fuusen', 'hane', 'kuma_toy', 'tv', 'kutsu', 'boushi', 'piano', 'enpitsu', 'bowling'],
  ball: ['ball_aka', 'ball_ao', 'ball_kiiro', 'ball_midori', 'ball_murasaki', 'ball_pink'],
  gift: ['gift_aka', 'gift_ao', 'gift_kiiro', 'gift_midori', 'gift_pink'],
  car: ['car_aka', 'car_ao', 'car_kiiro', 'car_midori'],
};

// もんだいの かた
//  s: しーそー 'ひだり|みぎ'（',' で おなじがわに いくつも）。a, b, c… に なにが のるかは まいかい かわる
//  w: a, b, c… の おもさ。みための おおきさでは なく、しーそーで きまる（ぞうが かるい ことも ある）
//  free: じぶんで のせて くらべる（かずだけ。おもさは まいかい きまる）
//  gen: [もののかず, しーそーのかず] まいかい しーそーの くみあわせを つくる
const L2 = { a: 2, b: 1 }, L3 = { a: 3, b: 2, c: 1 }, L4 = { a: 4, b: 3, c: 2, d: 1 };
const rep = (n, o) => Array.from({ length: n }, () => o);
const LEVELS = {
  // いちばん おもいのは どれ？
  pick: {
    easy: [
      ...rep(8, { s: ['a|b'], w: L2 }),
      { s: ['a|b,c'], w: { a: 5, b: 2, c: 2 } }, { s: ['a|b,c'], w: { a: 6, b: 1, c: 3 } }, { s: ['a,b|c'], w: { a: 1, b: 1, c: 4 } },
      ...rep(3, { s: ['a|b', 'b|c'], w: L3 }), { s: ['a|b', 'a|c'], w: L3 },
      ...rep(3, { free: 2 }), ...rep(2, { free: 3 }),
    ],
    normal: [
      ...rep(4, { s: ['a|b', 'b|c'], w: L3 }), ...rep(2, { s: ['a|b', 'a|c'], w: L3 }), { s: ['a|b', 'b|c', 'a|c'], w: L3 },
      ...rep(4, { s: ['a|b', 'b|c', 'c|d'], w: L4 }), ...rep(3, { s: ['a|b', 'c|d', 'a|c'], w: L4 }),
      { s: ['a|b,c', 'b|d'], w: { a: 6, b: 3, c: 2, d: 1 } }, { s: ['a,b|c', 'c|d'], w: { a: 1, b: 2, c: 4, d: 3 } },
      ...rep(3, { free: 3 }), { free: 4 },
    ],
    hard: [
      ...rep(6, { gen: [4, 3] }), ...rep(10, { gen: [5, 4] }),
      // ふたつ のっている ほうが おもくても、ひとつずつなら かるい
      { s: ['b,c|a', 'a|b', 'a|c'], w: { a: 4, b: 3, c: 2 } }, { s: ['b,c|a', 'a|b', 'c|a', 'c|d'], w: { a: 5, b: 4, c: 3, d: 1 } },
      { s: ['a|b,c', 'b|d', 'c|d'], w: { a: 6, b: 3, c: 2, d: 1 } }, { s: ['a,b|c', 'c|d', 'd|e'], w: { a: 1, b: 2, c: 4, d: 6, e: 5 } },
    ],
  },
  // おもい じゅんに ならべよう（じゅんばんが ぜんぶ わかる しーそーが そろっている ときだけ。じぶんで のせる もんだいは なし）
  sort: {
    easy: [...rep(14, { gen: [3, 2] }), ...rep(6, { gen: [3, 3] })],
    normal: [...rep(15, { gen: [4, 3] }), ...rep(5, { gen: [4, 4] })],
    hard: [...rep(6, { gen: [4, 3] }), ...rep(14, { gen: [5, 4] })],
  },
  // 2ばんめに おもいのは どれ？／いちばん かるいのは どれ？（むずかしい だけ。じゅんばんが ぜんぶ わかる しーそー）
  nth: { hard: [...rep(8, { gen: [4, 3] }), ...rep(6, { gen: [4, 4] }), ...rep(6, { gen: [5, 4] })] },
  light: { hard: [...rep(8, { gen: [4, 3] }), ...rep(6, { gen: [4, 4] }), ...rep(6, { gen: [5, 4] })] },
  // つりあい（むずかしい だけ）：うえの しーそーで「A が a こ ＝ B が b こ」。したの「A が x こ と B が y こ」は どうなる？
  //  bal: [a, b, x, y]（A は B より おもい。A は b、B は a の おもさ）
  bal: {
    hard: [
      { bal: [1, 2, 1, 3] }, { bal: [1, 2, 1, 1] }, { bal: [1, 2, 2, 4] }, { bal: [1, 2, 2, 3] }, { bal: [1, 2, 3, 4] }, { bal: [1, 2, 2, 2] },
      { bal: [1, 3, 1, 2] }, { bal: [1, 3, 1, 4] }, { bal: [1, 3, 2, 4] },
      { bal: [2, 3, 1, 1] }, { bal: [2, 3, 2, 2] }, { bal: [2, 3, 1, 2] }, { bal: [2, 3, 2, 4] }, { bal: [2, 3, 3, 3] },
      { bal: [2, 4, 1, 2] }, { bal: [2, 4, 1, 3] }, { bal: [2, 4, 1, 1] },
      { bal: [1, 1, 2, 2] }, { bal: [1, 1, 2, 1] }, { bal: [1, 1, 1, 2] },
    ],
  },
};
// つりあいに つかう なかま（つみかさねられる もの）
const BAL_THEMES = ['fruit', 'yasai', 'food', 'ball', 'gift'];
