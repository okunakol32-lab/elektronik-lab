'use strict';
/* ---- Mod A: karar ağacı ---- */
const Q = (soru, nasil, evet, hayir) => ({ soru, nasil, evet, hayir });
const X = (ariza, cozum) => ({ ariza, cozum });
const WIZARD = [
  { id: 'enerji', ad: '🔌 Enerji yok / hiç çalışmıyor', tree:
    Q('Kaynağın çıkışında (pil/adaptör) yük bağlı değilken doğru gerilim var mı?', 'V⎓ kademesi; kırmızı +, siyah − uca.',
      Q('Gerilim karttaki giriş klemensinde de görülüyor mu?', 'V⎓; kartın giriş pinlerinde ölç.',
        Q('Sigorta, anahtar ve seri koruma diyodundan SONRA gerilim var mı?', 'V⎓; siyah prob GND’de sabit, kırmızıyla sırayla ilerle.',
          Q('Enerjiyi kesip besleme hattı ile GND arasını ölçünce süreklilik (bip) var mı?', 'Kondansatörleri deşarj et, sonra buzzer.',
            X('Besleme hattında kısa devre', 'Kondansatör, koruma diyodu ve entegreleri tek tek ayırarak kısa devrenin kaybolduğu parçayı bul.'),
            X('Regülatör veya sonrasında kopukluk', 'Regülatör giriş/çıkışını ve soğuk lehimleri kontrol et.')),
          X('Sigorta / anahtar / seri diyot açık devre', 'Enerjisizken süreklilik ölç, arızalı parçayı aynı değerle değiştir. Sigorta tekrar atarsa kısa devre ara.')),
        X('Kablo veya konnektör kopuk', 'Süreklilik testiyle kabloyu oynatarak ölç; soketi ve lehimleri yenile.')),
      X('Güç kaynağı arızalı veya pil bitik', 'Pili/adaptörü değiştir. Adaptörün içini açma.')) },
  { id: 'isinma', ad: '🔥 Bir parça aşırı ısınıyor', tree:
    Q('Yanık kokusu, duman veya şişmiş parça var mı?', 'Enerjiyi hemen kes, gözle kontrol et.',
      X('Hasarlı parça', 'Enerji verme. Parçayı değiştirmeden önce neden yandığını bul: kısa devre, ters polarite, yanlış değer.'),
      Q('Enerjisizken ısınan parçanın çıkışı ile GND arasında bip var mı?', 'Deşarj et; buzzer kademesi.',
        X('Çıkış tarafında kısa devre', 'Çıkıştaki kondansatör, diyot ve entegreleri sırayla ayır.'),
        Q('Isınan parça regülatör mü ve (Vin − Vout) × akım 1 W’tan büyük mü?', 'V⎓ ile giriş/çıkış; akımı seri ampermetreyle veya seri direnç üzerindeki gerilimden bul.',
          X('Normal güç kaybı, soğutma yetersiz', 'Soğutucu ekle, giriş gerilimini düşür veya anahtarlamalı (buck) modül kullan.'),
          Q('Bacak bağlantıları ve kutupları veri sayfasıyla uyumlu mu?', 'Enerjisiz kontrol et.',
            X('Aşırı yük veya iç kaçak', 'Yükü ayırıp dene; ısınma sürüyorsa parçayı değiştir.'),
            X('Yanlış bağlantı', 'Bağlantıyı düzelt; parça zarar görmüş olabilir, test et.'))))) },
  { id: 'led', ad: '💡 LED zayıf veya yanmıyor', tree:
    Q('Besleme gerilimi yük altında beklenen değerde mi?', 'Devre çalışırken V⎓.',
      Q('LED kutbu doğru mu ve diyot testinde hafif yanıyor mu?', 'Enerjisiz; diyot kademesi, kırmızı anoda.',
        Q('Seri direncin değeri doğru mu?', 'Enerjisiz; Ω kademesi.',
          X('Sürücü (transistör/entegre) tam iletmiyor', 'Baz/gate gerilimini ve kolektör-emitör gerilimini ölç.'),
          X('Yanlış veya bozulmuş direnç', 'Doğru değerle değiştir (R = (V − Vf) / I).')),
        X('LED arızalı veya ters takılı', 'Yönünü çevir veya LED’i değiştir; yanma nedeni için dirençten geçen akımı kontrol et.')),
      X('Zayıf pil / yetersiz kaynak', 'Pili değiştir veya daha güçlü kaynak kullan.')) },
  { id: 'reg', ad: '📉 Regülatör çıkışı yanlış', tree:
    Q('Giriş gerilimi çıkıştan en az 2–3 V yüksek mi?', 'V⎓; IN–GND.',
      Q('Orta/referans bağlantısı doğru mu? (7805: GND sürekliliği, LM317: OUT–ADJ = 1,25 V)', 'Buzzer veya V⎓.',
        Q('Yükü ayırınca çıkış düzeliyor mu?', 'Yük kablosunu sök, tekrar ölç.',
          X('Aşırı yük veya yükte kısa devre', 'Yük akımını ölç; regülatör sınırını aşıyorsa güçlü kaynak kullan.'),
          X('Regülatör veya çıkış kondansatörü arızalı', 'Kondansatörü ayırıp ölç; değilse regülatörü değiştir.')),
        X('Bacak sırası veya ayar direnci hatası', 'Veri sayfasından pinout’u kontrol et, R1/R2 değerlerini ölç.')),
      X('Giriş gerilimi yetersiz', 'Doğrultucu, filtre kondansatörü ve koruma diyodunu kontrol et.')) },
  { id: 'kesik', ad: '〰️ Ara sıra çalışıyor / temassızlık', tree:
    Q('Karta veya kabloya hafifçe dokununca davranış değişiyor mu?', 'Yalnızca düşük gerilimli kartlarda, yalıtkan çubukla.',
      X('Soğuk lehim, çatlak yol veya gevşek soket', 'Mat, çatlak veya halka şeklinde iz olan lehimleri yeniden lehimle.'),
      Q('Isındıktan sonra mı bozuluyor?', 'Çalışma süresini gözle.',
        X('Isıl arıza', 'Şüpheli parçaları tek tek soğutarak daralt; ESR’si yükselmiş kondansatörleri kontrol et.'),
        X('Besleme gürültüsü veya boşta kalan giriş', 'Entegrelerin yanına 100 nF ekle; boş girişleri GND/Vcc’ye bağla.'))) },
  { id: 'motor', ad: '⚙️ Motor / fan / röle çalışmıyor', tree:
    Q('Yükün uçlarında çalışması gereken anda gerilim var mı?', 'V⎓; motor/fan/röle uçları.',
      X('Yük arızalı veya mekanik sıkışma', 'Enerjisizken sargı direncini ölç (OL = kopuk), mili elle çevir.'),
      Q('Sürücü transistörün Baz/Gate ucunda kontrol gerilimi var mı?', 'V⎓; B–E veya G–S.',
        X('Sürücü transistör/MOSFET arızalı', 'Söküp diyot kademesinde ölç; koruma diyodunu da kontrol et.'),
        X('Kontrol devresi sinyal üretmiyor', 'Entegre beslemesini ve sensör/eşik gerilimlerini ölç.'))) }
];

