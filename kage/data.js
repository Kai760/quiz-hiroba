// もの： id: { n:なまえ, r:むきの なおし（ど） }
export const ITEMS = {
  boy: { n: 'おとこのこ' }, girl: { n: 'おんなのこ' },
  lion: { n: 'らいおん', r: 30 }, uma: { n: 'うま', r: 28 }, ushi: { n: 'うし', r: -60 }, sai: { n: 'さい', r: -62 }, kizou: { n: 'ぞう', r: 25 }, neko: { n: 'ねこ' }, inu: { n: 'いぬの ぬいぐるみ' }, zou: { n: 'ぞうの ぬいぐるみ', r: 0 }, usagi: { n: 'うさぎの くるま' }, washi: { n: 'わし', r: 0 }, ahiru: { n: 'あひる' }, same: { n: 'さめ', r: -55 }, shachi: { n: 'しゃち', r: -45 }, uni: { n: 'ゆにこーん', r: -60 },
  tirano: { n: 'てぃらのさうるす', r: 28 }, aro: { n: 'あろさうるす', r: -62 }, spino: { n: 'すぴのさうるす', r: -62 }, teri: { n: 'てりじのさうるす', r: -30 }, torike: { n: 'とりけらとぷす', r: -28 }, suchira: { n: 'すてぃらこさうるす', r: 20 }, dragon: { n: 'どらごん', r: -40 },
  bus: { n: 'ばす', r: -60 }, shovel: { n: 'しょべるかー', r: -65 }, hikouki: { n: 'ひこうき', r: 25 },
  isu: { n: 'いす', r: 30 }, isu2: { n: 'しろい いす', r: -30 }, hashigo: { n: 'はしご' }, guitar: { n: 'ぎたー' }, jouro: { n: 'じょうろ', r: 65 }, gnome: { n: 'こびと' }, kago: { n: 'かご' }, wanage: { n: 'わなげの とう' }, pot: { n: 'てぃーぽっと' }, ukiwa: { n: 'うきわ', r: 12 }, table: { n: 'てーぶる' }, oke: { n: 'おけ' }, uekibachi: { n: 'うえきばち' }, gaitou: { n: 'がいとう' }, uekki: { n: 'うえき' },
  maru: { n: 'まるい つみき' }, shikaku: { n: 'しかくい つみき' }, enchu: { n: 'つつの つみき' }, ensui: { n: 'とんがり つみき' }, wa: { n: 'わっかの つみき' }, sankaku: { n: 'さんかくの つみき' }, hoshi: { n: 'ほしの つみき' }, haato: { n: 'はーとの つみき' },
};
// ぽーず： aL/aR=うで lL/lR=あし [[うえの むき],[したの むき]]（x=そとがわ y=うえ z=まえ）、t=むね b=からだ h=あたま の かたむき（ど）。なまえの うしろに ~ で みぎひだり はんたい
const up = [[.35, 1, 0], [.15, 1, 0]], side = [[1, .05, 0], [1, .05, 0]], hipH = [[.85, -.8, -.1], [-.75, -.75, .35]], kneel = [[.1, -.1, 1], [.05, -1, -.1]];
export const POSES = {
  tatsu: {},
  banzai: { aL: up, aR: up },
  hikouki: { aL: side, aR: side },
  koshi: { aL: hipH, aR: hipH, lL: [[.3, -1, 0], [.2, -1, 0]], lR: [[.3, -1, 0], [.2, -1, 0]] },
  daiji: { aL: [[1, .75, 0], [1, .75, 0]], aR: [[1, .75, 0], [1, .75, 0]], lL: [[.62, -1, 0], [.55, -1, 0]], lR: [[.62, -1, 0], [.55, -1, 0]] },
  yubi: { aL: [[.3, 1, 0], [.12, 1, 0]], aR: hipH, lL: [[.3, -1, 0], [.15, -1, 0]] },
  tsuru: { aL: side, aR: side, lL: [[.75, -.45, .2], [-.55, -.8, 0]] },
  bare: { aL: [[.6, 1, 0], [-.45, 1, 0]], aR: [[.6, 1, 0], [-.45, 1, 0]], lL: [[.75, -.6, 0], [-.75, -.6, 0]] },
  shee: { aL: [[.5, 1, 0], [-.85, .35, 0]], aR: [[.5, -.6, .2], [-1, .05, .25]], lL: [[.8, -.35, .1], [-.75, -.55, 0]], t: [0, 0, 8] },
  hashiru: { aL: [[.15, -.75, .7], [-.15, .7, .75]], aR: [[.2, -.6, -.85], [.1, -.75, .5]], lL: [[.05, -.75, -.6], [0, -.3, -1]], lR: [[.05, -.5, .9], [0, -1, -.15]], t: [14, 0, 0] },
  kick: { aL: [[.9, .2, -.3], [.8, .5, 0]], aR: [[.9, -.1, -.3], [.9, .2, 0]], lL: [[.95, .12, .1], [1, .18, .1]], t: [0, 0, 16] },
  shagamu: { aL: [[.25, -.8, .6], [-.3, -.35, .8]], aR: [[.25, -.8, .6], [-.3, -.35, .8]], lL: [[.35, .12, 1], [.05, -1, -.5]], lR: [[.35, .12, 1], [.05, -1, -.5]], t: [26, 0, 0] },
  suwaru: { aL: [[.35, -1, -.45], [.1, -1, -.3]], aR: [[.35, -1, -.45], [.1, -1, -.3]], lL: [[.2, -.03, 1], [.1, -.03, 1]], lR: [[.2, -.03, 1], [.1, -.03, 1]], t: [-8, 0, 0] },
  sakadachi: { aL: [[.3, 1, 0], [.05, 1, 0]], aR: [[.3, 1, 0], [.05, 1, 0]], lL: [[.5, -1, 0], [.45, -1, 0]], lR: [[.5, -1, 0], [.45, -1, 0]], b: [0, 0, 180] },
  neru: { aL: [[.8, -.6, 0], [.5, -.9, 0]], aR: [[.8, -.6, 0], [.5, -.9, 0]], lL: [[.22, -1, 0], [.15, -1, 0]], lR: [[.22, -1, 0], [.15, -1, 0]], b: [-90, 0, 0] },
  tobu: { aL: [[.2, 1, .1], [.05, 1, .1]], aR: [[.75, -.7, 0], [-.7, -.4, .3]], lL: [[.1, -1, 0], [.05, -1, 0]], lR: [[.35, -.5, .5], [-.1, -.9, -.6]] },
  yoko: { aL: [[1, 0, 0], [1, 0, 0]], aR: [[1, 0, 0], [0, 1, 0]], lL: [[.35, -1, 0], [.3, -1, 0]], lR: [[.35, -1, 0], [.3, -1, 0]] },
  manji: { aL: [[1, 0, 0], [0, 1, 0]], aR: [[1, 0, 0], [0, -1, 0]], lL: [[.85, -.5, 0], [0, -1, 0]] },
  ojigi: { aL: [[.2, -1, .1], [.1, -1, .1]], aR: [[.2, -1, .1], [.1, -1, .1]], t: [72, 0, 0] },
  muscle: { aL: [[1, .15, 0], [-.25, 1, 0]], aR: [[1, .15, 0], [-.25, 1, 0]], lL: [[.45, -1, 0], [.3, -1, 0]], lR: [[.45, -1, 0], [.3, -1, 0]] },
  saru: { aL: [[.9, .5, 0], [-.75, .75, 0]], aR: [[.8, -.75, 0], [-.85, .1, .2]], lL: [[.8, -.6, .2], [.05, -1, 0]], lR: [[.8, -.6, .2], [.05, -1, 0]], h: [0, 0, -14] },
};

