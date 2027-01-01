'use strict';
/* ---- SVG şema çizim fonksiyonları ---- */
const D = {
  svg: (w, h, body, label) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label || 'devre şeması'}">${body}</svg>`,
  W: (...p) => `<polyline class="wire" points="${p.join(' ')}"/>`,
  J: (x, y) => `<circle class="dot" cx="${x}" cy="${y}" r="4"/>`,
  T: (x, y, t, cls = '', a = 'middle') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${a}">${t}</text>`,
  term(x, y, t, dy = -10) { return `<circle class="sym" cx="${x}" cy="${y}" r="4"/>` + this.T(x, y + dy, t); },
  gnd: (x, y) => `<path class="sym" d="M${x} ${y}v8M${x - 12} ${y + 8}h24M${x - 7} ${y + 13}h14M${x - 3} ${y + 18}h6"/>`,
  lbl(x, y, vert, ref, val) {
    return vert ? this.T(x + 16, y - 2, ref, '', 'start') + this.T(x + 16, y + 12, val, 'val', 'start')
      : this.T(x, y - 15, ref) + this.T(x, y + 25, val, 'val');
  },
  g: (x, y, a, body) => `<g transform="translate(${x},${y}) rotate(${a})"><path class="sym" d="${body}"/></g>`,
  R(x, y, vert, ref, val) { return this.g(x, y, vert ? 90 : 0, 'M-30 0H-18M18 0H30M-18-7H18V7H-18Z') + this.lbl(x, y, vert, ref, val); },
  pot(x, y, vert, ref, val) {
    return this.R(x, y, vert, ref, val) + (vert ? `<path class="sym" d="M${x + 10} ${y}H${x + 8}M${x + 14} ${y - 4}l-6 4 6 4"/>` : `<path class="sym" d="M${x} ${y + 10}V${y + 8}M${x - 4} ${y + 14}l4-6 4 6"/>`);
  },
  C(x, y, vert, ref, val, pol) {
    let s = this.g(x, y, vert ? 90 : 0, 'M-20 0H-4M4 0H20M-4-11V11M4-11V11') + this.lbl(x, y, vert, ref, val);
    if (pol) s += vert ? this.T(x - 14, y - 7, '+') : this.T(x - 10, y - 8, '+');
    return s;
  },
  diode(x, y, dir, ref, val, kind) {
    const a = { r: 0, d: 90, l: 180, u: 270 }[dir], vert = dir === 'u' || dir === 'd';
    let s = this.g(x, y, a, 'M-20 0H-8M10 0H20M-8-10V10L10 0ZM10-10V10');
    if (kind === 'led') s += `<path class="sym" d="M${x - 10} ${y - 12}l-9-7M${x - 2} ${y - 14}l-9-7"/>`;
    return s + this.lbl(x, y, vert, ref, val);
  },
  npn(x, y, ref, val) {
    return `<path class="sym" d="M${x - 30} ${y}H${x - 8}M${x - 8} ${y - 14}V${y + 14}M${x - 8} ${y - 6}L${x + 10} ${y - 20}V${y - 30}M${x - 8} ${y + 6}L${x + 10} ${y + 20}V${y + 30}M${x + 9} ${y + 19}l-9-1M${x + 9} ${y + 19}l-4-8"/>` + this.lbl(x + 6, y, true, ref, val);
  },
  mos(x, y, ref, val) {
    return `<path class="sym" d="M${x - 30} ${y}H${x - 10}M${x - 10} ${y - 14}V${y + 14}M${x - 3} ${y - 18}V${y - 8}M${x - 3} ${y - 5}V${y + 5}M${x - 3} ${y + 8}V${y + 18}M${x - 3} ${y - 13}H${x + 10}V${y - 30}M${x - 3} ${y + 13}H${x + 10}V${y + 30}M${x - 3} ${y}H${x + 10}V${y + 13}M${x - 2} ${y}l8-4v8z"/>` + this.lbl(x + 6, y, true, ref, val);
  },
  motor(x, y, t) { return `<circle class="sym" cx="${x}" cy="${y}" r="22"/>` + this.T(x, y + 5, 'M') + this.T(x - 28, y + 4, t, 'val', 'end'); },
  battery(x, y, t) { return `<path class="sym" d="M${x - 16} ${y - 5}H${x + 16}M${x - 8} ${y + 5}H${x + 8}"/>` + this.T(x - 22, y + 4, t, 'val', 'end') + this.T(x + 22, y - 6, '+'); },
  /* pins: [kenar, konum, numara, ad] */
  ic(x, y, w, h, name, pins) {
    let s = `<rect class="box" x="${x}" y="${y}" width="${w}" height="${h}"/>` + this.T(x + w / 2, y + h / 2 + 4, name);
    for (const [side, at, no, nm] of pins) {
      if (side === 'l') s += this.W(x - 16, y + at, x, y + at) + this.T(x + 4, y + at + 3, nm, 'pin', 'start') + this.T(x - 4, y + at - 4, no, 'pin', 'end');
      if (side === 'r') s += this.W(x + w, y + at, x + w + 16, y + at) + this.T(x + w - 4, y + at + 3, nm, 'pin', 'end') + this.T(x + w + 4, y + at - 4, no, 'pin', 'start');
      if (side === 't') s += this.W(x + at, y - 16, x + at, y) + this.T(x + at, y + 13, nm, 'pin') + this.T(x + at + 4, y - 4, no, 'pin', 'start');
      if (side === 'b') s += this.W(x + at, y + h, x + at, y + h + 16) + this.T(x + at, y + h - 6, nm, 'pin') + this.T(x + at + 4, y + h + 12, no, 'pin', 'start');
    }
    return s;
  }
};