/* ---- Mod B: arıza senaryoları ---- */
const base9 = () => D.W(60, 60, 60, 125) + D.battery(60, 130, '9 V') + D.W(60, 135, 60, 220, 460, 220) + D.gnd(260, 220);
const HUNTS = [
  { id: 'karanlik', ad: 'Karanlık LED', hikaye: 'Anahtar kapalı, pil yeni ama LED yanmıyor.',
    draw: () => base9() + D.W(60, 60, 110, 60) + '<path class="sym" d="M110 60h40"/>' + D.T(130, 48, 'S1 (kapalı)') + D.W(150, 60, 220, 60) + D.R(250, 60, false, 'R1', '470') + D.W(280, 60, 400, 60, 400, 120) + D.diode(400, 140, 'd', 'D1', 'LED', 'led') + D.W(400, 160, 400, 220),
    nodes: [['A', 85, 60, 'Pil +'], ['B', 190, 60, 'R1 girişi'], ['C', 340, 60, 'R1 çıkışı / LED anodu'], ['G', 340, 220, 'GND']],
    v: { A: 9, B: 9, C: 0, G: 0 }, els: [{ t: 'W', a: 'A', b: 'B' }, { t: 'D', a: 'C', b: 'G', v: 1.82 }],
    secenek: ['R1 direnci kopuk', 'LED kısa devre', 'Anahtar arızalı', 'Pil bitik'], dogru: 0,
    neden: 'R1’in girişinde 9 V, çıkışında 0 V var ve enerjisizken R1 üzerinde OL okunur: direnç kopuk.' },
  { id: '7805', ad: 'Yanmayan LM7805', hikaye: '12 V adaptör takılı, 5 V çıkış yok.',
    draw: () => D.term(30, 70, '12 V', -20) + D.W(34, 70, 70, 70) + D.diode(90, 70, 'r', 'D1', '') + D.W(110, 70, 184, 70) + D.ic(200, 45, 90, 50, '7805', [['l', 25, 1, 'IN'], ['r', 25, 3, 'OUT'], ['b', 45, 2, 'GND']]) + D.W(306, 70, 440, 70) + D.W(44, 220, 440, 220) + D.term(40, 220, '−') + D.gnd(245, 220) + D.W(245, 111, 245, 220) + D.W(150, 70, 150, 125) + D.C(150, 145, true, 'C1', '330 µF', true) + D.W(150, 165, 150, 220) + D.W(360, 70, 360, 125) + D.C(360, 145, true, 'C2', '100 nF') + D.W(360, 165, 360, 220) + D.R(440, 105, true, 'R1', '1 k') + D.W(440, 70, 440, 75) + D.W(440, 135, 440, 150) + D.diode(440, 170, 'd', 'D2', '', 'led') + D.W(440, 190, 440, 220),
    nodes: [['S', 55, 70, 'Adaptör +'], ['I', 170, 70, '7805 IN'], ['O', 325, 70, '7805 OUT'], ['G', 200, 220, 'GND']],
    v: { S: 12, I: 11.33, O: 0, G: 0, N: 0 }, els: [{ t: 'D', a: 'S', b: 'I', v: 0.572 }, { t: 'C', a: 'I', b: 'G', v: 330e-6 }, { t: 'C', a: 'O', b: 'G', v: 100e-9 }, { t: 'R', a: 'O', b: 'N', v: 1000 }, { t: 'D', a: 'N', b: 'G', v: 1.82 }],
    secenek: ['D1 diyodu kopuk', 'LM7805 arızalı (iç kopukluk)', 'C1 kısa devre', 'LED ters takılı'], dogru: 1,
    neden: 'Girişte 11,3 V var, çıkış 0 V ve çıkışta kısa devre yok (OUT–GND ≠ 0 Ω). Regülatör arızalı.' },
  { id: 'ters', ad: 'Ters Diyot', hikaye: 'Yeni lehimlenen kartta hiçbir şey çalışmıyor.',
    draw: () => base9() + D.W(60, 60, 130, 60) + D.diode(150, 60, 'l', 'D1', '1N4007') + D.W(170, 60, 250, 60) + D.R(280, 60, false, 'R1', '470') + D.W(310, 60, 400, 60, 400, 120) + D.diode(400, 140, 'd', 'D2', 'LED', 'led') + D.W(400, 160, 400, 220),
    nodes: [['A', 95, 60, 'D1 sol ucu (pil +)'], ['B', 210, 60, 'D1 sağ ucu'], ['C', 360, 60, 'LED anodu'], ['G', 340, 220, 'GND']],
    v: { A: 9, B: 0, C: 0, G: 0 }, els: [{ t: 'D', a: 'B', b: 'A', v: 0.572 }, { t: 'R', a: 'B', b: 'C', v: 470 }, { t: 'D', a: 'C', b: 'G', v: 1.82 }],
    secenek: ['R1 kopuk', 'D2 LED arızalı', 'D1 ters takılmış', 'GND hattı kopuk'], dogru: 2,
    neden: 'D1 öncesinde 9 V, sonrasında 0 V. Diyot testi yalnızca kırmızı sağ uçta iken değer gösteriyor: anot yanlış tarafta.' },
  { id: 'kondkisa', ad: 'Kısa Devre Kondansatör', hikaye: '5 V hattı çökmüş, R1 direnci elle tutulamayacak kadar sıcak.',
    draw: () => D.term(60, 60, '5 V') + D.W(64, 60, 120, 60) + D.R(150, 60, false, 'R1', '10 / 5 W') + D.W(180, 60, 400, 60, 400, 70) + D.W(60, 220, 400, 220) + D.term(60, 220, '−') + D.gnd(330, 220) + D.W(280, 60, 280, 120) + D.C(280, 140, true, 'C1', '100 µF', true) + D.W(280, 160, 280, 220) + D.R(400, 100, true, 'R2', '330') + D.W(400, 130, 400, 140) + D.diode(400, 160, 'd', 'D1', 'LED', 'led') + D.W(400, 180, 400, 220),
    nodes: [['A', 90, 60, 'Kaynak +'], ['B', 235, 60, '5 V hattı'], ['N', 400, 135, 'LED anodu'], ['G', 200, 220, 'GND']],
    v: { A: 5, B: 0.02, N: 0.02, G: 0 }, els: [{ t: 'R', a: 'A', b: 'B', v: 10 }, { t: 'W', a: 'B', b: 'G' }, { t: 'R', a: 'B', b: 'N', v: 330 }, { t: 'D', a: 'N', b: 'G', v: 1.82 }],
    secenek: ['R1 değeri yanlış', 'LED kısa devre', 'R2 kopuk', 'C1 kısa devre'], dogru: 3,
    neden: '5 V hattı GND ile kısa (bip). LED, R2 üzerinden bağlı olduğundan tek başına kısa yapamaz; hatta doğrudan bağlı tek parça C1.' },
  { id: 'yuruyen', ad: 'Takılı Kalan Yürüyen Işık', hikaye: 'Yalnızca ilk LED yanıyor, ışık yürümüyor.',
    draw: () => D.W(40, 30, 420, 30) + D.W(40, 260, 420, 260) + D.T(40, 22, '+9 V', 'val', 'start') + D.gnd(250, 260) + D.ic(70, 80, 90, 120, 'NE555', [['r', 60, 3, 'OUT'], ['t', 45, 8, 'VCC'], ['b', 45, 1, 'GND']]) + D.ic(310, 80, 90, 120, '4017', [['l', 60, 14, 'CLK'], ['l', 100, 13, 'INH'], ['r', 30, 3, 'Q0'], ['r', 90, 15, 'RST'], ['t', 45, 16, 'VDD'], ['b', 45, 8, 'VSS']]) + D.W(115, 64, 115, 30) + D.W(355, 64, 355, 30) + D.W(115, 216, 115, 260) + D.W(355, 216, 355, 260) + D.W(176, 140, 294, 140) + D.W(294, 180, 270, 180, 270, 260) + D.W(416, 110, 450, 110) + D.diode(470, 110, 'r', 'D1', '', 'led') + D.W(490, 110, 500, 110, 500, 120) + D.gnd(500, 120) + D.W(416, 170, 440, 170, 440, 260, 420, 260),
    nodes: [['V', 220, 30, '+9 V'], ['O', 195, 140, '555 pin 3'], ['K', 265, 140, '4017 pin 14'], ['I', 270, 215, '4017 pin 13'], ['Q', 440, 110, '4017 pin 3 (Q0)'], ['G', 200, 260, 'GND']],
    v: { V: 9, O: 4.5, K: 0, I: 0, Q: 7.8, G: 0 }, pulse: ['O'], els: [{ t: 'W', a: 'I', b: 'G' }, { t: 'D', a: 'Q', b: 'G', v: 1.82 }],
    secenek: ['NE555 osilasyon yapmıyor', 'Pin 3 – pin 14 arasındaki yol kopuk', 'Pin 13 +9 V’a bağlı', 'LED kısa devre'], dogru: 1,
    neden: '555 çıkışı darbe veriyor (~4,5 V) ama saat pininde 0 V; enerjisiz süreklilik testi OL: yol kopuk.' }
];

