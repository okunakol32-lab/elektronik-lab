'use strict';
/* Ölçü Aleti sayfası: hızlı kısayollar + "Ne ölçmek istiyorsun?" */
const G = (id, ad, mode, jacks, sample, adim, not, alias) => ({ id, ad, mode, jacks, sample, adim, not, alias });
const STD = ['COM', 'VΩmA'];
const SHORTCUTS = [
  G('pil', 'Pil / Adaptör Sağlam mı?', 'vdc', STD, '9.32 V', ['Siyah kablo COM’a, kırmızı VΩmA’ya.', 'Kadranı V⎓ (DC gerilim) kademesine al; otomatik değilse beklenen gerilimin üstündeki aralığı seç.', 'Kırmızı probu artıya, siyahı eksiye değdir.', 'Alkalin 1,5 V pil: 1,5 V civarı iyi, 1,3 V altı zayıf. 9 V pil: 7,5 V altı zayıf. Adaptör: etiket değerine yakın olmalı (regülesiz adaptör boşta daha yüksek okuyabilir).', 'Boşta iyi görünen kaynak yük altında çökebilir; cihaz çalışırken de ölç.'], 'Yalnızca DC çıkışı ölç. Adaptörün şebeke (230 V) tarafına dokunma, içini açma.', 'pil adaptör batarya akü gerilim voltaj'),
  G('kablo', 'Kablo / Sigorta Kopuk mu?', 'buzz', STD, '0.3 Ω BİİP', ['Enerjiyi kes; sigortayı yuvasından çıkar, kablonun uçlarını ayır.', 'Buzzer (süreklilik) kademesini seç ve probları birbirine değdirip bipi doğrula.', 'Probları iki uca değdir.', 'Bip: sağlam. OL ve ses yok: kopuk.', 'Temassızlık ara: kabloyu hafifçe oynat, ses kesiliyor mu dinle.'], 'Enerji altında süreklilik ölçme.', 'kablo sigorta kopuk kopukluk süreklilik'),
  G('kisa', 'Kısa Devre Var mı?', 'buzz', STD, 'OL', ['Enerjiyi kes ve büyük kondansatörleri bir direnç üzerinden deşarj et.', 'Buzzer kademesini seç.', 'Siyah probu GND’ye, kırmızıyı besleme (+) hattına değdir.', 'Sürekli bip veya birkaç ohm: kısa devre olabilir. Kısa bir bip sonra OL: kondansatör şarj oluyor, normal.', 'Kısa varsa parçaları tek tek ayırarak kaybolduğu noktayı bul.'], 'Motor, bobin ve trafo sargıları normalde de çok düşük direnç gösterir.', 'kısa devre'),
  G('diyot', 'Diyot / LED Yönü', 'diode', STD, '0.572 V', ['Enerjiyi kes; mümkünse parçanın bir bacağını ayır.', 'Diyot (->|-) kademesini seç.', 'Probları bacaklara değdir; değer görünmüyorsa yer değiştir.', 'Değer okunan yönde KIRMIZI probdaki bacak anot, siyahtaki katottur.', 'Diyot ≈0,5–0,8 V, LED ≈1,6–3 V (hafif yanar; mavi/beyazda OL görülebilir). İki yönde bip: kısa; iki yönde OL: kopuk olabilir.'], 'LED’i bu kademe dışında doğrudan pile bağlama; seri direnç kullan.', 'diyot led yön yönü anot katot polarite'),
  G('kond', 'Kondansatör Sağlam mı?', 'cap', STD, '468.0 µF', ['Enerjiyi kes ve kondansatörü MUTLAKA deşarj et (ör. 1 kΩ / 2 W dirençle).', 'Bir bacağını devreden ayır.', 'µF (kapasite) kademesini seç; kutupluysa kırmızı artıya, siyah eksiye.', 'Okunan değeri etiketle ve toleransla karşılaştır (elektrolitikte genellikle ±%20).', 'Çok düşük değer, OL veya kısa: değiştir. Şişmişse ölçmeden değiştir.'], 'Yüksek gerilimli (güç kaynağı giriş) kondansatörleri tehlikelidir; yetkin değilsen dokunma.', 'kondansatör kapasitör kapasite'),
  G('mosfet', 'MOSFET Testi', 'diode', STD, '0.512 V', ['N-kanal MOSFET’i devreden sök. Yazılı yüz karşıdan tipik TO-220 dizilimi: G – D – S (veri sayfasından doğrula).', 'Diyot kademesini seç; G ile S’yi bir an birleştirip gate’i boşalt.', 'Kırmızı S, siyah D: ≈0,4–0,7 V (gövde diyodu).', 'Kırmızı D, siyah S: OL olmalı.', 'Kırmızı probu bir an G’ye (siyah S’de) değdir, sonra D–S’yi tekrar ölç: düşük değer görülürse gate çalışıyor. Bazı multimetrelerin gerilimi buna yetmez.'], 'Statik elektriğe duyarlıdır; metal bir yere dokunup yükünü boşalt. P-kanalda problar ters olur.', 'mosfet fet')
];
/* Kısayol çipinde olmayan ama sık sorulan yerleşik rehberler */
const EXTRA = [
  G('direnc', 'Direnç Ölçümü', 'ohm', STD, '0.998 kΩ', ['Enerjiyi kes, mümkünse bir bacağı ayır.', 'Ω kademesini seç.', 'Probları iki uca değdir; iki ucu parmaklarınla birlikte tutma.', 'Değeri renk koduyla karşılaştır; OL kopuk demektir.'], 'Enerji altında direnç ölçme.', 'direnç ohm'),
  G('akim', 'Akım Ölçümü', 'adc', ['COM', '10A'], '0.15 A', ['Enerjiyi kes. Siyah COM’a, kırmızı 10A yuvasına.', 'Kadranı A⎓ kademesine al.', 'Hattı aç ve multimetreyi SERİ bağla.', 'Enerji ver, oku, enerjiyi kes; kırmızı kabloyu hemen VΩmA’ya geri tak.', 'mA yuvasına yalnızca akımın yuva sınırının altında olduğundan eminsen geç.'], 'Akım kademesinde probları asla pile veya prize paralel değdirme: kısa devre olur. 10A yuvasının süre sınırı için kullanım kılavuzuna bak.', 'akım amper')
];