const timer555 = (x, y, p) => D.ic(x, y, 100, 180, 'NE555', [['l', 30, 7, 'DIS'], ['l', p.thr, 6, 'THR'], ['l', p.trg, 2, 'TRG'], ['r', 90, 3, 'OUT'], ['t', 30, 8, 'VCC'], ['t', 70, 4, 'RST'], ['b', 30, 1, 'GND'], ['b', 70, 5, 'CTL']]);

const SCHEMATICS = [
{ id: 'yuruyen', ad: 'Yürüyen Işık (NE555 + CD4017)', tags: 'yuruyen isik kayan led chaser 555 4017 animasyon', besleme: '9 V', ozet: 'NE555 darbe üretir, CD4017 her darbede sıradaki LED’i yakar.',
  draw() {
    const { W, J, T, R, C, pot, diode } = D; let s = '';
    s += D.W(40, 30, 600, 30) + D.W(40, 390, 690, 390) + D.T(40, 22, '+9 V', 'val', 'start') + D.gnd(660, 390);
    s += timer555(140, 110, { thr: 80, trg: 120 });
    s += D.ic(380, 80, 100, 260, 'CD4017', [['l', 120, 14, 'CLK'], ['l', 190, 13, 'INH'], ['l', 230, 15, 'RST'], ['r', 30, 3, 'Q0'], ['r', 70, 2, 'Q1'], ['r', 110, 4, 'Q2'], ['r', 150, 7, 'Q3'], ['r', 190, 10, 'Q4'], ['r', 230, 1, 'Q5'], ['r', 250, 5, 'Q6'], ['t', 50, 16, 'VDD'], ['b', 50, 8, 'VSS']]);
    s += D.W(170, 94, 170, 30) + D.W(210, 94, 210, 30) + D.W(430, 64, 430, 30) + D.W(430, 356, 430, 390);
    s += D.W(170, 306, 170, 390) + D.W(210, 306, 210, 320) + D.C(210, 340, true, 'C2', '10 nF') + D.W(210, 360, 210, 390);
    s += D.W(70, 30, 70, 55) + D.R(70, 85, true, 'R1', '1 k') + D.W(70, 115, 70, 145) + D.W(70, 140, 124, 140) + D.pot(70, 175, true, '', '') + D.T(54, 172, 'RV1', '', 'end') + D.T(54, 186, '100 k', 'val', 'end') + D.W(70, 205, 70, 280) + D.W(80, 175, 88, 175, 88, 230) + D.W(70, 230, 124, 230) + D.W(124, 190, 100, 190, 100, 230);
    s += D.C(70, 300, true, 'C1', '4,7 µF', true) + D.W(70, 320, 70, 390);
    s += D.W(256, 200, 364, 200) + D.W(364, 270, 320, 270, 320, 390) + D.W(496, 330, 510, 330, 510, 372, 340, 372, 340, 310, 364, 310);
    [110, 150, 190, 230, 270, 310].forEach((y, i) => {
      s += `<circle cx="570" cy="${y}" r="15" fill="#00e676" opacity="0"><animate attributeName="opacity" values=".75;0;0;0;0;0" calcMode="discrete" dur="1.8s" begin="${i * 0.3}s" repeatCount="indefinite"/></circle>`;
      s += D.W(496, y, 550, y) + D.diode(570, y, 'r', '', '', 'led') + D.T(604, y - 6, 'D' + (i + 1)) + D.W(590, y, 630, y);
      if (i > 0 && i < 5) s += D.J(630, y);
    });
    s += D.W(630, 110, 630, 315) + D.R(630, 345, true, 'R3', '470') + D.W(630, 375, 630, 390);
    s += [[70, 140], [70, 230], [88, 230], [100, 230], [170, 30], [210, 30], [430, 30], [70, 390], [170, 390], [210, 390], [320, 390], [430, 390], [630, 390]].map(p => D.J(...p)).join('');
    return D.svg(720, 420, s, 'Yürüyen ışık şeması');
  },
  bom: [['U1', 'NE555', 1], ['U2', 'CD4017', 1], ['D1–D6', '5 mm LED', 6], ['R1', '1 kΩ 1/4 W', 1], ['RV1', '100 kΩ potansiyometre', 1], ['R3', '470 Ω 1/4 W', 1], ['C1', '4,7 µF / 16 V', 1], ['C2', '10 nF', 1], ['—', 'Breadboard, 9 V pil, jumper', 1]],
  adim: ['Entegreleri breadboard’un orta kanalına, çentikleri aynı yöne gelecek şekilde tak.', 'NE555: pin 1 GND’ye; pin 4 ve 8 +9 V’a; pin 5’i 10 nF ile GND’ye bağla.', 'R1’i +9 V ile pin 7 arasına; RV1’in bir ucunu pin 7’ye, diğer ucunu ve orta ucunu pin 2’ye bağla.', 'Pin 2 ile 6’yı birleştir; 4,7 µF’ın artı ucunu pin 2’ye, eksisini GND’ye tak.', 'CD4017: pin 16 +9 V; pin 8 ve 13 GND; pin 14’ü NE555 pin 3’e bağla.', 'Q0–Q5 (pin 3, 2, 4, 7, 10, 1) çıkışlarına LED anotlarını bağla; katotları birleştirip 470 Ω ile GND’ye götür.', 'Pin 5 (Q6) ile pin 15’i (RESET) bağla; dizi 6 LED’de başa döner.', 'Enerji ver, RV1 ile hızı ayarla.'],
  test: [['NE555 pin 8 – GND', 'V⎓', '≈ 9 V'], ['NE555 pin 3 – GND', 'V⎓', 'Yavaş hızda 0 ile 8 V arası oynar'], ['CD4017 pin 13 – GND', 'Buzzer (enerjisiz)', 'Bip: GND’ye bağlı'], ['CD4017 pin 15 – pin 5', 'Buzzer (enerjisiz)', 'Bip']] },
{ id: 'lm317', ad: 'LM317 Ayarlı Güç Kaynağı', tags: 'lm317 ayarli regulator guc kaynagi adaptor', besleme: '12–24 V DC giriş', ozet: 'Potansiyometreyle yaklaşık 1,25 V’tan (giriş − 3 V)’a kadar çıkış.',
  draw() {
    let s = D.ic(220, 55, 100, 50, 'LM317', [['l', 25, '', 'IN'], ['r', 25, '', 'OUT'], ['b', 50, '', 'ADJ']]);
    s += D.term(40, 80, 'VIN +') + D.W(44, 80, 204, 80) + D.W(336, 80, 576, 80) + D.term(580, 80, 'VOUT +') + D.W(44, 260, 576, 260) + D.term(40, 260, '−') + D.term(580, 260, '−') + D.gnd(220, 260);
    s += D.W(110, 80, 110, 140) + D.C(110, 160, true, 'C1', '100 µF', true) + D.W(110, 180, 110, 260);
    s += D.W(380, 80, 380, 90) + D.R(380, 120, true, 'R1', '240') + D.W(380, 150, 380, 180) + D.W(380, 170, 270, 170, 270, 121) + D.pot(380, 210, true, '', '') + D.T(364, 208, 'RV1', '', 'end') + D.T(364, 222, '5 k', 'val', 'end') + D.W(390, 210, 400, 210, 400, 250, 380, 250) + D.W(380, 240, 380, 260);
    s += D.W(480, 80, 480, 150) + D.C(480, 170, true, 'C2', '10 µF', true) + D.W(480, 190, 480, 260);
    s += D.W(350, 80, 350, 30, 290, 30) + D.diode(270, 30, 'l', '', '') + D.T(270, 14, 'D1 1N4007', 'val') + D.W(250, 30, 180, 30, 180, 80);
    s += [[110, 80], [180, 80], [350, 80], [380, 80], [480, 80], [380, 170], [380, 250], [110, 260], [380, 260], [480, 260], [220, 260]].map(p => D.J(...p)).join('');
    return D.svg(630, 290, s, 'LM317 ayarlı kaynak şeması');
  },
  bom: [['U1', 'LM317T + soğutucu', 1], ['R1', '240 Ω', 1], ['RV1', '5 kΩ potansiyometre', 1], ['C1', '100 µF / 35 V', 1], ['C2', '10 µF / 35 V', 1], ['D1', '1N4007', 1], ['J', 'Klemens', 2]],
  adim: ['Yazılı yüz sana bakarken LM317 bacakları: ADJ, OUT, IN.', 'LM317’yi soğutucuya bağla; metal sırt çıkış gerilimindedir, metal kutuya değdirme.', 'Giriş artısını IN’e, C1’i IN–GND arasına bağla.', 'R1’i OUT–ADJ arasına; RV1’i ADJ–GND arasına bağla (orta ucu alt uca köprüle).', 'C2’yi OUT–GND arasına, D1’in anodunu OUT’a, katodunu IN’e bağla.', 'İlk açılışta yüksüz çalıştır, çıkışı multimetreyle ayarla, sonra yükü bağla.', 'Giriş olarak yalnızca yalıtımlı bir DC adaptör kullan; şebekeye doğrudan bağlama.'],
  test: [['IN – GND', 'V⎓', 'Giriş gerilimi (≥ Vout + 3 V)'], ['OUT – ADJ', 'V⎓', '1,25 V sabit'], ['OUT – GND', 'V⎓', 'Pot ile değişir'], ['IN – OUT (enerjisiz)', 'Buzzer', 'Bip yok']] },
{ id: 'fan', ad: 'Otomatik Fan (Isıya Duyarlı)', tags: 'otomatik fan sicaklik isi ntc lm358 sogutma termostat', besleme: '12 V', ozet: 'NTC ısınınca LM358 karşılaştırıcı MOSFET’i açar ve fan döner.',
  draw() {
    let s = D.W(40, 30, 580, 30) + D.W(40, 310, 580, 310) + D.T(40, 22, '+12 V', 'val', 'start') + D.gnd(300, 310);
    s += D.W(90, 30, 90, 70) + D.R(90, 100, true, 'NTC', '10 k') + '<path class="sym" d="M72 118l34-36h8"/>' + D.W(90, 130, 90, 200) + D.R(90, 230, true, 'R1', '10 k') + D.W(90, 260, 90, 310);
    s += D.W(180, 30, 180, 140) + D.pot(180, 170, true, '', '') + D.T(160, 160, 'RV1', '', 'end') + D.T(160, 174, '10 k', 'val', 'end') + D.W(180, 200, 180, 310);
    s += '<path class="sym" d="M300 130V210L380 170Z"/>' + D.T(328, 174, '358') + D.T(309, 154, '+') + D.T(309, 194, '−') + D.T(296, 145, '3', 'pin', 'end') + D.T(296, 205, '2', 'pin', 'end') + D.T(386, 162, '1', 'pin', 'start');
    s += D.W(330, 145, 330, 30) + D.T(336, 137, '8', 'pin', 'start') + D.W(330, 195, 330, 310) + D.T(336, 210, '4', 'pin', 'start');
    s += D.W(90, 165, 140, 165, 140, 120, 270, 120, 270, 150, 300, 150) + D.W(190, 170, 250, 170, 250, 190, 300, 190);
    s += D.W(380, 170, 390, 170) + D.R(420, 170, false, 'R2', '220') + D.W(450, 170, 470, 170) + D.mos(500, 170, 'Q1', 'IRLZ44N') + D.W(510, 200, 510, 310);
    s += D.W(460, 170, 460, 210) + D.R(460, 240, true, 'R3', '100 k') + D.W(460, 270, 460, 310);
    s += D.W(510, 30, 510, 63) + D.motor(510, 85, 'Fan') + D.W(510, 107, 510, 140) + D.W(510, 45, 580, 45, 580, 65) + D.diode(580, 85, 'u', 'D1', '1N4007') + D.W(580, 105, 580, 125, 510, 125);
    s += [[90, 165], [90, 30], [180, 30], [330, 30], [510, 30], [90, 310], [180, 310], [330, 310], [460, 310], [510, 310], [460, 170], [510, 45], [510, 125]].map(p => D.J(...p)).join('');
    return D.svg(660, 340, s, 'Otomatik fan şeması');
  },
  bom: [['U1', 'LM358', 1], ['NTC', '10 kΩ @25 °C', 1], ['R1', '10 kΩ', 1], ['RV1', '10 kΩ trimpot', 1], ['R2', '220 Ω', 1], ['R3', '100 kΩ', 1], ['Q1', 'IRLZ44N', 1], ['D1', '1N4007', 1], ['M', '12 V fan', 1]],
  adim: ['NTC’yi +12 V ile pin 3 arasına, 10 kΩ’u pin 3 ile GND arasına bağla.', 'Trimpotun uçlarını +12 V ve GND’ye, orta ucunu pin 2’ye bağla.', 'LM358 pin 8’i +12 V’a, pin 4’ü GND’ye bağla.', 'Pin 1’den 220 Ω ile MOSFET Gate’ine git; Gate–GND arasına 100 kΩ koy.', 'Fanın artısını +12 V’a, eksisini Drain’e bağla; Source GND.', 'D1’i fana paralel tak: şeritli uç +12 V tarafında.', 'Trimpotu fan oda sıcaklığında duracak şekilde ayarla; NTC’yi ısıtarak dene.'],
  test: [['Pin 3 – GND', 'V⎓', 'Isınınca yükselir (≈6 V @25 °C)'], ['Pin 2 – GND', 'V⎓', 'Trimpotla ayarlanan eşik'], ['Pin 1 – GND', 'V⎓', 'Soğukta ≈0 V, sıcakta ≈10,5 V'], ['Drain – GND', 'V⎓', 'Fan dönerken ≈0 V']] },
{ id: 'karanlik', ad: 'Karanlıkta Yanan LED (LDR)', tags: 'karanlikta yanan led ldr gece lambasi isik sensoru fotodirenc', besleme: '9 V', ozet: 'Ortam kararınca LDR direnci artar, transistör iletir ve LED yanar.',
  draw() {
    let s = D.W(60, 30, 380, 30) + D.W(60, 290, 380, 290) + D.T(60, 22, '+9 V', 'val', 'start') + D.gnd(220, 290);
    s += D.W(120, 30, 120, 60) + D.pot(120, 90, true, '', '') + D.T(104, 88, 'RV1', '', 'end') + D.T(104, 102, '100 k', 'val', 'end') + D.W(130, 90, 140, 90, 140, 122, 120, 122) + D.W(120, 120, 120, 200) + D.R(120, 230, true, 'LDR', '') + '<path class="sym" d="M80 212l16 10M88 222h8v-8M80 232l16 10M88 242h8v-8"/>' + D.W(120, 260, 120, 290);
    s += D.W(120, 170, 170, 170) + D.R(200, 170, false, 'R2', '1 k') + D.W(230, 170, 270, 170) + D.npn(300, 170, 'Q1', 'BC547') + D.W(310, 200, 310, 290);
    s += D.W(310, 30, 310, 35) + D.R(310, 65, true, 'R3', '330') + D.W(310, 95, 310, 100) + D.diode(310, 120, 'd', 'D1', 'LED', 'led');
    s += [[120, 30], [310, 30], [120, 290], [310, 290], [120, 170], [120, 122], [220, 290]].map(p => D.J(...p)).join('');
    return D.svg(460, 320, s, 'Karanlıkta yanan LED şeması');
  },
  bom: [['Q1', 'BC547', 1], ['LDR', 'GL5528', 1], ['RV1', '100 kΩ trimpot', 1], ['R2', '1 kΩ', 1], ['R3', '330 Ω', 1], ['D1', 'LED', 1], ['—', '9 V pil ve başlığı', 1]],
  adim: ['RV1’i +9 V ile ortak düğüm arasına bağla (orta ucu alt uca köprüle).', 'LDR’yi ortak düğüm ile GND arasına tak.', 'Ortak düğümden 1 kΩ ile BC547 bazına git.', 'Emitörü GND’ye bağla.', '+9 V → 330 Ω → LED anot, LED katot → kolektör.', 'Enerji ver, LDR’yi elinle kapat; RV1 ile eşiği ayarla.', 'Trimpotu sıfıra yakın çevirme; en az birkaç kΩ’da tut.'],
  test: [['Ortak düğüm – GND', 'V⎓', 'Aydınlıkta < 0,5 V; karanlıkta ≈0,7 V'], ['Kolektör – GND', 'V⎓', 'LED yanarken ≈0,1 V'], ['LDR uçları (enerjisiz)', 'Ω', 'Aydınlıkta 5–20 kΩ, karanlıkta > 500 kΩ']] },
{ id: 'pwm', ad: 'PWM Motor Hız Kontrolü', tags: 'pwm motor hiz kontrol 555 mosfet dimmer', besleme: '12 V', ozet: 'NE555’in görev oranı potansiyometreyle değiştirilerek motor hızı ayarlanır (≈140 Hz).',
  draw() {
    let s = D.W(40, 30, 600, 30) + D.W(40, 370, 600, 370) + D.T(40, 22, '+12 V', 'val', 'start') + D.gnd(380, 370);
    s += timer555(220, 100, { thr: 90, trg: 130 });
    s += D.W(250, 84, 250, 30) + D.W(290, 84, 290, 30) + D.W(250, 296, 250, 370) + D.W(290, 296, 290, 310) + D.C(290, 330, true, 'C2', '10 nF') + D.W(290, 350, 290, 370);
    s += D.W(60, 30, 60, 45) + D.R(60, 75, true, 'R1', '1 k') + D.W(60, 105, 60, 130, 204, 130) + D.W(60, 130, 40, 130, 40, 155) + D.diode(40, 175, 'd', 'D1', '4148') + D.W(40, 195, 40, 230, 70, 230);
    s += D.W(130, 130, 130, 155) + D.diode(130, 175, 'u', 'D2', '4148') + D.W(130, 195, 130, 230) + D.pot(100, 230, false, '', '') + D.T(100, 214, 'RV1 100 k', 'val');
    s += D.W(100, 240, 100, 260, 180, 260, 180, 230, 204, 230) + D.W(204, 190, 180, 190, 180, 230) + D.W(100, 260, 100, 290) + D.C(100, 310, true, 'C1', '100 nF') + D.W(100, 330, 100, 370);
    s += D.W(336, 190, 370, 190) + D.R(400, 190, false, 'R2', '100') + D.W(430, 190, 470, 190) + D.mos(500, 190, 'Q1', 'IRLZ44N') + D.W(510, 220, 510, 370) + D.W(450, 190, 450, 230) + D.R(450, 260, true, 'R3', '100 k') + D.W(450, 290, 450, 370);
    s += D.W(510, 30, 510, 73) + D.motor(510, 95, 'Motor') + D.W(510, 117, 510, 160) + D.W(510, 55, 580, 55, 580, 75) + D.diode(580, 95, 'u', 'D3', '1N5819') + D.W(580, 115, 580, 135, 510, 135);
    s += [[60, 130], [130, 130], [180, 230], [100, 260], [60, 30], [250, 30], [290, 30], [510, 30], [100, 370], [250, 370], [290, 370], [450, 370], [510, 370], [450, 190], [510, 55], [510, 135]].map(p => D.J(...p)).join('');
    return D.svg(660, 400, s, 'PWM motor kontrol şeması');
  },
  bom: [['U1', 'NE555', 1], ['D1, D2', '1N4148', 2], ['D3', '1N5819 Schottky (motor akımına uygun seç)', 1], ['RV1', '100 kΩ', 1], ['R1', '1 kΩ', 1], ['R2', '100 Ω', 1], ['R3', '100 kΩ', 1], ['C1', '100 nF', 1], ['C2', '10 nF', 1], ['Q1', 'IRLZ44N', 1], ['—', '100 µF / 25 V (besleme uçlarına)', 1]],
  adim: ['NE555 pin 1 GND; pin 4 ve 8 +12 V; pin 5 → 10 nF → GND.', 'R1’i +12 V ile pin 7 arasına bağla.', 'D1’in anodu pin 7’de, katodu potun bir ucunda; D2’nin katodu pin 7’de, anodu potun diğer ucunda.', 'Potun orta ucunu pin 2 ve 6’ya, oradan 100 nF ile GND’ye bağla.', 'Pin 3 → 100 Ω → Gate; Gate–GND arasına 100 kΩ.', 'Motor +12 V ile Drain arasında; D3 motora paralel, şerit +12 V tarafında.', 'Güç hattını kalın kabloyla kur ve besleme uçlarına 100 µF ekle.'],
  test: [['Pin 3 – GND', 'V⎓', 'Pot ile ≈0,5–11 V arası ortalama'], ['Gate – GND', 'V⎓', 'Pin 3’e yakın'], ['Motor uçları', 'V⎓', 'Pot ile değişir'], ['D3 (enerjisiz)', 'Diyot', '≈0,2–0,4 V / diğer yönde motor sargısı okunabilir']] },
{ id: 'lm386', ad: 'LM386 Ses Amfisi', tags: 'lm386 amfi amplifikator hoparlor ses', besleme: '9 V', ozet: 'Telefon veya mikrofon preamp sinyalini küçük hoparlöre sürer.',
  draw() {
    let s = D.W(240, 30, 520, 30) + D.W(40, 300, 540, 300) + D.T(240, 22, '+9 V', 'val', 'start') + D.gnd(420, 300);
    s += D.term(40, 100, 'Giriş') + D.W(44, 100, 90, 100, 90, 140) + D.pot(90, 170, true, '', '') + D.T(76, 166, 'RV1', '', 'end') + D.T(76, 180, '10 k', 'val', 'end') + D.W(90, 200, 90, 300);
    s += '<path class="sym" d="M240 110V210L340 160Z"/>' + D.T(285, 176, 'LM386') + D.T(249, 134, '−') + D.T(249, 194, '+') + D.T(236, 124, '2', 'pin', 'end') + D.T(236, 204, '3', 'pin', 'end') + D.T(344, 152, '5', 'pin', 'start');
    s += D.W(100, 170, 170, 170, 170, 190, 240, 190) + D.W(240, 130, 210, 130, 210, 300) + D.W(255, 118, 255, 30) + D.T(250, 60, '6', 'pin', 'end') + D.W(265, 198, 265, 300) + D.T(270, 216, '4', 'pin', 'start');
    s += D.W(275, 128, 275, 95, 280, 95) + D.C(300, 95, false, 'C1', '', true) + D.T(300, 120, '10 µF', 'val') + D.W(320, 95, 325, 95, 325, 153) + D.T(270, 112, '1', 'pin', 'end') + D.T(330, 140, '8', 'pin', 'start');
    s += D.W(340, 160, 380, 160) + D.C(400, 160, false, 'C2', '220 µF', true) + D.W(420, 160, 520, 160, 520, 180);
    s += '<path class="sym" d="M512 180h16v30h-16zM528 180l16-12v54l-16-12"/>' + D.T(505, 199, '8 Ω', 'val', 'end') + D.W(520, 210, 520, 300);
    s += D.W(360, 160, 360, 175) + D.R(360, 205, true, 'R1', '10') + D.W(360, 235, 360, 240) + D.C(360, 260, true, 'C3', '47 nF') + D.W(360, 280, 360, 300);
    s += D.W(480, 30, 480, 70) + D.C(480, 90, true, 'C4', '100 µF', true) + D.W(480, 110, 480, 115) + D.gnd(480, 115);
    s += [[255, 30], [480, 30], [360, 160], [90, 300], [210, 300], [265, 300], [360, 300], [420, 300], [520, 300]].map(p => D.J(...p)).join('');
    return D.svg(600, 330, s, 'LM386 amfi şeması');
  },
  bom: [['U1', 'LM386N', 1], ['RV1', '10 kΩ log. pot', 1], ['C1', '10 µF (kazanç ≈200)', 1], ['C2', '220 µF / 16 V', 1], ['C3', '47 nF', 1], ['C4', '100 µF / 16 V', 1], ['R1', '10 Ω', 1], ['LS', '8 Ω hoparlör', 1]],
  adim: ['Pin 6’yı +9 V’a, pin 4 ve pin 2’yi GND’ye bağla.', 'Ses girişini potun bir ucuna, diğer ucunu GND’ye, orta ucu pin 3’e bağla.', 'Pin 5 → 220 µF (artı pin 5’te) → hoparlör → GND.', 'Pin 5 ile GND arasına seri 10 Ω + 47 nF ekle (salınımı önler).', 'Yüksek kazanç için pin 1 (artı) – pin 8 arasına 10 µF tak; kazanç 20 yeterse boş bırak.', '100 µF’ı besleme uçlarına, entegreye yakın yerleştir.'],
  test: [['Pin 6 – GND', 'V⎓', '≈9 V'], ['Pin 5 – GND (sessizken)', 'V⎓', '≈4,5 V (Vcc/2)'], ['Hoparlör (sökülü)', 'Ω', '≈7–8 Ω']] },
{ id: 'kaynak5v', ad: '5 V Sabit Kaynak (LM7805)', tags: 'lm7805 7805 5v sabit kaynak regulator arduino', besleme: '9–12 V DC giriş', ozet: 'Ters polarite korumalı, güç LED’li temel 5 V kaynağı.',
  draw() {
    let s = D.term(30, 70, 'VIN +') + D.W(34, 70, 70, 70) + D.diode(90, 70, 'r', 'D1', '1N4007') + D.W(110, 70, 214, 70);
    s += D.ic(230, 45, 100, 50, 'LM7805', [['l', 25, 1, 'IN'], ['r', 25, 3, 'OUT'], ['b', 50, 2, 'GND']]);
    s += D.W(346, 70, 546, 70) + D.term(550, 70, '+5 V') + D.W(34, 220, 546, 220) + D.term(30, 220, '−') + D.term(550, 220, '−') + D.gnd(220, 220);
    s += D.W(160, 70, 160, 125) + D.C(160, 145, true, 'C1', '330 µF', true) + D.W(160, 165, 160, 220) + D.W(280, 111, 280, 220);
    s += D.W(390, 70, 390, 125) + D.C(390, 145, true, 'C2', '100 nF') + D.W(390, 165, 390, 220);
    s += D.W(470, 70, 470, 75) + D.R(470, 105, true, 'R1', '1 k') + D.W(470, 135, 470, 150) + D.diode(470, 170, 'd', 'D2', 'LED', 'led') + D.W(470, 190, 470, 220);
    s += [[160, 70], [390, 70], [470, 70], [160, 220], [280, 220], [390, 220], [470, 220], [220, 220]].map(p => D.J(...p)).join('');
    return D.svg(600, 250, s, '5 volt kaynak şeması');
  },
  bom: [['U1', 'LM7805 + soğutucu', 1], ['D1', '1N4007', 1], ['C1', '330 µF / 25 V', 1], ['C2', '100 nF', 1], ['R1', '1 kΩ', 1], ['D2', 'LED', 1]],
  adim: ['Giriş artısını D1 anoduna bağla; şeritli ucu 7805 IN’e gider.', 'C1’i IN–GND, C2’yi OUT–GND arasına, bacaklara yakın tak.', '7805 orta bacağını GND’ye bağla.', 'OUT → 1 kΩ → LED → GND güç göstergesi.', 'Yük bağlamadan önce çıkışta 5 V ölç.'],
  test: [['IN – GND', 'V⎓', 'Giriş − ≈0,7 V'], ['OUT – GND', 'V⎓', '4,8–5,2 V'], ['OUT – GND (enerjisiz)', 'Buzzer', 'Sürekli bip yok']] }
];

