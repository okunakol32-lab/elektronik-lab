'use strict';
/* Ortak yardımcılar (ilk yüklenen dosya) */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const trLower = s => String(s).toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/[ğüşöç]/g, c => ({ ğ: 'g', ü: 'u', ş: 's', ö: 'o', ç: 'c' }[c]));
const Store = {
  get(k, d) { try { const v = localStorage.getItem('epl.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('epl.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem('epl.' + k); } catch (e) { /* depolama kapalı */ } }
};
const SAFETY = '<div class="safety">⚠️ <b>Güvenlik:</b> Direnç, diyot, süreklilik ve kapasite ölçümü yalnızca <b>enerji kesikken</b> yapılır. Ölçmeden önce kondansatörleri bir direnç (ör. 1 kΩ / 2 W) üzerinden <b>deşarj et</b>. Şebeke (230 V) bağlantılı kartlarda yetkin değilsen ölçüm yapma.</div>';

/* Semboller: 120x60 */
const sym = body => `<svg viewBox="0 0 120 60" width="150" role="img" aria-label="devre sembolü"><g class="sym">${body}</g></svg>`;
const SYM = {
  res: sym('<path d="M5 30H35M85 30H115"/><rect x="35" y="20" width="50" height="20"/>'),
  capP: sym('<path d="M5 30H52M52 12V48M68 12Q58 30 68 48M63 30H115M35 10V20M30 15H40"/>'),
  cap: sym('<path d="M5 30H52M52 12V48M68 12V48M68 30H115"/>'),
  ind: sym('<path d="M5 30H30a8 8 0 0 1 15 0a8 8 0 0 1 15 0a8 8 0 0 1 15 0a8 8 0 0 1 15 0H115"/>'),
  diode: sym('<path d="M5 30H45M45 15V45L75 30ZM75 15V45M75 30H115"/>'),
  led: sym('<path d="M5 30H45M45 15V45L75 30ZM75 15V45M75 30H115M70 14l10-10M73 4h7v7M82 18l10-10M85 8h7v7"/>'),
  zener: sym('<path d="M5 30H45M45 15V45L75 30ZM68 12l7 4V44l7 4M75 30H115"/>'),
  npn: sym('<circle cx="62" cy="30" r="26"/><path d="M5 30H50M50 14V46M50 22L75 8V2M50 38L75 52V58M73 51l-11-1M73 51l-6-10"/>'),
  pnp: sym('<circle cx="62" cy="30" r="26"/><path d="M5 30H50M50 14V46M50 22L75 8V2M50 38L75 52V58M52 39l11 1M52 39l6 10"/>'),
  mos: sym('<circle cx="64" cy="30" r="27"/><path d="M5 30H46M46 15V45M54 12V22M54 25V35M54 38V48M54 17H75V3M54 43H75V57M54 30H75V43M55 30l9-5v10z"/>'),
  ic: sym('<rect x="35" y="8" width="50" height="44"/><path d="M20 16H35M20 30H35M20 44H35M85 16H100M85 30H100M85 44H100"/>'),
  opamp: sym('<path d="M38 6V54L90 30ZM10 18H38M10 42H38M90 30H115M43 18h10M48 13v10M43 42h10"/>'),
  reg: sym('<rect x="35" y="10" width="50" height="30"/><path d="M10 25H35M85 25H110M60 40V56"/>')
};

/* Kılıf çizimleri: pin koordinatlarını da döndürür (viewBox 320x230) */
function drawPackage(type, names, mark) {
  let body = '', pins = [];
  if (type === 'axial') {
    body = '<path class="wire" d="M30 115H95M225 115H290"/><rect class="box" x="95" y="88" width="130" height="54" rx="14"/>';
    if (mark === 'band') body += '<rect x="196" y="89" width="13" height="52" fill="#dfe6ee"/>';
    if (mark === 'res') body += ['#8b4513', '#111', '#d22', '#d4af37'].map((c, i) => `<rect x="${118 + i * 24 + (i === 3 ? 10 : 0)}" y="89" width="9" height="52" fill="${c}"/>`).join('');
    if (mark === 'coil') body += '<path class="sym" d="M115 88v54M135 88v54M155 88v54M175 88v54M195 88v54"/>';
    pins = [[40, 115], [280, 115]];
  } else if (type === 'radial') {
    const round = mark === 'disc' || mark === 'dome';
    body = '<path class="wire" d="M130 120V195M190 120V195"/>' + (round ? '<circle class="box" cx="160" cy="80" r="50"/>' : '<rect class="box" x="112" y="30" width="96" height="100" rx="12"/>');
    if (mark === 'stripe') body += '<rect x="184" y="32" width="18" height="96" fill="#dfe6ee"/><text x="193" y="85" text-anchor="middle" style="fill:#000">−</text>';
    if (mark === 'plus') body += '<text x="130" y="60" text-anchor="middle">+</text>';
    if (mark === 'dome') body += '<path class="sym" d="M200 55v50"/>';
    pins = [[130, 190], [190, 190]];
  } else if (type === 'row') {
    const n = names.length, step = Math.min(70, 260 / Math.max(1, n - 1)), x0 = 160 - step * (n - 1) / 2;
    body = '<rect class="box" x="20" y="35" width="280" height="85" rx="12"/>';
    for (let i = 0; i < n; i++) { const x = x0 + i * step; body += `<path class="wire" d="M${x} 120V190"/>`; pins.push([x, 190]); }
  } else if (type === 'to92' || type === 'to220') {
    body = '<path class="wire" d="M115 125V195M160 125V195M205 125V195"/>';
    body += type === 'to92' ? '<path class="box" d="M95 130V80Q95 30 160 30T225 80V130Z"/>'
      : '<rect class="box" x="95" y="8" width="130" height="45"/><circle class="sym" cx="160" cy="28" r="10"/><rect class="box" x="90" y="52" width="140" height="80"/>';
    pins = [[115, 190], [160, 190], [205, 190]];
  } else {
    body = '<rect class="box" x="105" y="25" width="110" height="180"/><path class="sym" d="M145 25a15 15 0 0 0 30 0"/><circle class="fill" cx="120" cy="45" r="4"/>';
    for (let i = 0; i < 8; i++) {
      const left = i < 4, y = 50 + (left ? i : 7 - i) * 42;
      body += `<path class="wire" d="M${left ? 75 : 215} ${y}h30"/>`;
      pins.push([left ? 75 : 245, y]);
    }
  }
  const dip = type === 'dip8';
  const dots = pins.map((p, i) => {
    const left = p[0] < 160;
    const tx = dip ? (left ? p[0] - 10 : p[0] + 10) : p[0];
    const ty = dip ? p[1] + 4 : type === 'axial' ? p[1] + 30 : 218;
    return `<g class="pinhit" data-pin="${i}" tabindex="0"><circle class="dot" cx="${p[0]}" cy="${p[1]}" r="9"/><text x="${tx}" y="${ty}" text-anchor="${dip ? (left ? 'end' : 'start') : 'middle'}">${esc((dip ? (i + 1) + ' ' : '') + names[i])}</text></g>`;
  }).join('');
  return { body: body + dots, pins };
}

/* Ölçüm: m(ad, kademe, kırmızı, siyah, sağlam, kısa, kopuk, adımlar) */
const m = (ad, mode, red, black, ok, short, open, adim) => ({ ad, mode, red, black, ok, short, open, adim });
const P = (ad, acik) => ({ ad, acik });
const capTest = (r, b, val) => [
  m('Kapasite', 'cap', r, b, val, 'OL / Err', '0.000 nF', ['Enerjiyi kes, kondansatörü deşarj et.', 'Doğru sonuç için en az bir bacağı devreden ayır.', 'Kadranı µF kademesine al, probları bacaklara değdir.', 'Okunan değeri etiketle ve toleransla karşılaştır.']),
  m('Kısa devre testi', 'buzz', r, b, 'OL (kısa bip olabilir)', '0.3 Ω  BİİP', 'OL', ['Deşarj ettikten sonra buzzer kademesini seç.', 'Sağlam kondansatör sürekli ötmez; şarj olurken kısa bir bip duyulabilir.', 'Sürekli bip: plakalar kısa devre.', 'Not: kopukluk bu testle anlaşılmaz, kapasite kademesiyle ölç.'])
];
const bjtTest = (pnp) => {
  const p = pnp ? ['Siyah', 'kırmızı'] : ['Kırmızı', 'siyah'];
  const mk = (ad, other, val) => m(ad, 'diode', pnp ? other : 1, pnp ? 1 : other, val, '0.000 V  BİİP', 'OL', ['Enerjiyi kes ve transistörü mümkünse devreden sök.', `Diyot kademesinde ${p[0].toLowerCase()} probu Baz'a (B) sabitle.`, `${p[1][0].toUpperCase() + p[1].slice(1)} probu ${other === 2 ? 'Emitöre (E)' : 'Kolektöre (C)'} değdir: yaklaşık 0,6–0,7 V okunmalı.`, 'Probları yer değiştirince OL görülmeli. C–E arası iki yönde de OL olmalı.']);
  return [mk('B–E eklemi', 2, '0.682 V'), mk('B–C eklemi', 0, '0.674 V'), m('C–E kaçak', 'buzz', 0, 2, 'OL', '0.1 Ω  BİİP', 'OL (B eklemlerini de ölç)', ['Buzzer kademesini seç.', 'C ve E bacaklarına dokun, sonra probları ters çevir.', 'İki yönde de bip olmamalı.'])];
};

const COMPONENTS = [
  { id: 'direnc', ad: 'Direnç', tags: 'resistor ohm renk kodu', gorev: 'Akımı sınırlar ve gerilim böler.', params: ['Değer (Ω) ve tolerans (%1, %5)', 'Güç (1/4 W, 1/2 W, 5 W…)', 'Sıcaklık katsayısı'], sym: SYM.res, pkg: 'axial', mark: 'res',
    pins: [P('1', 'Yönsüz bacak: ters takılabilir.'), P('2', 'Yönsüz bacak: diğer uçla aynıdır.')],
    tests: [m('Direnç değeri', 'ohm', 0, 1, '0.998 kΩ (1 kΩ)', '0.2 Ω', 'OL', ['Enerjiyi kes, mümkünse bir bacağı devreden ayır.', 'Kadranı Ω kademesine al.', 'Probları iki uca değdir; parmaklarınla iki ucu birden tutma.', 'Değer tolerans içinde mi karşılaştır. Dirençler çoğunlukla kopuk arızalanır.'])] },
  { id: 'kond-el', ad: 'Elektrolitik Kondansatör', tags: 'capacitor filtre', gorev: 'Enerji depolar, besleme gerilimini filtreler. Kutupludur.', params: ['Kapasite (µF)', 'Gerilim sınırı (en az %50 pay bırak)', 'ESR ve sıcaklık sınıfı (105 °C)'], sym: SYM.capP, pkg: 'radial', mark: 'stripe',
    pins: [P('+', 'Artı uç (uzun bacak). Daha yüksek gerilime bağlanır.'), P('−', 'Eksi uç: gövdedeki açık renk şeridin tarafı. Ters takılırsa şişebilir veya patlayabilir.')],
    tests: capTest(0, 1, '468 µF (470 µF)') },
  { id: 'kond-ser', ad: 'Seramik Kondansatör', tags: 'capacitor 104 bypass', gorev: 'Yüksek frekans gürültüsünü süzer (bypass/dekuplaj). Yönsüzdür.', params: ['Kod: 104 = 100 nF, 103 = 10 nF', 'Dielektrik: C0G, X7R, Y5V', 'Gerilim sınırı'], sym: SYM.cap, pkg: 'radial', mark: 'disc',
    pins: [P('1', 'Yönsüz uç.'), P('2', 'Yönsüz uç.')], tests: capTest(0, 1, '98.7 nF (104)') },
  { id: 'kond-tan', ad: 'Tantal Kondansatör', tags: 'capacitor tantalum', gorev: 'Küçük boyutta kararlı kapasite sağlar. Kutupludur.', params: ['Kapasite (µF)', 'Gerilim (çalışma geriliminin yaklaşık 2 katını seç)', 'Arızada çoğunlukla kısa devre olur ve yanabilir'], sym: SYM.capP, pkg: 'radial', mark: 'plus',
    pins: [P('+', 'Artı uç: gövdedeki + işaretinin (SMD’de şeridin) tarafı. Elektrolitiğin tersine, SMD tantalda şerit ARTI ucu gösterir.'), P('−', 'Eksi uç.')], tests: capTest(0, 1, '9.8 µF (10 µF)') },
  { id: 'bobin', ad: 'Bobin (Endüktans)', tags: 'inductor coil', gorev: 'Akım değişimine karşı koyar; filtre ve anahtarlamalı regülatörlerde enerji depolar.', params: ['Endüktans (µH, mH)', 'Doyum akımı', 'DC direnci (DCR)'], sym: SYM.ind, pkg: 'axial', mark: 'coil',
    pins: [P('1', 'Sargı başı.'), P('2', 'Sargı sonu.')],
    tests: [m('Süreklilik / DCR', 'ohm', 0, 1, '0.8 Ω', '0.0 Ω (sarımlar arası kısa anlaşılamayabilir)', 'OL', ['Enerjiyi kes, bobinin bir ucunu ayır.', 'Ω kademesinde iki uç arasını ölç.', 'Düşük ama sıfırdan büyük değer normaldir; OL kopuk sargıdır.', 'Sarımlar arası kısa devre için LCR metre gerekir.'])] },
  { id: 'diyot', ad: 'Diyot (1N4007)', tags: 'diode dogrultma koruma 1n4148', gorev: 'Akımı yalnızca anottan katoda geçirir: doğrultma ve ters polarite koruması.', params: ['İleri akım (1 A)', 'Ters tepe gerilimi (1000 V)', 'İleri gerilim Vf ≈ 0,6–1,1 V'], sym: SYM.diode, pkg: 'axial', mark: 'band',
    pins: [P('A', 'Anot: akım buradan girer.'), P('K', 'Katot: gövdedeki şerit tarafı.')],
    tests: [m('İleri yön', 'diode', 0, 1, '0.572 V', '0.000 V  BİİP', 'OL', ['Enerjiyi kes, bir bacağı ayır.', 'Diyot kademesini seç.', 'Kırmızı probu anoda, siyahı katoda (şeritli uç) değdir.', 'Sağlam silisyum diyotta 0,5–0,8 V okunur.']),
      m('Ters yön', 'diode', 1, 0, 'OL', '0.000 V  BİİP', 'OL', ['Probları yer değiştir.', 'Sağlam diyot ters yönde OL gösterir.', 'Kopuk diyot iki yönde de OL gösterir; bu yüzden iki yönü de ölç.'])] },
  { id: 'led', ad: 'LED', tags: 'isik', gorev: 'İleri yönde akım geçince ışık verir. Mutlaka akım sınırlayıcı dirençle kullanılır.', params: ['Vf: kırmızı ≈ 2 V, mavi/beyaz ≈ 3 V', 'Tipik akım 5–20 mA', 'Ters gerilime dayanımı düşüktür (≈5 V)'], sym: SYM.led, pkg: 'radial', mark: 'dome',
    pins: [P('A', 'Anot: uzun bacak.'), P('K', 'Katot: kısa bacak ve gövdedeki düz kenar.')],
    tests: [m('İleri yön (hafif yanar)', 'diode', 0, 1, '1.82 V ✨', '0.000 V  BİİP', 'OL', ['Enerjiyi kes.', 'Diyot kademesinde kırmızı anoda, siyah katoda.', 'Kırmızı/yeşil LED hafif yanar. Mavi/beyazda bazı multimetreler OL gösterir; 3 V pil + 330 Ω ile dene.'])] },
  { id: 'zener', ad: 'Zener Diyot', tags: 'referans regulasyon', gorev: 'Ters yönde belirli bir gerilimde iletir; basit gerilim sabitleyicidir.', params: ['Zener gerilimi Vz (ör. 5,1 V)', 'Güç (0,5 W, 1 W)', 'Seri direnç zorunlu'], sym: SYM.zener, pkg: 'axial', mark: 'band',
    pins: [P('A', 'Anot: regülatör devresinde GND’ye.'), P('K', 'Katot (şeritli): seri direnç üzerinden artıya.')],
    tests: [m('İleri yön', 'diode', 0, 1, '0.715 V', '0.000 V  BİİP', 'OL', ['Enerjiyi kes.', 'Diyot kademesinde normal diyot gibi ölç.', 'Bu test zener gerilimini göstermez.']),
      m('Devrede Vz (enerjili)', 'vdc', 1, 0, '5.08 V', '0.00 V', '12.0 V (regülasyon yok)', ['Bu ölçüm enerji verilerek yapılır; seri direncin bağlı olduğundan emin ol.', 'V⎓ kademesini seç.', 'Kırmızı katoda, siyah anoda.', 'Değer Vz civarında olmalı.'])] },
  { id: 'npn', ad: 'Transistör NPN (BC547)', tags: 'bjt anahtar yukseltec 2n2222', gorev: 'Küçük baz akımıyla büyük kolektör akımını anahtarlar veya yükseltir.', params: ['Vce max 45 V, Ic max 100 mA', 'hFE 110–800', 'Bacak dizilimi modele göre değişir: veri sayfasına bak'], sym: SYM.npn, pkg: 'to92',
    pins: [P('C', 'Kolektör: yük buraya bağlanır (düz yüz sana bakarken soldaki).'), P('B', 'Baz: kontrol ucu, seri dirençle sürülür.'), P('E', 'Emitör: NPN’de genellikle GND.')], tests: bjtTest(false) },
  { id: 'pnp', ad: 'Transistör PNP (BC557)', tags: 'bjt anahtar', gorev: 'Baz emitörden düşük gerilime çekilince iletir; artı hattı anahtarlar.', params: ['Vce max −45 V, Ic max −100 mA', 'hFE 110–800', 'Düz yüz karşıdan: C-B-E'], sym: SYM.pnp, pkg: 'to92',
    pins: [P('C', 'Kolektör: yüke gider.'), P('B', 'Baz: GND’ye doğru çekilince iletir.'), P('E', 'Emitör: artı beslemeye bağlanır.')], tests: bjtTest(true) },
  { id: 'mosfet', ad: 'MOSFET N-Kanal (IRFZ44N)', tags: 'fet guc anahtar irlz44n', gorev: 'Gate gerilimiyle yüksek akım anahtarlar (motor, fan, LED şerit).', params: ['Vds max 55 V', 'Rds(on) ≈ 17,5 mΩ (Vgs = 10 V)', '3,3/5 V ile sürmek için lojik seviye tip (IRLZ44N) seç'], sym: SYM.mos, pkg: 'to220',
    pins: [P('G', 'Gate: kontrol ucu; 100 kΩ ile GND’ye çekilir. Statik elektriğe duyarlıdır.'), P('D', 'Drain: yükün eksi tarafı. Metal sırt da Drain’dir.'), P('S', 'Source: GND.')],
    tests: [m('Gövde diyodu', 'diode', 2, 1, '0.512 V', '0.000 V  BİİP', 'OL', ['Enerjiyi kes; G ile S’yi bir an kısa devre ederek gate’i boşalt.', 'Diyot kademesinde kırmızı Source’a, siyah Drain’e.', 'Yaklaşık 0,4–0,7 V okunur.']),
      m('D–S kaçak', 'diode', 1, 2, 'OL', '0.000 V  BİİP', 'OL (gövde diyodunu da ölç)', ['Gate boşken kırmızı Drain’e, siyah Source’a.', 'OL olmalı. Bip sesi MOSFET’in delindiğini gösterir.']),
      m('Gate yalıtımı', 'ohm', 0, 2, 'OL', '12 Ω (gate delik)', 'OL (bu testle anlaşılmaz)', ['Ω kademesinde G–S arasını iki yönde ölç.', 'Sonsuz (OL) görülmeli.'])] },
  { id: 'ne555', ad: 'NE555 Zamanlayıcı', tags: '555 timer osilator', gorev: 'Zamanlama, darbe üretimi ve PWM entegresi.', params: ['Besleme 4,5–16 V', 'Çıkış 200 mA’e kadar', 'f = 1,44 / ((R1 + 2·R2)·C)'], sym: SYM.ic, pkg: 'dip8',
    pins: [P('GND', 'Toprak.'), P('TRIG', 'Vcc/3 altına inince çıkış yükselir.'), P('OUT', 'Çıkış.'), P('RESET', 'Düşükken sıfırlar; kullanılmıyorsa Vcc’ye.'), P('CTRL', 'Eşik ayarı; 10 nF ile GND’ye.'), P('THR', '2·Vcc/3 üstünde çıkış düşer.'), P('DIS', 'Zamanlama kondansatörünü boşaltır.'), P('VCC', 'Artı besleme.')],
    tests: [m('Besleme kısa testi (enerjisiz)', 'ohm', 7, 0, '> 5 kΩ', '0.4 Ω', 'OL (bu testle anlaşılmaz)', ['Enerjiyi kes.', 'Kırmızı pin 8’e, siyah pin 1’e.', 'Sıfıra yakın değer entegrenin veya hattın kısa devre olduğunu gösterir.']),
      m('Çıkış gerilimi (enerjili)', 'vdc', 2, 0, '4.5 V (osilasyonda ortalama, 9 V besleme)', '0.00 V', '0.00 V', ['Enerji ver, V⎓ seç.', 'Kırmızı pin 3’e, siyah pin 1’e.', 'Yavaş osilasyonda değer iniş çıkış yapar.'])] },
  { id: 'lm358', ad: 'LM358 İkili Op-Amp', tags: 'opamp karsilastirici yukseltec', gorev: 'Sinyal yükseltme ve gerilim karşılaştırma.', params: ['Besleme 3–32 V', 'Çıkış en fazla ≈ Vcc − 1,5 V', 'İki bağımsız op-amp'], sym: SYM.opamp, pkg: 'dip8',
    pins: [P('OUT A', 'A çıkışı.'), P('IN− A', 'A eviren giriş.'), P('IN+ A', 'A evirmeyen giriş.'), P('GND', 'Eksi besleme.'), P('IN+ B', 'B evirmeyen giriş.'), P('IN− B', 'B eviren giriş.'), P('OUT B', 'B çıkışı.'), P('VCC', 'Artı besleme.')],
    tests: [m('Besleme (enerjili)', 'vdc', 7, 3, '12.0 V', '0.00 V', '12.0 V (iç kopukluk anlaşılmaz)', ['Enerji ver.', 'Kırmızı pin 8, siyah pin 4.']),
      m('Karşılaştırıcı çıkışı', 'vdc', 0, 3, '10.6 V (IN+ > IN−)', '0.00 V', '0.00 V', ['Pin 2 ve 3 gerilimlerini ölç.', 'IN+ > IN− ise çıkış yüksek, tersiyse 0 V civarı olmalı.', 'Bu kurala uymuyorsa entegreyi değiştir.'])] },
  { id: 'lm7805', ad: 'LM7805 Regülatör', tags: '7805 5v regulator', gorev: 'Girişi sabit +5 V çıkışa düşürür.', params: ['Giriş 7–25 V', 'Akım 1 A’e kadar (soğutucu ile)', 'Isı: (Vin − 5) × I watt'], sym: SYM.reg, pkg: 'to220',
    pins: [P('IN', 'Giriş (yazılı yüz karşıdan, soldaki).'), P('GND', 'Toprak; metal sırt da GND’dir.'), P('OUT', '+5 V çıkış.')],
    tests: [m('Çıkış gerilimi (enerjili)', 'vdc', 2, 1, '5.01 V', '0.02 V', '0.00 V', ['Girişte en az 7 V olduğunu doğrula (IN–GND).', 'Kırmızı OUT, siyah GND.', '4,8–5,2 V normaldir. Probun iki bacağı birden kısa devre etmesine dikkat et.']),
      m('Çıkış–GND kısa (enerjisiz)', 'buzz', 2, 1, 'OL / kΩ', '0.2 Ω  BİİP', 'OL', ['Enerjiyi kes, kondansatörleri deşarj et.', 'Buzzer ile OUT–GND arasını ölç.'])] },
  { id: 'lm317', ad: 'LM317 Ayarlı Regülatör', tags: '317 ayarli guc kaynagi', gorev: 'İki dirençle 1,25–37 V arası ayarlanabilir çıkış verir.', params: ['Vout = 1,25 × (1 + R2/R1)', 'Akım 1,5 A’e kadar', 'Giriş, çıkıştan en az ≈3 V yüksek'], sym: SYM.reg, pkg: 'to220',
    pins: [P('ADJ', 'Ayar ucu (soldaki).'), P('OUT', 'Çıkış; metal sırt da OUT’tur, şasiye değdirme.'), P('IN', 'Giriş.')],
    tests: [m('Referans gerilimi (enerjili)', 'vdc', 1, 0, '1.25 V', '0.00 V', '10.8 V (regülasyon yok)', ['Devre çalışırken V⎓ seç.', 'Kırmızı OUT, siyah ADJ.', 'Sağlam LM317 her ayarda yaklaşık 1,25 V tutar.']),
      m('Giriş–çıkış kısa (enerjisiz)', 'buzz', 2, 1, 'OL', '0.3 Ω  BİİP', 'OL', ['Enerjiyi kes, deşarj et.', 'IN–OUT arasında bip olmamalı.'])] }
];


/* ---- Genişletilmiş ansiklopedi ---- */
Object.assign(SYM, {
  spst: sym('<path d="M5 35H38M38 35L80 16M82 35H115"/><circle cx="38" cy="35" r="3"/><circle cx="82" cy="35" r="3"/>'),
  spdt: sym('<path d="M5 30H38M38 30L80 16M82 14H115M82 46H115"/><circle cx="38" cy="30" r="3"/><circle cx="82" cy="14" r="3"/><circle cx="82" cy="46" r="3"/>'),
  dpdt: sym('<path d="M5 18H38L76 8M80 6H115M80 26H115M5 44H38L76 34M80 34H115M80 54H115M58 13V39"/>'),
  push: sym('<path d="M5 40H40M80 40H115M36 28H84M60 28V8M50 8H70"/><circle cx="40" cy="40" r="3"/><circle cx="80" cy="40" r="3"/>'),
  reed: sym('<ellipse cx="60" cy="30" rx="36" ry="16"/><path d="M5 30H66M115 30H74L48 22"/>'),
  relay: sym('<rect x="12" y="18" width="30" height="24"/><path d="M27 2V18M27 42V58M42 30H62M68 40L104 22M68 40H55M108 20H115M108 45H115"/>'),
  iso: sym('<rect x="22" y="6" width="76" height="48"/><path d="M5 18H38V24M30 24H46L38 36ZM30 36H46M38 36V42H5M52 24l14 6M52 32l14 6M78 18V42M78 26L90 16H115M78 34L90 44H115"/>'),
  bridge: sym('<path d="M60 4L90 30L60 56L30 30ZM5 30H30M90 30H115M54 22h12l-6 10ZM54 32h12"/>'),
  mov: sym('<path d="M5 30H35M85 30H115M35 20H85V40H35ZM35 50L80 10H90"/>'),
  fuse: sym('<path d="M5 30H115"/><rect x="35" y="20" width="50" height="20"/>'),
  ptc: sym('<path d="M5 30H35M85 30H115M35 20H85V40H35ZM35 50H45L80 10"/><text x="90" y="16">+t°</text>'),
  ntc: sym('<path d="M5 30H35M85 30H115M35 20H85V40H35ZM35 50H45L80 10"/><text x="90" y="16">−t°</text>'),
  ldr: sym('<path d="M5 35H35M85 35H115M35 25H85V45H35ZM30 4l14 14M44 18v-7M44 18h-7M48 4l14 14M62 18v-7M62 18h-7"/>'),
  pot: sym('<path d="M5 40H35M85 40H115M35 30H85V50H35ZM60 5V30M54 22l6 8 6-8"/>'),
  enc: sym('<circle cx="60" cy="30" r="22"/><path d="M60 30L74 16M5 12H39M5 30H38M5 48H39"/><text x="88" y="34">A C B</text>'),
  triac: sym('<path d="M60 2V18M42 18H78M42 38H78M60 38V58M44 18L53 38L62 18ZM58 38L67 18L76 38ZM50 38L25 52H10"/>'),
  scr: sym('<path d="M5 30H45M45 15V45L75 30ZM75 15V45M75 30H115M75 38L92 52H108"/>'),
  igbt: sym('<path d="M5 30H42M42 14V46M50 14V46M50 22L78 8V2M50 38L78 52V58M76 51l-11-1M76 51l-5-10"/>'),
  darl: sym('<path d="M5 24H36M36 12V36M36 18L56 6H90M36 30L62 38M62 28V50M62 34L90 12M62 44L90 58"/>'),
  xtal: sym('<path d="M5 30H42M42 14V46M50 16H70V44H50ZM78 14V46M78 30H115"/>'),
  trafo: sym('<path d="M5 8H30a7 7 0 0 1 0 14a7 7 0 0 1 0 14a7 7 0 0 1 0 14H5M115 8H90a7 7 0 0 0 0 14a7 7 0 0 0 0 14a7 7 0 0 0 0 14h25M54 6V54M66 6V54"/>'),
  motor: sym('<circle cx="60" cy="30" r="22"/><path d="M5 30H38M82 30H115"/><text x="54" y="35">M</text>'),
  conn: sym('<path d="M5 30H45M45 20l12 10-12 10M75 20L63 30l12 10M75 30H115"/>')
});
const pn = s => s.split('|').map(x => { const [a, ...b] = x.split(':'); return P(a, b.join(':')); });
/* t(ad, kademe, kırmızı, siyah, sağlam, kısa, kopuk, "adım1|adım2") */
const t = (ad, mode, r, b, okv, sh, op, steps) => m(ad, mode, r, b, okv, sh, op, steps.split('|'));
const BEEP = '0.2 Ω  BİİP';
const X2 = (id, ad, tags, gorev, params, s, pkg, pins, tests, mark) => COMPONENTS.push({ id, ad, tags, gorev, params: params.split('|'), sym: SYM[s], pkg, mark, pins: pn(pins), tests });

X2('spst', 'SPST Anahtar', 'switch anahtar aç kapa', 'Tek kutup, tek konum: kontağı kapatınca devre tamamlanır.', 'Anma akımı ve gerilimi|AC ve DC değerleri farklıdır|Kalıcı veya anlık tip', 'spst', 'row', '1:Giriş ucu; yön yoktur.|2:Çıkış ucu.',
  [t('Kapalı konum', 'buzz', 0, 1, BEEP, BEEP + ' (açıkken de öter: yapışık)', 'OL', 'Anahtarı devreden ayır.|Kapalı konuma getir, iki ucu ölç.'), t('Açık konum', 'buzz', 0, 1, 'OL', BEEP + ' (yapışık kontak)', 'OL (kapalıda da OL ise kopuk)', 'Açık konuma getir.|Bip olmamalı.')]);
X2('spdt', 'SPDT Anahtar', 'switch degistirici toggle', 'Ortak ucu iki çıkıştan birine bağlayan değiştirici anahtar.', 'Anma akımı|ON-ON veya ON-OFF-ON tipi', 'spdt', 'row', '1:Birinci çıkış.|COM:Ortak uç, genellikle ortadadır.|2:İkinci çıkış.',
  [t('1. konum COM–1', 'buzz', 1, 0, BEEP, BEEP + ' (her konumda)', 'OL', 'Siyahı 1’e, kırmızıyı COM’a koy.|Anahtarı 1. konuma al.'), t('2. konum COM–2', 'buzz', 1, 2, BEEP, BEEP + ' (her konumda)', 'OL', 'Anahtarı 2. konuma al.|COM–2 ötmeli, COM–1 OL olmalı.')]);
X2('dpdt', 'DPDT Anahtar', 'switch cift kutup yon degistirme', 'Aynı anda hareket eden iki SPDT anahtar; motor yönü değiştirmede kullanılır.', 'Kutup başına anma akımı|ON-OFF-ON tipinde orta konum boştur', 'dpdt', 'row', '1A:A kutbu birinci uç.|CA:A kutbu ortak.|2A:A kutbu ikinci uç.|1B:B kutbu birinci uç.|CB:B kutbu ortak.|2B:B kutbu ikinci uç.',
  [t('A kutbu CA–1A', 'buzz', 1, 0, BEEP, BEEP + ' (her konumda)', 'OL', '1. konumda CA–1A ölç.|2. konumda OL olduğunu doğrula.'), t('B kutbu CB–2B', 'buzz', 4, 5, BEEP, BEEP + ' (her konumda)', 'OL', '2. konumda CB–2B ölç.|A ile B kutupları arasında hiç bip olmamalı.')]);
X2('buton', 'Tactile / Push Button', 'buton tus push tact', 'Basılı tutulduğunda kontağı kapatan (NO) anlık anahtar.', '4 bacaklı tipte bacaklar ikişer içten bağlıdır|Küçük akımlar içindir', 'push', 'row', 'A1:A tarafı, A2 ile içten bağlı.|A2:A tarafı.|B1:B tarafı, B2 ile içten bağlı.|B2:B tarafı.',
  [t('Basılıyken A–B', 'buzz', 0, 2, BEEP, BEEP + ' (basmadan da öter)', 'OL', 'Önce bip ile içten bağlı bacak çiftlerini bul.|Farklı çiftlerden iki bacağa dokunup butona bas.'), t('Bırakılmışken A–B', 'buzz', 0, 2, 'OL', BEEP, 'OL', 'Butonu bırak.|Bip olmamalı.')]);
X2('limit', 'Limit / Micro Switch', 'limit mikro switch com no nc sinir', 'Mekanik kola veya pime basılınca ortak uç NC’den NO’ya geçer.', 'Anma akımı|Kol tipi|Mekanik ömür', 'spdt', 'row', 'COM:Ortak uç.|NO:Normalde açık; basınca COM’a bağlanır.|NC:Normalde kapalı; basınca COM’dan ayrılır.',
  [t('Serbest: COM–NC', 'buzz', 0, 2, BEEP, BEEP + ' (basınca da öter)', 'OL', 'Enerjiyi kes, bir kabloyu ayır.|Kola basmadan COM–NC ölç.|10 kez bas-çek yap, sonuç hep aynı olmalı.'), t('Basılı: COM–NO', 'buzz', 0, 1, BEEP, BEEP + ' (basmadan da öter)', 'OL', 'Kola bas, COM–NO ölç.|10 kez tekrarla.'), t('Kontak direnci', 'ohm', 0, 2, '0.3 Ω', '0.3 Ω (basınca da aynı)', 'OL', 'Önce probları birbirine değdirip değeri not et.|COM–NC ölç ve prob direncini çıkar.')]);
X2('reed', 'Reed Switch', 'reed manyetik miknatis kapi sensoru', 'Cam tüp içindeki iki yaprak mıknatıs yaklaşınca birleşir.', 'NO veya NC tip|Cam gövde kırılgandır|Küçük akım sınırı', 'reed', 'axial', '1:Yönsüz uç.|2:Yönsüz uç.',
  [t('Mıknatıs yakında', 'buzz', 0, 1, BEEP, BEEP + ' (mıknatıssız da öter)', 'OL', 'Bir ucu ayır.|Mıknatısı yaklaştır (NO tip).'), t('Mıknatıs uzakta', 'buzz', 0, 1, 'OL', BEEP, 'OL', 'Mıknatısı uzaklaştır.|Bip kesilmeli.')]);
X2('role', 'Elektromekanik Röle', 'role relay bobin kontak', 'Bobin enerjilenince mıknatıslanıp kontakları değiştirir; kontrol ve yük tarafı yalıtılır.', 'Bobin gerilimi|Kontak akımı (AC/DC)|Bobin direnci', 'relay', 'row', 'A1:Bobin ucu.|A2:Bobin ucu.|COM:Ortak kontak.|NO:Normalde açık.|NC:Normalde kapalı.',
  [t('Bobin direnci', 'ohm', 0, 1, '160 Ω', '0.4 Ω', 'OL', 'Röleyi sök.|A1–A2 ölç.|Veri sayfasıyla karşılaştır.'), t('Boşta COM–NC', 'buzz', 2, 4, BEEP, BEEP + ' (enerjide de öter)', 'OL', 'Bobin enerjisizken ölç.'), t('Boşta COM–NO', 'buzz', 2, 3, 'OL', BEEP + ' (yapışık)', 'OL (enerjide de OL ise bozuk)', 'Bobin enerjisizken OL olmalı.|Anma gerilimi verince ötmeli.')]);
X2('ssr', 'SSR (Katı Hal Rölesi)', 'ssr solid state kati hal', 'Optik yalıtımlı elektronik röle; hareketli parçası yoktur. AC ve DC yük tipleri farklıdır.', 'Giriş aralığı (ör. 3–32 V DC)|Yük tipi AC/DC ve akımı|Soğutucu ihtiyacı|Kapalıyken küçük kaçak akım', 'iso', 'row', 'L1:Yük çıkışı.|L2:Yük çıkışı.|+:Kontrol girişi artı.|−:Kontrol girişi eksi.',
  [t('Çıkış, kontrolsüz', 'ohm', 0, 1, 'OL', '0.5 Ω (delinmiş)', 'OL (bu testle anlaşılmaz)', 'Yük ve şebeke bağlantılarını tamamen sök.|Çıkış uçlarını ölç.|Sağlamlığın kesin testi güvenli bir test yüküyle yapılır.'), t('Giriş tarafı', 'diode', 2, 3, 'OL veya sabit bir değer (modele göre)', '0.000 V  BİİP', 'OL (kesin değildir)', 'Kontrol uçlarını ayır.|Kısa devre olmadığını doğrula.')]);
X2('opto', 'Optokuplör (PC817)', 'optokuplor pc817 yalitim', 'Giriş LED’inin ışığı çıkış transistörünü iletime sokar; iki taraf elektriksel olarak ayrıdır.', 'Yalıtım gerilimi|CTR (akım aktarım oranı)|LED akımı 5–20 mA', 'iso', 'row', 'A (1):LED anodu.|K (2):LED katodu.|E (3):Çıkış emitörü.|C (4):Çıkış kolektörü.',
  [t('Giriş LED’i', 'diode', 0, 1, '1.080 V', '0.000 V  BİİP', 'OL', 'Kırmızı pin 1, siyah pin 2.|Ters yönde OL olmalı.'), t('Çıkış, sürülmeden', 'diode', 3, 2, 'OL', '0.000 V  BİİP', 'OL (sürerek dene)', 'Kırmızı pin 4, siyah pin 3.|Sonra girişe 5 V + 1 kΩ verip iletimi doğrula.')]);
X2('kopru', 'Köprü Diyot', 'kopru dogrultucu bridge', 'Dört diyotla AC gerilimi tam dalga DC’ye çevirir.', 'Ortalama akım|Ters tepe gerilimi|Toplam ileri düşüm ≈1–2 V', 'bridge', 'row', '+:DC artı çıkış.|~1:AC giriş.|~2:AC giriş.|−:DC eksi çıkış.',
  [t('− → ~1', 'diode', 3, 1, '0.540 V', '0.000 V  BİİP', 'OL', 'Enerjiyi kes, deşarj et.|Kırmızı −, siyah ~1. Sonra ~2 ile tekrarla.'), t('~1 → +', 'diode', 1, 0, '0.540 V', '0.000 V  BİİP', 'OL', 'Kırmızı ~1, siyah +. Sonra ~2 ile tekrarla.'), t('~1 – ~2', 'diode', 1, 2, 'OL', '0.000 V  BİİP', 'OL (diğer testlerle ayır)', 'İki yönde de OL olmalı.')]);
X2('schottky', 'Schottky Diyot', '1n5819 1n5822 hizli', 'Düşük ileri gerilimli, hızlı diyot; anahtarlamalı kaynaklarda kullanılır.', 'Vf ≈ 0,15–0,45 V|Ters gerilim genellikle düşüktür|Sıcakta kaçak akım artar', 'diode', 'axial', 'A:Anot.|K:Katot (şeritli uç).',
  [t('İleri yön', 'diode', 0, 1, '0.231 V', '0.000 V  BİİP', 'OL', 'Bir bacağı ayır.|Kırmızı anot, siyah katot.'), t('Ters yön', 'diode', 1, 0, 'OL', '0.000 V  BİİP', 'OL', 'Probları çevir.|Küçük kaçak değeri görülebilir.')], 'band');
X2('varistor', 'Varistör (MOV)', 'mov varistor asiri gerilim parafudr', 'Gerilim eşiği aşılınca direnci hızla düşer ve darbeyi söndürür.', 'Varistör gerilimi (ör. 470 V)|Darbe enerjisi (J)|Çap (07D, 14D)', 'mov', 'radial', '1:Yönsüz uç.|2:Yönsüz uç.',
  [t('Direnç', 'ohm', 0, 1, 'OL', '0.6 Ω', 'OL (bu testle anlaşılmaz)', 'Fişi çek, deşarj et.|Bir bacağı ayır.|Yüksek Ω kademesinde ölç.|Eşik gerilimi multimetreyle test edilemez.')], 'disc');
X2('sigorta', 'Sigorta (Cam / SMD)', 'fuse cam smd', 'Aşırı akımda eriyerek devreyi kalıcı olarak keser.', 'Anma akımı|Hızlı (F) veya gecikmeli (T)|Anma gerilimi ve kesme kapasitesi', 'fuse', 'axial', '1:Yönsüz uç.|2:Yönsüz uç.',
  [t('Süreklilik', 'buzz', 0, 1, BEEP, BEEP, 'OL', 'Enerjiyi kes, yuvasından çıkar.|İki ucu ölç.')]);
X2('ptc', 'PTC Sigorta (Resettable)', 'ptc polyfuse resetlenebilir', 'Aşırı akımda ısınıp direncini yükseltir; soğuyunca geri döner.', 'Tutma akımı ve açma akımı|En yüksek gerilim|Soğuk direnç', 'ptc', 'radial', '1:Yönsüz uç.|2:Yönsüz uç.',
  [t('Soğuk direnç', 'ohm', 0, 1, '0.4 Ω', '0.0 Ω', 'OL', 'Gücü kes, birkaç dakika soğumasını bekle.|Direnci ölç.|Açmadan sonra değer bir süre yüksek kalabilir.')], 'disc');
X2('pot', 'Potansiyometre / Trimpot', 'potansiyometre trimpot ayar', 'Orta ucu direnç izi üzerinde gezdirerek ayarlanabilir gerilim bölücü oluşturur.', 'Toplam direnç|Lineer (B) veya logaritmik (A)|Güç sınırı', 'pot', 'row', '1:İzin bir ucu.|2:Orta uç (sürgü).|3:İzin diğer ucu.',
  [t('Toplam direnç', 'ohm', 0, 2, '9.87 kΩ (10 kΩ)', '0.3 Ω', 'OL', 'Gücü kes.|Dış bacakları ölç.'), t('Sürgü taraması', 'ohm', 1, 0, 'Çevirdikçe 0 → 9.87 kΩ düzgün', '0.3 Ω (değişmiyor)', 'OL / sıçrıyor', 'Orta ve dış bacağı ölç.|Mili yavaşça çevir.')]);
X2('enkoder', 'Döner Enkoder', 'encoder enkoder rotary ec11', 'Dönerken iki kontak faz farklı darbe üretir; yön ve adım anlaşılır.', 'Tur başına darbe|Butonlu tip (EC11)|Mekanik veya optik (bu test mekanik içindir)', 'enc', 'row', 'A:A kanalı.|C:Ortak.|B:B kanalı.|S1:Buton ucu.|S2:Buton ucu.',
  [t('A kanalı', 'buzz', 0, 1, 'Çevirdikçe bip / OL', BEEP + ' (sürekli)', 'OL (hiç ötmüyor)', 'Devreden ayır.|A–C ölçerken mili yavaş çevir.'), t('B kanalı', 'buzz', 2, 1, 'Çevirdikçe bip / OL', BEEP + ' (sürekli)', 'OL (hiç ötmüyor)', 'B–C için tekrarla.'), t('Buton', 'buzz', 3, 4, 'Basınca bip', BEEP + ' (basmadan)', 'OL', 'Mile basıp S1–S2 ölç.')]);
X2('ntc', 'NTC Termistör', 'ntc termistor sicaklik', 'Sıcaklık arttıkça direnci düşen sensör; ayrıca yol verme akımını sınırlamada kullanılır.', '25 °C direnci (ör. 10 kΩ)|Beta katsayısı', 'ntc', 'radial', '1:Yönsüz uç.|2:Yönsüz uç.',
  [t('Direnç', 'ohm', 0, 1, '10.2 kΩ (ısıtınca düşer)', '0.3 Ω', 'OL', 'Bir ucu ayır.|Ölç, sonra parmakla ısıtıp değişimi izle.')], 'disc');
X2('ldr', 'LDR (Fotodirenç)', 'ldr isik sensoru fotodirenc', 'Işık arttıkça direnci azalır.', 'Aydınlık ve karanlık direnci|Yavaş tepki|Güç sınırı', 'ldr', 'radial', '1:Yönsüz uç.|2:Yönsüz uç.',
  [t('Aydınlıkta', 'ohm', 0, 1, '8.4 kΩ', '0.3 Ω', 'OL', 'Bir ucu ayır, ışıkta ölç.'), t('Karanlıkta', 'ohm', 0, 1, '650 kΩ', '0.3 Ω', 'OL', 'Üstünü kapat, değer belirgin yükselmeli.')], 'disc');
X2('triyak', 'Triyak (BT136 sınıfı)', 'triac triyak dimmer', 'Gate darbesiyle iki yönde de iletime geçen AC anahtar.', 'Akım ve tepe gerilimi|Gate tetik akımı|Yalıtımsız sırt şebekede olabilir', 'triac', 'to220', 'MT1:Ana uç 1; gate bu uca göre tetiklenir.|MT2:Ana uç 2.|G:Gate.',
  [t('MT1–MT2', 'ohm', 1, 0, 'OL', '0.4 Ω', 'OL (gate testine bak)', 'Fişi çek, sök.|İki yönde ölç.'), t('G–MT1', 'ohm', 2, 0, '85 Ω', '0.0 Ω', 'OL', 'İki yönde benzer, düşük bir değer beklenir.')]);
X2('scr', 'SCR (Tristör)', 'scr tristor bt151', 'Gate darbesiyle tek yönde iletime geçer, akım kesilene kadar açık kalır.', 'Akım ve gerilim|Gate tetik akımı|Tutma akımı', 'scr', 'to220', 'K:Katot.|A:Anot.|G:Gate.',
  [t('A–K', 'ohm', 1, 0, 'OL', '0.4 Ω', 'OL (gate testine bak)', 'Sök ve deşarj et.|İki yönde ölç.'), t('G–K', 'diode', 2, 0, '0.620 V (modele göre düşük Ω)', '0.000 V  BİİP', 'OL', 'Kırmızı G, siyah K.')]);
X2('igbt', 'IGBT', 'igbt inverter induksiyon', 'MOSFET gibi gerilimle sürülür, yüksek akımı BJT gibi taşır; invertör ve indüksiyon ocaklarında kullanılır.', 'Vces (ör. 600 / 1200 V)|Ic|Dahili diyot her modelde yoktur', 'igbt', 'to220', 'G:Gate.|C:Kolektör (genellikle metal sırt).|E:Emitör.',
  [t('E → C diyodu', 'diode', 2, 1, '0.430 V (diyotlu tipte)', '0.000 V  BİİP', 'OL (diyotsuz tipte normal)', 'DC bara kondansatörlerini boşalt, sök.|G–E’yi birleştirip gate’i boşalt.|Kırmızı E, siyah C.'), t('C → E kaçak', 'diode', 1, 2, 'OL', '0.000 V  BİİP', 'OL', 'Gate boşken OL olmalı.'), t('Gate yalıtımı', 'ohm', 0, 2, 'OL', '14 Ω', 'OL (bu testle anlaşılmaz)', 'G–E arasını iki yönde ölç.')]);
X2('darlington', 'Darlington (TIP120)', 'darlington tip120 tip122', 'İki transistörün tek gövdede birleşimi; çok yüksek akım kazancı sağlar.', 'hFE genellikle 1000 üstü|B–E eşiği ≈1,2 V|Doyum gerilimi yüksektir, ısınır', 'darl', 'to220', 'B:Baz.|C:Kolektör.|E:Emitör.',
  [t('B → E', 'diode', 0, 2, '1.280 V (iç dirence göre değişir)', '0.000 V  BİİP', 'OL', 'Sök.|Kırmızı B, siyah E.'), t('B → C', 'diode', 0, 1, '0.620 V', '0.000 V  BİİP', 'OL', 'Kırmızı B, siyah C.'), t('C → E', 'diode', 1, 2, 'OL', '0.000 V  BİİP', 'OL', 'OL olmalı; ters yönde dahili diyot okunur.')]);
X2('kristal', 'Kristal Osilatör', 'kristal xtal quartz', 'Mekanik rezonansla kararlı saat frekansı üretir.', 'Frekans|Yük kapasitesi (pF)|Tolerans (ppm)', 'xtal', 'radial', '1:Yönsüz uç.|2:Yönsüz uç.',
  [t('Kaçak testi', 'ohm', 0, 1, 'OL (salınımı kanıtlamaz)', '12 Ω', 'OL (bu testle anlaşılmaz)', 'Bir bacağı ayır.|En yüksek Ω kademesinde ölç.|Frekansı osiloskopla doğrula.')]);
X2('trafo', 'Doğrusal Trafo', 'trafo transformator primer sekonder', 'Manyetik kuplajla AC gerilimi yükseltir veya düşürür ve yalıtım sağlar.', 'Primer / sekonder gerilimi|Güç (VA)|Termik sigorta', 'trafo', 'row', 'P1:Primer (şebeke tarafı).|P2:Primer.|S1:Sekonder.|S2:Sekonder.',
  [t('Primer sargı', 'ohm', 0, 1, '480 Ω', '1.2 Ω (sarım kısası şüphesi)', 'OL', 'Fişi çek.|P1–P2 ölç.'), t('Sekonder sargı', 'ohm', 2, 3, '0.8 Ω', '0.0 Ω (kesin ayırt edilemez)', 'OL', 'S1–S2 ölç.'), t('Primer–sekonder yalıtımı', 'ohm', 0, 2, 'OL', '35 Ω (yalıtım delik)', 'OL', 'En yüksek Ω kademesi.|OL dışında değer tehlikelidir.')]);
X2('dcmotor', 'DC Motor', 'motor fircali', 'Sargıdan geçen akımın manyetik alanı mili döndürür.', 'Anma gerilimi|Boşta ve kilitli akım|Koruma diyodu veya sürücü', 'motor', 'row', '+:Motor ucu (yön kutba bağlı).|−:Motor ucu.',
  [t('Sargı direnci', 'ohm', 0, 1, '4.2 Ω (çevirdikçe az oynar)', '0.1 Ω', 'OL', 'Sürücüden ayır.|Mili yavaşça çevirerek ölç.')]);
X2('step', 'Step Motor (Bipolar)', 'step adim motoru nema', 'Sargıları sırayla enerjileyerek adım adım döner.', 'Faz akımı|Adım açısı (1,8°)|Faz direnci', 'motor', 'row', 'A+:A sargısı.|A−:A sargısı.|B+:B sargısı.|B−:B sargısı.',
  [t('A sargısı', 'ohm', 0, 1, '2.4 Ω', '0.0 Ω', 'OL', 'Sürücü kapalıyken sök.|A+–A− ölç.'), t('B sargısı', 'ohm', 2, 3, '2.4 Ω (A ile eşit)', '0.0 Ω', 'OL', 'B+–B− ölç.'), t('Sargılar arası', 'ohm', 0, 2, 'OL', '3 Ω (yalıtım bozuk)', 'OL', 'İki sargı birbirinden yalıtık olmalı.')]);
X2('konnektor', 'Kablo / Konnektör', 'kablo soket konnektor jumper', 'Devre bölümleri arasında akım ve sinyal taşır.', 'Kesit (mm² / AWG)|Akım sınırı|Pin dizilimi ve kilit', 'conn', 'row', '1A:Birinci tel, giriş.|1B:Birinci tel, çıkış.|2A:Komşu tel.',
  [t('Tel sürekliliği', 'buzz', 0, 1, BEEP, BEEP, 'OL', 'Enerjiyi kes, iki ucu ayır.|Aynı telin iki ucunu ölç.'), t('Komşu tel kısası', 'buzz', 0, 2, 'OL', BEEP, 'OL', 'Komşu teller arasında bip olmamalı.')]);

/* Tipik arıza belirtileri ve kategoriler */
const FAULTS = {
  direnc: 'Kararmış gövde|Devre hiç çalışmaz (kopuk)|Gerilim veya akım değerleri kayar', 'kond-el': 'Şişme veya akma|Besleme dalgalanması, vızıltı|Isınınca veya soğukta açılmama', 'kond-ser': 'Çatlak sonrası hattın kısa devre olması|Gürültü ve rastgele sıfırlanma', 'kond-tan': 'Kısa devre ve yanık|Besleme hattının çökmesi', bobin: 'Yanık koku|Regülatör çıkış vermez|İnce vızıltı', diyot: 'Sigorta atması (kısa)|Çıkışta gerilim olmaması (kopuk)', led: 'Yanmama|Titreme|Renk veya parlaklık kaybı', zener: 'Referans gerilimi yanlış|Seri dirençte aşırı ısınma', npn: 'Yük hep açık veya hiç çalışmıyor|Aşırı ısınma', pnp: 'Yük kapanmıyor|Yük hiç çalışmıyor', mosfet: 'Motor veya fan durmuyor|Aşırı ısınma|Sürücü entegrenin de yanması', ne555: 'Osilasyon yok|Çıkış sabit kalıyor|Entegre ısınıyor', lm358: 'Çıkış bir uca yapışık|Eşik tutarsız', lm7805: 'Çıkış yok veya girişe eşit|Aşırı ısınıp kapanma', lm317: 'Ayar çalışmıyor|Çıkış girişe yakın',
  spst: 'Açılıp kapanmama|Temassızlık|Kontakta ısınma', spdt: 'Bir konumda çalışmama|İki çıkışın birden aktif olması', dpdt: 'Tek kutbun çalışmaması|Motor yönünün değişmemesi', buton: 'Basınca algılamama|Takılı kalma|Çift tetikleme', limit: 'Makine sınırda durmuyor|Sürekli sınırda görünme|Aralıklı hata', reed: 'Mıknatısa tepki yok|Yapışık kalma|Kırık cam', role: 'Tık sesi yok|Tık var ama yük çalışmıyor|Kontak yapışması, vızıltı', ssr: 'Yük hep açık (en sık)|Tetiklense de açılmama|Aşırı ısınma', opto: 'Geri besleme kaybı ve yanlış çıkış gerilimi|Sinyalin karşıya geçmemesi', kopru: 'Sigorta hemen atıyor|DC gerilim düşük, uğultu', schottky: 'Regülatör korumaya giriyor|Sıcakta kaçak artışı', varistor: 'Sigorta atması|Çatlak, yanık veya patlak gövde', sigorta: 'Cihaz tamamen ölü|Kararmış cam', ptc: 'USB veya pil hattında gerilim yok|Soğuyunca düzelme', pot: 'Cızırtı|Ayarın sıçraması|Uçlarda tepkisizlik', enkoder: 'Adım atlama|Ters yöne sayma|Buton çalışmıyor', ntc: 'Yanlış sıcaklık okuma|Fan sürekli çalışıyor veya hiç çalışmıyor', ldr: 'Işığa tepki yok|Yanlış eşikte tetikleme', triyak: 'Dimmer kapanmıyor|Yük çalışmıyor|Yarım güç veya titreme', scr: 'Tetiklenmiyor|Sürekli iletimde kalıyor', igbt: 'Sigorta ve köprü diyot birlikte yanar|Invertör aşırı akım hatası', darlington: 'Röle veya motor hep açık|Aşırı ısınma', kristal: 'Mikrodenetleyici çalışmıyor|Saat kayması|Soğukta başlamama', trafo: 'Çıkış yok|Aşırı ısınma ve koku|Yüksek uğultu', dcmotor: 'Dönmüyor veya elle itince dönüyor|Kıvılcım ve güç kaybı', step: 'Titriyor ama dönmüyor|Adım kaçırma', konnektor: 'Oynatınca çalışma|Isınmış veya erimiş pin|Aralıklı hata'
};
const GROUPS = [
  ['Anahtar & Bağlantı', 'spst spdt dpdt buton limit reed konnektor sigorta ptc'],
  ['Pasif & Sensör', 'direnc pot kond-el kond-ser kond-tan bobin trafo varistor ntc ldr kristal'],
  ['Diyot', 'diyot schottky zener kopru led'],
  ['Transistör & Güç', 'npn pnp darlington mosfet igbt triyak scr'],
  ['Röle, Yalıtım & Motor', 'role ssr opto enkoder dcmotor step'],
  ['Entegre & Regülatör', 'ne555 lm358 lm7805 lm317']
].map(([ad, ids]) => [ad, ids.split(' ')]);
COMPONENTS.forEach(c => { c.ariza = FAULTS[c.id].split('|'); });

/* Parça sayfası arayüzü */
const Parts = {
  cur: 'direnc', test: 0, state: 'ok', view: 'info',
  init() {
    $('#partSearch').addEventListener('input', () => this.list());
    this.list(); this.show(this.cur);
  },
  list() {
    const q = trLower($('#partSearch').value);
    $('#partList').innerHTML = GROUPS.map(([ad, ids]) => {
      const hits = ids.map(id => COMPONENTS.find(c => c.id === id)).filter(c => trLower(c.ad + ' ' + c.tags + ' ' + ad).includes(q));
      return hits.length ? `<h3 style="width:100%;margin:.4rem 0 0">${ad}</h3>` + hits.map(c => `<button class="chip ${c.id === this.cur ? 'on' : ''}" data-id="${c.id}">${c.ad}</button>`).join('') : '';
    }).join('') || '<span class="muted">Sonuç yok.</span>';
    $$('#partList .chip').forEach(b => b.onclick = () => this.show(b.dataset.id));
  },
  show(id) {
    this.cur = id; this.test = 0; this.state = 'ok'; this.view = 'info';
    this.list(); this.render();
  },
  render() {
    const c = COMPONENTS.find(x => x.id === this.cur), box = $('#partDetail');
    const tabs = `<div class="seg"><button data-view="info" class="${this.view === 'info' ? 'on' : ''}">Bilgi &amp; Pinout</button><button data-view="meter" class="${this.view === 'meter' ? 'on' : ''}">🔌 Multimetre ile Nasıl Ölçülür?</button></div>`;
    let html = `<div class="card"><h2>${c.ad}</h2>${tabs}`;
    if (this.view === 'info') {
      const pk = drawPackage(c.pkg, c.pins.map(p => p.ad), c.mark);
      html += `<p><b>Görevi:</b> ${c.gorev}</p><h3>Kritik parametreler</h3><ul>${c.params.map(p => `<li>${p}</li>`).join('')}</ul>
        <h3>Sembol</h3>${c.sym}<h3>Pinout</h3><div class="svgbox"><svg viewBox="0 0 320 230" style="max-width:420px;margin:auto">${pk.body}</svg></div>
        <p class="alert" id="pinInfo">Bacağın üzerine gel veya dokun.</p>
        <h3>Tipik arıza belirtileri</h3><ul>${c.ariza.map(a => `<li>${a}</li>`).join('')}</ul>
        <p class="muted">Bacak sırası modele göre değişebilir; veri sayfasından doğrula.</p>`;
    } else {
      const t = c.tests[this.test], pk = drawPackage(c.pkg, c.pins.map(p => p.ad), c.mark);
      const val = t[this.state];
      const probe = (i, color, sx) => {
        const [x, y] = pk.pins[i];
        return `<path d="M${sx} 268C${sx} ${y + 60} ${x} ${y + 60} ${x} ${y}" fill="none" stroke="${color}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="7" fill="${color}" stroke="#fff" stroke-width="2"/>`;
      };
      html += `<div class="seg">${c.tests.map((x, i) => `<button data-test="${i}" class="${i === this.test ? 'on' : ''}">${x.ad}</button>`).join('')}</div>
        <div class="row">${[['ok', '✅ Sağlam'], ['short', '❌ Arızalı: Kısa devre'], ['open', '❌ Arızalı: Kopuk']].map(s => `<button class="btn ${this.state === s[0] ? 'on' : ''}" data-state="${s[0]}">${s[1]}</button>`).join('')}</div>
        <div class="meterwrap"><div>${meterSVG(t.mode, val)}</div><div class="svgbox"><svg viewBox="0 0 320 280" style="max-width:420px;margin:auto">${pk.body}${probe(t.black, '#59647d', 60)}${probe(t.red, '#ff4d6a', 260)}</svg></div></div>
        <p>🔴 <b>Kırmızı (+):</b> ${c.pins[t.red].ad} &nbsp; ⚫ <b>Siyah (−):</b> ${c.pins[t.black].ad}</p>
        <ol>${t.adim.map(a => `<li>${a}</li>`).join('')}</ol>${SAFETY}`;
    }
    box.innerHTML = html + '</div>';
    $$('[data-view]', box).forEach(b => b.onclick = () => { this.view = b.dataset.view; this.render(); });
    $$('[data-test]', box).forEach(b => b.onclick = () => { this.test = +b.dataset.test; this.state = 'ok'; this.render(); });
    $$('[data-state]', box).forEach(b => b.onclick = () => { this.state = b.dataset.state; this.render(); });
    $$('.pinhit', box).forEach(g => {
      const show = () => {
        const info = $('#pinInfo', box); if (!info) return;
        const p = c.pins[+g.dataset.pin];
        info.textContent = p.ad + ': ' + p.acik;
        $$('.pinhit', box).forEach(x => x.classList.toggle('on', x === g));
      };
      g.addEventListener('pointerenter', show); g.addEventListener('click', show); g.addEventListener('focus', show);
    });
  }
};