const Fault = {
  mode: 'wizard', wiz: null, path: [], node: null,
  hunt: 0, meter: 'vdc', red: null, black: null, next: 'red', power: true, count: 0, answer: null,
  init() {
    $$('#faultSeg button').forEach(b => b.onclick = () => this.setMode(b.dataset.mode));
    this.setMode('wizard');
  },
  setMode(m) {
    this.mode = m;
    $$('#faultSeg button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
    if (m === 'wizard') this.renderWizard(); else if (m === 'hunt') this.renderHunt(); else Quiz.render($('#faultBody'));
  },
  start(id) { this.wiz = WIZARD.find(w => w.id === id); this.path = []; this.node = this.wiz.tree; this.setMode('wizard'); },
  renderWizard() {
    const box = $('#faultBody');
    if (!this.wiz) {
      box.innerHTML = `<p>Belirtiyi seç, adım adım ölçelim.</p><div class="cards">${WIZARD.map(w => `<button class="pick" data-w="${w.id}"><b>${w.ad}</b></button>`).join('')}</div>${SAFETY}`;
      $$('[data-w]', box).forEach(b => b.onclick = () => this.start(b.dataset.w));
      return;
    }
    const n = this.node;
    const log = this.path.map(p => `<li>${p.soru} <b>${p.cevap ? 'Evet' : 'Hayır'}</b></li>`).join('');
    let html = `<div class="card"><h2>${this.wiz.ad}</h2>`;
    if (n.soru) html += `<p class="muted">Adım ${this.path.length + 1}</p><h3>${n.soru}</h3><p>🔎 <b>Nasıl ölçülür:</b> ${n.nasil}</p><div class="row"><button class="btn primary" data-a="1">✔ Evet</button><button class="btn warn" data-a="0">✖ Hayır</button></div>`;
    else html += `<h3>📋 Rapor: ${n.ariza}</h3><p><b>Öneri:</b> ${n.cozum}</p>`;
    html += `${log ? `<h3>Yapılan kontroller</h3><ol>${log}</ol>` : ''}<div class="row">${this.path.length ? '<button class="btn" id="wBack">← Geri</button>' : ''}<button class="btn" id="wReset">Belirti listesine dön</button>${n.ariza ? '<button class="btn" id="wAsk">🎓 Akıl Hocası’na sor</button>' : ''}</div>${SAFETY}</div>`;
    box.innerHTML = html;
    $$('[data-a]', box).forEach(b => b.onclick = () => {
      const yes = b.dataset.a === '1';
      this.path.push({ node: n, soru: n.soru, cevap: yes });
      this.node = yes ? n.evet : n.hayir; this.renderWizard();
    });
    const back = $('#wBack'); if (back) back.onclick = () => { this.node = this.path.pop().node; this.renderWizard(); };
    $('#wReset').onclick = () => { this.wiz = null; this.renderWizard(); };
    const ask = $('#wAsk');
    if (ask) ask.onclick = () => {
      $('#mentorAsk').value = `Belirti: ${this.wiz.ad}\nKontroller: ${this.path.map(p => p.soru + ' ' + (p.cevap ? 'Evet' : 'Hayır')).join('; ')}\nSonuç: ${n.ariza}. Bunu nasıl doğrularım?`;
      App.go('mentor');
    };
  },
  openHunt(i) {
    this.hunt = i; this.red = this.black = this.answer = null; this.next = 'red'; this.count = 0; this.power = true; this.meter = 'vdc';
    this.setMode('hunt');
  },
  renderHunt() {
    const box = $('#faultBody'), h = HUNTS[this.hunt], done = Store.get('hunt', {});
    const nodes = h.nodes.map(([id, x, y, ad]) => {
      const cls = this.red === id ? 'red' : this.black === id ? 'black' : '';
      return `<g data-n="${id}" tabindex="0" role="button" aria-label="${esc(ad)}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="18" fill="transparent"/><circle class="node ${cls}" cx="${x}" cy="${y}" r="9"/><text x="${id === 'I' && h.id === 'yuruyen' ? x - 18 : x}" y="${id === 'I' && h.id === 'yuruyen' ? y + 4 : y - 14}" text-anchor="middle" class="val">${id}</text></g>`;
    }).join('');
    const res = VMeter.measure(h, this.meter, this.red, this.black, this.power);
    const name = id => { const n = h.nodes.find(x => x[0] === id); return n ? id + ' (' + n[3] + ')' : '—'; };
    box.innerHTML = `<div class="seg">${HUNTS.map((x, i) => `<button data-h="${i}" class="${i === this.hunt ? 'on' : ''}">${done[x.id] ? '✅ ' : ''}${x.ad}</button>`).join('')}</div>
      <div class="card"><h2>${h.ad}</h2><p>${h.hikaye}</p><div class="svgbox"><svg viewBox="0 0 530 285">${h.draw()}${nodes}</svg></div>
      <p class="muted">Düğümlere sırayla dokun: ${this.next === 'red' ? '🔴 kırmızı' : '⚫ siyah'} prob sırada. ${h.nodes.map(n => n[0] + ' = ' + n[3]).join(' · ')}</p></div>
      <div class="card"><div class="meterwrap"><div>${meterSVG(this.meter, res.text)}</div><div>
        <div class="seg">${Object.entries(DIAL).filter(d => d[0] !== 'off').map(([k, v]) => `<button data-m="${k}" class="${k === this.meter ? 'on' : ''}">${esc(v[0])}</button>`).join('')}</div>
        <p>🔴 ${name(this.red)}<br>⚫ ${name(this.black)}</p>
        <div class="row"><button class="btn ${this.power ? 'warn' : 'on'}" id="pw">${this.power ? '⚡ Enerji AÇIK (kes)' : '🔒 Enerji KESİK (ver)'}</button><button class="btn" id="clr">Probları kaldır</button></div>
        <p class="muted">Ölçüm sayısı: ${this.count}${res.danger ? ' · Enerjili devrede bu kademe multimetreye zarar verebilir.' : ''}</p></div></div></div>
      <div class="card"><h3>Teşhisin nedir?</h3>${h.secenek.map((s, i) => `<button class="btn opt ${this.answer === i ? (i === h.dogru ? 'right' : 'wrong') : ''}" data-s="${i}">${s}</button>`).join('')}
      <p class="alert ${this.answer === h.dogru ? 'ok' : 'bad'}">${this.answer === null ? '' : this.answer === h.dogru ? `🎉 Doğru! ${h.neden} (${this.count} ölçüm)` : 'Yanlış teşhis. Birkaç ölçüm daha yap.'}</p></div>${SAFETY}`;
    $$('[data-h]', box).forEach(b => b.onclick = () => this.openHunt(+b.dataset.h));
    $$('[data-m]', box).forEach(b => b.onclick = () => { this.meter = b.dataset.m; this.measureNow(); });
    $$('[data-n]', box).forEach(g => {
      const pick = () => {
        const id = g.dataset.n;
        if (this.next === 'red') { this.red = id; if (this.black === id) this.black = null; this.next = 'black'; }
        else { this.black = id; if (this.red === id) this.red = null; this.next = this.red ? 'red' : 'red'; }
        this.measureNow();
      };
      g.addEventListener('click', pick);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });
    $('#pw').onclick = () => { this.power = !this.power; this.measureNow(); };
    $('#clr').onclick = () => { this.red = this.black = null; this.next = 'red'; this.renderHunt(); };
    $$('[data-s]', box).forEach(b => b.onclick = () => {
      this.answer = +b.dataset.s;
      if (this.answer === h.dogru) { const d = Store.get('hunt', {}); d[h.id] = Math.min(d[h.id] || 999, Math.max(1, this.count)); Store.set('hunt', d); }
      this.renderHunt();
    });
  },
  measureNow() {
    if (this.red && this.black) {
      this.count++;
      if (VMeter.measure(HUNTS[this.hunt], this.meter, this.red, this.black, this.power).beep) VMeter.beep();
    }
    this.renderHunt();
  }
};