const Schem = {
  cur: null,
  init() {
    $('#schemSearch').addEventListener('input', () => {
      const hits = this.filter();
      this.list(hits);
      if ($('#schemSearch').value.trim().length > 2 && hits.length === 1) this.open(hits[0].id, false);
    });
    $('#schemSearch').addEventListener('keydown', e => { const h = this.filter(); if (e.key === 'Enter' && h[0]) this.open(h[0].id); });
    this.list(SCHEMATICS); this.open('yuruyen', false);
  },
  filter() {
    const words = trLower($('#schemSearch').value).split(/\s+/).filter(Boolean);
    return SCHEMATICS.filter(s => { const h = trLower(s.ad + ' ' + s.tags); return words.every(w => h.includes(w)); });
  },
  list(items) {
    $('#schemList').innerHTML = items.map(s => `<button class="pick ${s.id === this.cur ? 'on' : ''}" data-id="${s.id}"><b>${s.ad}</b><small>${s.besleme}</small></button>`).join('')
      || '<p class="muted">Kütüphanede yok. <button class="btn" id="askMentor">Akıl Hocası’na sor</button></p>';
    $$('#schemList .pick').forEach(b => b.onclick = () => this.open(b.dataset.id));
    const ask = $('#askMentor');
    if (ask) ask.onclick = () => { $('#mentorAsk').value = $('#schemSearch').value + ' devresinin şemasını, malzeme listesini ve kurulum adımlarını anlat.'; App.go('mentor'); };
  },
  open(id, scroll = true) {
    const s = SCHEMATICS.find(x => x.id === id); if (!s) return;
    this.cur = id;
    $$('#schemList .pick').forEach(b => b.classList.toggle('on', b.dataset.id === id));
    const table = (head, rows) => `<table class="table"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
    $('#schemDetail').innerHTML = `<div class="card"><h2>${s.ad}</h2><p>${s.ozet} <span class="muted">Besleme: ${s.besleme}</span></p><div class="svgbox wide">${s.draw()}</div><p class="muted">Dolu nokta bağlantıdır; noktasız kesişen teller bağlı değildir. Telefonda şemayı yana kaydır.</p></div>
      <div class="card"><h3>Malzeme Listesi (BOM)</h3>${table(['Ref', 'Malzeme', 'Adet'], s.bom)}</div>
      <div class="card"><h3>Kurulum Adımları</h3><ol>${s.adim.map(a => `<li>${a}</li>`).join('')}</ol></div>
      <div class="card"><h3>Multimetre Test Noktaları</h3>${table(['Nokta', 'Kademe', 'Beklenen'], s.test)}${SAFETY}</div>`;
    if (scroll) $('#schemDetail').scrollIntoView({ block: 'start' });
  }
};