/* ---- "Ne Ölçeceksin?" sihirbazı ---- */
const T = (id, ikon, ad, mode, jacks, sample, modAd, modAciklama, enerji, nere, sonuc, uyari) => ({ id, ikon, ad, mode, jacks, sample, modAd, modAciklama, enerji, nere, sonuc, uyari });
const POWER = { on: ['⚡ Enerjili', 'on'], off: ['🔌 Kesinlikle Enerjisiz', 'off'], dis: ['🪫 Önce Deşarj Et', 'dis'] };
const TOPICS = [
  T('pil', '🔋', 'Pil / Adaptör / Güç Kaynağı', 'vdc', STD, '9.32 V', 'V⎓ DC Voltaj', 'Kadranı düz çizgili V işaretine getir. Rakamlı kademe varsa ölçeceğin gerilimden büyük olanı seç (9 V pil için 20).', ['on'],
    'Siyahı eksiye (−), kırmızıyı artıya (+) değdir. Yuvarlak adaptör fişinde genellikle iç uç artı, dış kovan eksidir (etiketten doğrula). İki probu birbirine değdirme.',
    [['ok', 'Etiket değerine yakın', '1,5 V pil ≈1,5 V · 9 V pil ≈9 V · 12 V adaptör ≈12 V (regülesiz adaptör boşta daha yüksek okuyabilir)'], ['bad', 'Belirgin düşük', '1,5 V pil 1,3 V altı, 9 V pil 7,5 V altı: zayıf'], ['bad', '0.00', 'Bitik, arızalı veya problar temas etmiyor'], ['warn', 'Eksi (−) işaretli', 'Arıza değil: problar ters']],
    'Adaptörün yalnızca çıkış ucunu ölç. Çıkışında AC yazan adaptör için V~ kademesi gerekir.'),
  T('priz', '⚠️', 'Ev Prizi / Şebeke Elektriği', 'vac', STD, '230 V', 'V~ AC Voltaj', 'Dalgalı çizgili V. Rakamlı kademe varsa 600 veya 750 V. Ω, bip, diyot veya akım kademesinde prize ASLA dokunma.', ['on'],
    'Önce kadranı ve yuvaları kontrol et. Probları yalnızca yalıtımlı kısımdan, parmak korumalarının gerisinden tut ve iki deliğe sok. Metal uçlara dokunma, uçları birbirine değdirme.',
    [['ok', '≈ 220–240', 'Şebeke gerilimi var'], ['warn', '≈ 0', 'Enerji yok, temas yok veya ölçü aleti arızalı. Güvenli olduğu anlamına GELMEZ.'], ['bad', 'Belirgin düşük / yüksek', '200 altı veya 250 üstü sürekli okunuyorsa elektrikçi çağır']],
    'Ölümcül elektrik çarpması riski! Eğitimin yoksa ölçme, elektrikçi çağır. En az CAT III 600 V etiketli sağlam multimetre ve prob kullan; ıslak elle veya ıslak zeminde ölçme. Pano ve cihaz içi açma.'),
  T('kablo', '〰️', 'Kablo / Sigorta / Kart Yolu (Kopuk mu?)', 'buzz', STD, '0.3 Ω', '))) Süreklilik / Bip', 'Zil veya ses dalgası işareti. Bazı aletlerde diyot kademesiyle aynı yerdedir; bir tuşla (SEL) geçilir.', ['off'],
    'Önce iki probu birbirine değdirip bipi duy. Sonra bir probu kablonun/yolun bir ucuna, diğerini öbür ucuna değdir. Sigortayı yuvasından çıkar.',
    [['ok', 'Bip, 0–2 Ω', 'Sağlam: bağlantı var'], ['bad', 'OL, ses yok', 'Kopuk'], ['warn', 'Bip kesilip geliyor', 'Temassızlık veya çatlak']],
    'Enerji altında süreklilik ölçme.'),
  T('direnc', '▭', 'Direnç', 'ohm', STD, '0.998 kΩ', 'Ω Direnç', 'Omega işareti. Rakamlı kademe varsa beklenen değerden büyük olanı seç.', ['off'],
    'Direncin bir bacağını devreden ayır, probları iki bacağa değdir (yön fark etmez). İki ucu parmaklarınla birlikte tutma.',
    [['ok', 'Renk koduna yakın', '1 kΩ %5 direnç: 950–1050 Ω'], ['bad', 'OL', 'Kopuk (yanmış). Kademe küçükse de OL görülür: büyüt'], ['bad', '0.00', 'Kısa devre (0 Ω jumper direnç ise normaldir)']],
    'Devrede ölçersen paralel parçalar değeri düşük gösterebilir.'),
  T('diyot', '->|-', 'Diyot / LED', 'diode', STD, '0.572 V', '->|- Diyot Testi', 'Ok ve çizgi işareti.', ['off'],
    'Kırmızıyı anoda, siyahı katoda (diyotta şeritli uç, LED’de kısa bacak) değdir. Sonra probları ters çevirip tekrar ölç.',
    [['ok', '0.5–0.7 ve ters yönde OL', 'Sağlam silisyum diyot (Schottky ≈0,2–0,4)'], ['ok', '1.6–3.0, hafif ışık', 'Sağlam LED (mavi/beyazda alet yetmeyip OL gösterebilir)'], ['bad', 'İki yönde 0.00 / Bip', 'Kısa devre'], ['bad', 'İki yönde OL', 'Kopuk']],
    'Doğru sonuç için bir bacağı devreden ayır.'),
  T('kond', '┤├', 'Kondansatör', 'cap', STD, '468.0 µF', 'µF / nF Kapasite', 'Kondansatör işareti. Aletinde bu kademe yoksa kapasite ölçemezsin.', ['off', 'dis'],
    'Deşarj et, bir bacağını devreden ayır. Kutupluysa kırmızı artıya, siyah eksiye (gövdede şerit). Değer oturana kadar bekle.',
    [['ok', 'Etikete yakın', 'Elektrolitikte genellikle ±%20 normal'], ['bad', 'Çok düşük', 'Yaşlanmış veya bozuk'], ['bad', 'OL / Err', 'Kısa devre, aşırı büyük değer veya aralık dışı: bip testiyle ayır'], ['bad', 'Şişmiş / akmış gövde', 'Ölçmeden değiştir']],
    'Büyük ve yüksek gerilimli kondansatörler güç kesildikten sonra da çarpar. Bacakları tornavidayla kısa devre ETME; dirençle boşalt.'),
  T('trans', '🔀', 'Transistör / MOSFET', 'diode', STD, '0.682 V', '->|- Diyot Testi', 'Transistör de iç diyotlarından test edilir.', ['off', 'dis'],
    'Parçayı sök, bacak sırasını veri sayfasından bul. NPN: kırmızı Baz’da, siyah sırayla Emitör ve Kolektör’de (PNP’de siyah Baz’da). N-MOSFET: önce G–S’yi birleştir, sonra kırmızı Source’ta, siyah Drain’de.',
    [['ok', 'BJT: B–E ve B–C 0.5–0.8', 'Ters yönde ve C–E arasında OL olmalı'], ['ok', 'N-MOSFET: S→D 0.4–0.7', 'D→S yönünde OL olmalı'], ['bad', '0.00 / Bip', 'C–E veya D–S kısa: delinmiş'], ['bad', 'Beklenen yerde OL', 'Kopuk veya bacak sırası yanlış']],
    'MOSFET statik elektriğe duyarlıdır.'),
  T('bobin', '⚙️', 'Motor / Röle Bobini', 'ohm', STD, '160 Ω', 'Ω Direnç', 'Sargının direncini ölçersin. En küçük uygun kademeyi seç.', ['off'],
    'Bobinin en az bir ucunu devreden ayır (paralel koruma diyodu yanıltmasın). Probları iki bobin ucuna değdir. Önce probları birbirine değdirip aletin kendi direncini not et.',
    [['ok', 'Makul bir Ω değeri', '12 V röle bobini çoğunlukla yüz ile birkaç yüz Ω; küçük DC motor birkaç ile onlarca Ω (veri sayfasına bak)'], ['bad', 'OL', 'Sargı kopuk (motorda mili biraz çevirip tekrar ölç)'], ['warn', '≈ 0', 'Büyük motorda normal olabilir; rölede kısa devre şüphesi']],
    'Şebeke motorunu prize bağlıyken asla ölçme.'),
  T('kisa', '🔎', 'Kartta Kısa Devre Arama', 'buzz', STD, 'OL', '))) Süreklilik / Bip', 'Zil işareti.', ['off', 'dis'],
    'Siyahı şaseye/GND’ye sabitle, kırmızıyı besleme (+) hattına ve şüpheli noktalara sırayla değdir.',
    [['ok', 'OL veya kısa bip sonra OL', 'Kısa yok (kondansatör doluyor)'], ['bad', 'Sürekli bip / ≈0', 'Kısa devre: parçaları tek tek ayırarak bul'], ['warn', 'Onlarca Ω', 'Bobin, motor veya güç entegresi olabilir; sağlam kartla karşılaştır']],
    'Güç kesik ve kondansatörler boş olmalı.'),
  T('akim', 'A', 'Devrenin Çektiği Akım (Amper)', 'adc', ['COM', '10A'], '0.15 A', 'A⎓ DC Akım', 'Düz çizgili A. Küçük mA ölçümü için VΩmA yuvasına ancak akımın yuva sınırının altında olduğundan eminsen geç.', ['off', 'on'],
    'Güç kapalıyken artı hattını bir yerden AÇ. Kırmızıyı kaynak tarafına, siyahı devre tarafına bağla (araya SERİ). Sonra güç ver, oku, gücü kes.',
    [['ok', 'Beklenen akım civarı', 'Devre normal'], ['bad', 'Beklenenden çok yüksek', 'Kısa veya arızalı parça: hemen gücü kes'], ['bad', '0.00', 'Devre açık veya aletin sigortası atmış'], ['warn', 'Eksi (−) işaretli', 'Problar ters, arıza değil']],
    'Akım kademesinde probları pile veya adaptöre paralel değdirme: kısa devre olur. Bu rehber yalnızca düşük gerilimli DC devreler içindir; prizde akım ölçme. Ölçüm bitince kırmızı kabloyu VΩmA’ya geri tak.')
];
const SYMBOLS = [
  ['V⎓', 'DC Voltaj', 'Pil, adaptör ve elektronik kart gerilimi.'],
  ['V~', 'AC Voltaj', 'Priz ve trafo çıkışı gibi yönü sürekli değişen gerilim.'],
  ['Ω', 'Direnç', 'Direnç değeri ölçer; yalnızca enerjisiz devrede.'],
  [')))', 'Süreklilik / Bip', 'İki nokta bağlıysa öter: kısa devre ve kopuk kablo bulur.'],
  ['->|-', 'Diyot Testi', 'Diyot ve LED’in sağlamlığını ve yönünü gösterir.'],
  ['µF / nF', 'Kapasite', 'Deşarj edilmiş kondansatörün değerini ölçer.'],
  ['A⎓ / mA', 'Akım', 'Devrenin çektiği akım; multimetre devreye SERİ bağlanır.'],
  ['COM', 'Ortak yuva', 'Siyah prob HER ZAMAN buraya takılır.'],
  ['OL', 'Açık / aralık dışı', 'Kopuk, temas yok veya değer seçili kademeden büyük.']
];