/* ───────── もんだい ─────────
 t: しゅるい
  kage  かげは どれ？（o は かならず boy／girl。どうぶつや きょうりゅうは かげの かたちが ふくざつで、おひさまが わかっても あてられない ことが ある。by: dir=むき len=ながさ both=りょうほう / set=まちがいの おひさま / top=うえから みる / wall=かべ）
  pose  かげの かたち（wrong=まちがいの ぽーず）      dare  だれの かげ？（wrong=ほかの もの）
  doko  おひさまは どこ？（set=ほかの ばしょ）         awase おひさまを うごかして ぴったり（rail=れーるの うえだけ）
  hen   かげが へんなのは どれ？（bad=ばんめ how=none|dir|pose）  nagai いちばん ながいのは どれ？（ans=ばんめ）
  jikan あさ・ゆうがた                                  tsugi つぎの かげは どれ？（track=おひさまの うごき）
 sun: [むき, たかさ]  むき 0=おく 90=みぎ 180=てまえ -90=ひだり。 みぎひだりは まいかい いれかわる */
export const LEVELS = {
  easy: [
    { t: 'kage', o: 'boy', pose: 'koshi', sun: [90, 50], by: 'dir', n: 3 },
    { t: 'kage', o: 'girl', pose: 'hikouki', sun: [-90, 50], by: 'dir', n: 3 },
    { t: 'kage', o: 'boy', pose: 'yubi', sun: [0, 50], by: 'dir', n: 3 },
    { t: 'kage', o: 'girl', pose: 'banzai', sun: [90, 50], by: 'dir', n: 3 },
    { t: 'kage', o: 'girl', pose: 'daiji', sun: [0, 50], by: 'dir', n: 3 },
    { t: 'kage', o: 'boy', pose: 'banzai', sun: [90, 17], by: 'len', n: 3 },
    { t: 'kage', o: 'girl', pose: 'koshi', sun: [90, 90], by: 'len', n: 3 },
    { t: 'kage', o: 'boy', pose: 'daiji', sun: [-90, 17], by: 'len', n: 3 },
    { t: 'kage', o: 'boy', pose: 'tatsu', sun: [-90, 90], by: 'len', n: 3 },
    { t: 'dare', o: 'tirano', wrong: ['bus', 'ahiru'], sun: [15, 46] },
    { t: 'dare', o: 'isu', wrong: ['uma', 'gnome'], sun: [-25, 46] },
    { t: 'dare', o: 'hikouki', wrong: ['inu', 'wanage'], sun: [10, 60] },
    { t: 'dare', o: 'hashigo', wrong: ['pot', 'lion'], sun: [20, 46] },
    { t: 'pose', o: 'boy', pose: 'daiji', wrong: ['tatsu', 'shagamu'], sun: [145, 44] },
    { t: 'pose', o: 'girl', pose: 'tsuru', wrong: ['banzai', 'koshi'], sun: [-145, 44] },
    { t: 'doko', o: 'boy', pose: 'hikouki', sun: [90, 40], set: [[-90, 40], [0, 50]] },
    { t: 'doko', o: 'torike', sun: [-90, 40], set: [[90, 40], [0, 50]] },
    { t: 'awase', o: 'girl', pose: 'banzai', sun: [90, 32], start: [-90, 60], rail: 1 },
    { t: 'awase', o: 'uma', sun: [-90, 48], start: [90, 35], rail: 1 },
    { t: 'hen', things: [{ id: 'boy', pose: 'banzai' }, { id: 'lion', s: .8 }, { id: 'girl', pose: 'hikouki' }], bad: 1, how: 'none', sun: [35, 45] },
  ],
  normal: [
    { t: 'kage', o: 'boy', pose: 'yubi', sun: [45, 50], by: 'dir', n: 4 },
    { t: 'kage', o: 'girl', pose: 'tsuru', sun: [-135, 50], by: 'dir', n: 4 },
    { t: 'kage', o: 'boy', pose: 'hikouki', sun: [135, 50], by: 'dir', n: 4 },
    { t: 'kage', o: 'girl', pose: 'banzai', sun: [90, 30], el2: 64, by: 'both', n: 4 },
    { t: 'kage', o: 'boy', pose: 'muscle', sun: [-60, 62], el2: 30, by: 'both', n: 4 },
    { t: 'pose', o: 'boy', pose: 'yoko', wrong: ['hikouki', 'daiji', 'manji'], sun: [145, 44] },
    { t: 'pose', o: 'girl', pose: 'kick', wrong: ['tsuru', 'hikouki', 'tatsu'], sun: [-20, 44] },
    { t: 'pose', o: 'boy', pose: 'sakadachi', wrong: ['daiji', 'banzai', 'koshi'], sun: [20, 44] },
    { t: 'jikan', when: 'yuu', o: 'boy', pose: 'koshi' },
    { t: 'jikan', when: 'asa', o: 'girl', pose: 'banzai' },
    { t: 'nagai', things: [{ id: 'gaitou', s: 1.05 }, { id: 'boy', s: .75 }, { id: 'ahiru', s: .65 }], ans: 0, sun: [35, 45] },
    { t: 'nagai', things: [{ id: 'boy', pose: 'suwaru', s: .9 }, { id: 'girl', pose: 'tatsu', s: .9 }, { id: 'neko', s: .5 }], ans: 1, sun: [-35, 45] },
    { t: 'hen', things: [{ id: 'boy', pose: 'banzai', s: .85 }, { id: 'girl', pose: 'koshi', s: .85 }, { id: 'gnome', s: .75 }], bad: 2, how: 'dir', sun: [40, 48] },
    { t: 'hen', things: [{ id: 'ushi', s: .7 }, { id: 'uma', s: .7 }, { id: 'kizou', s: .75 }], bad: 0, how: 'dir', sun: [-40, 48] },
    { t: 'doko', o: 'girl', pose: 'daiji', sun: [45, 42], set: [[-45, 42], [135, 42], [-135, 42]] },
    { t: 'doko', o: 'wanage', sun: [90, 22], set: [[90, 66], [-90, 22], [-90, 66]] },
    { t: 'awase', o: 'boy', pose: 'hashiru', sun: [50, 36], start: [-130, 50], rail: 1 },
    { t: 'awase', o: 'isu', sun: [-40, 50], start: [140, 40], rail: 1 },
    { t: 'dare', o: 'tirano', wrong: ['torike', 'spino', 'suchira'], sun: [12, 44] },
    { t: 'dare', o: 'uma', wrong: ['ushi', 'lion', 'sai'], sun: [-12, 44] },
  ],
  hard: [
    { t: 'kage', o: 'boy', pose: 'daiji', sun: [55, 50], by: 'dir', n: 4, top: 1 },
    { t: 'kage', o: 'girl', pose: 'banzai', sun: [-125, 30], by: 'dir', n: 4, top: 1 },
    { t: 'kage', o: 'boy', pose: 'yoko', sun: [145, 50], by: 'dir', n: 4, top: 1 },
    { t: 'pose', o: 'boy', pose: 'manji', wrong: ['manji~', 'yoko', 'tsuru'], sun: [142, 16], wall: 1 },
    { t: 'kage', o: 'girl', pose: 'hikouki', sun: [135, 22], set: [[-135, 22], [135, 50], [-135, 50]], n: 4, wall: 1 },
    { t: 'dare', o: 'ensui', wrong: ['enchu', 'maru', 'shikaku'], sun: [145, 14], wall: 1 },
    { t: 'dare', o: 'enchu', wrong: ['shikaku', 'sankaku', 'hoshi'], sun: [90, 90], fix: 1 },
    { t: 'dare', o: 'table', wrong: ['isu2', 'hashigo', 'shikaku'], sun: [40, 80] },
    { t: 'pose', o: 'boy', pose: 'shee', wrong: ['shee~', 'bare', 'yubi'], sun: [20, 44] },
    { t: 'pose', o: 'girl', pose: 'saru', wrong: ['saru~', 'muscle', 'koshi'], sun: [145, 44] },
    { t: 'pose', o: 'boy', pose: 'kick', wrong: ['kick~', 'tsuru', 'daiji'], sun: [-20, 44] },
    { t: 'tsugi', o: 'girl', pose: 'koshi', track: [[-90, 18], [-90, 50], [0, 89], [90, 45]], wrong: [[-90, 45], [0, 45], [0, 89]] },
    { t: 'tsugi', o: 'boy', pose: 'banzai', track: [[-135, 45], [-90, 45], [-45, 45], [0, 45]], wrong: [[-90, 45], [90, 45], [-45, 45]] },
    { t: 'hen', things: [{ id: 'boy', pose: 'daiji', s: .85 }, { id: 'girl', pose: 'kick', s: .85 }, { id: 'boy', pose: 'yubi', s: .85 }], bad: 1, how: 'pose', to: 'kick~', sun: [-15, 44] },
    { t: 'hen', things: [{ id: 'neko', s: .65 }, { id: 'ahiru', s: .65 }, { id: 'gnome', s: .65 }, { id: 'wanage', s: .62 }], bad: 2, how: 'dir', off: 65, sun: [-30, 42] },
    { t: 'awase', o: 'boy', pose: 'tsuru', sun: [130, 40], start: [-60, 60] },
    { t: 'awase', o: 'torike', sun: [-50, 34], start: [100, 50] },
    { t: 'awase', o: 'hashigo', sun: [155, 48], start: [20, 40] },
    { t: 'doko', o: 'uma', sun: [45, 35], set: [[-45, 35], [135, 35], [-135, 35], [45, 72]] },
    { t: 'kage', o: 'girl', pose: 'daiji', sun: [125, 30], el2: 64, by: 'both', n: 4 },
  ],
};
export const PLAY = ['boy', 'girl', 'lion', 'tirano', 'uma', 'washi', 'bus', 'dragon', 'hikouki', 'ahiru', 'torike', 'shovel', 'inu', 'kizou', 'spino', 'neko', 'usagi', 'same', 'uni', 'ushi', 'teri', 'zou', 'sai', 'shachi', 'suchira', 'aro', 'gnome', 'hashigo', 'isu', 'isu2', 'kago', 'wanage', 'guitar', 'jouro', 'pot', 'ukiwa', 'table', 'oke', 'uekibachi', 'gaitou', 'uekki', 'hoshi', 'haato', 'wa', 'maru', 'shikaku', 'enchu', 'ensui', 'sankaku'];