const Meter = {
  cur: SHORTCUTS[0], isLoading: false,
  initTopics() {
    $('#topicCards').innerHTML = TOPICS.map(t => `<button type="button" class="pick topic ${t.id === 'priz' ? 'danger' : ''}" data-t="${t.id}" aria-pressed="false"><i>${esc(t.ikon)}</i><b>${t.ad}</b></button>`).join('');
    $$('#topicCards .topic').forEach(b => b.onclick = () => this.topic(TOPICS.find(t => t.id === b.dataset.t)));
    $('#symbolList').innerHTML = SYMBOLS.map(([s, ad, a]) => `<div class="symrow"><code>${esc(s)}</code><div><b>${ad}</b><br><span class="muted">${a}</span></div></div>`).join('');
  },
  mark(topicId) {
    $$('#topicCards .topic').forEach(b => { const on = b.dataset.t === topicId; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  },
  topic(t) {
    $('#meterAnswer').innerHTML = '';
    $$('#meterChips .chip').forEach(b => b.classList.remove('on'));
    this.mark(t.id); this.draw(t);
    const black = '⚫ Siyah → <b>COM</b>', red = `🔴 Kırmızı → <b>${t.jacks[1]}</b>`;
    const step = (n, baslik, govde) => `<li><span class="num">${n}</span><div><small>${baslik}</small>${govde}</div></li>`;
    $('#meterSteps').innerHTML = `<h3>${t.ad}</h3>${t.id === 'priz' ? `<div class="danger-box" role="alert"><b>⛔ DİKKAT: ŞEBEKE ELEKTRİĞİ ÖLDÜREBİLİR</b><br>${t.uyari}</div>` : ''}<ol class="steps">
      ${step(1, 'Hangi mod / sembol?', `<p><code>${esc(t.modAd)}</code></p><p>${t.modAciklama}</p>`)}
      ${step(2, 'Problar hangi deliğe?', `<p>${black}<br>${red}</p>`)}
      ${step(3, 'Enerjili mi, enerjisiz mi?', `<p>${t.enerji.map(e => `<span class="pw ${POWER[e][1]}">${POWER[e][0]}</span>`).join(' ')}</p>${t.id === 'akim' ? '<p>Bağlarken enerjisiz, okurken enerjili.</p>' : ''}`)}
      ${step(4, 'Probları nereye değdir?', `<p>${t.nere}</p>`)}
      ${step(5, 'Ekranda ne görürsen?', `<ul class="results">${t.sonuc.map(([c, v, a]) => `<li class="${c}"><b>${c === 'ok' ? '✅' : c === 'bad' ? '❌' : '⚠️'} ${v}</b><span>${a}</span></li>`).join('')}</ul>`)}
    </ol>${t.id === 'priz' ? '' : `<div class="safety">⚠️ ${t.uyari}</div>`}<p class="muted">Ekrandaki değer örnektir.</p>`;
    $('#meterCard').scrollIntoView({ block: 'start', behavior: 'smooth' });
  },
  init() {
    this.initTopics();
    $('#meterChips').innerHTML = SHORTCUTS.map(g => `<button type="button" class="chip" data-g="${g.id}">${g.ad}</button>`).join('');
    $$('#meterChips .chip').forEach(b => b.onclick = () => { $('#meterAnswer').innerHTML = ''; this.show(SHORTCUTS.find(g => g.id === b.dataset.g)); });
    $('#meterForm').addEventListener('submit', e => { e.preventDefault(); this.ask(); });
    this.draw(null);
  },
  draw(g) {
    const mode = g ? g.mode : 'off';
    const pos = { off: ['OFF', -145], vdc: ['V⎓', -105], vac: ['V~', -65], ohm: ['Ω', -25], buzz: [')))', 15], diode: ['->|-', 55], cap: ['µF', 95], adc: ['A⎓', 135] };
    const marks = Object.entries(pos).map(([k, [t, a]]) => { const r = a * Math.PI / 180; return `<text x="${110 + 72 * Math.sin(r)}" y="${166 - 62 * Math.cos(r)}" text-anchor="middle" style="fill:${k === mode ? '#00f0ff' : '#8d9ab3'};font-weight:${k === mode ? 700 : 400}">${esc(t)}</text>`; }).join('');
    const jack = (id, x, color) => { const on = g && g.jacks.includes(id); return `<g class="jack ${on ? 'on' : ''}" data-jack="${id}"><circle cx="${x}" cy="262" r="13" fill="${id === 'COM' ? '#000' : color}" stroke="${on ? '#00e676' : '#667'}" stroke-width="${on ? 4 : 2}"/><text x="${x}" y="240" text-anchor="middle">${id}</text></g>`; };
    $('#meterFace').innerHTML = `<svg viewBox="0 0 220 292" role="img" aria-label="Multimetre"><rect x="4" y="4" width="212" height="284" rx="18" fill="#151e31" stroke="#ff9500" stroke-width="3"/>
      <rect x="18" y="16" width="184" height="58" rx="8" fill="#03231a" stroke="#00e676"/><text x="192" y="53" text-anchor="end" style="fill:#00e676;font:700 22px ui-monospace,monospace">${esc(g ? g.sample : '')}</text>
      ${marks}<circle cx="110" cy="166" r="36" fill="#0b0f19" stroke="#00f0ff" stroke-width="2"/><g transform="rotate(${pos[mode][1]} 110 166)"><path d="M110 166V134" stroke="#ff9500" stroke-width="7" stroke-linecap="round"/></g>
      ${jack('10A', 42, '#7a2a38')}${jack('COM', 110, '#000')}${jack('VΩmA', 178, '#ff4d6a')}</svg>`;
  },
  show(g) {
    this.cur = g;
    this.mark(null);
    $$('#meterChips .chip').forEach(b => b.classList.toggle('on', b.dataset.g === g.id));
    this.draw(g);
    $('#meterSteps').innerHTML = `<h3>${g.ad}</h3><p>Yuvalar: <b>${g.jacks.join(' + ')}</b></p><ol>${g.adim.map(a => `<li>${a}</li>`).join('')}</ol><div class="safety">⚠️ ${g.not}</div><p class="muted">Ekrandaki değer örnektir.</p>`;
  },
  /* Yerleşik rehber yalnızca soru tamamen o konuyla ilgiliyse kullanılır */
  guide(q) {
    const generic = new Set(Cache.tokens('test sağlam bozuk arızalı kopuk var çalışıyor multimetre ölçü aleti değeri olup olmadığı'));
    const words = Cache.tokens(q);
    return [...SHORTCUTS, ...EXTRA].find(g => {
      const alias = new Set(Cache.tokens(g.alias));
      return words.some(w => alias.has(w)) && words.every(w => alias.has(w) || generic.has(w));
    }) || null;
  },
  async ask(force) {
    const q = $('#meterQ').value.trim(), out = $('#meterAnswer');
    if (!q || this.isLoading) return;
    const answer = (info, html, redo) => {
      out.innerHTML = `<div class="msg model">${html}</div>`;
      addBadge(out.firstElementChild, info, redo);
    };
    const again = () => { $('#meterQ').value = q; this.ask(true); };
    const prompt = q + '\n\n(Soru ölçü aleti sayfasından geliyor: kademe, prob yuvaları, adımlar ve beklenen değeri kısa yaz.)';
    // 1) hafıza  2) yerleşik rehber  3) API
    if (!force) {
      const hit = Cache.find('', q);
      if (hit) return answer({ source: 'cache', savedQ: hit.q }, md(hit.a), again);
      const g = this.guide(q);
      if (g) { this.show(g); return answer({ source: 'guide' }, `“${esc(g.ad)}” rehberini aşağıda açtım.`, again); }
    }
    this.isLoading = true; $('#meterForm button').disabled = true;
    out.innerHTML = '<div class="msg model">Düşünüyorum…</div>';
    try {
      const r = await askAI({ q, force, contents: [{ role: 'user', parts: [{ text: prompt }] }] });
      answer(r, md(r.text), again);
    } catch (e) {
      out.innerHTML = ''; addMsg(out, 'error', e.message);
    } finally { this.isLoading = false; $('#meterForm button').disabled = false; }
  }
};
