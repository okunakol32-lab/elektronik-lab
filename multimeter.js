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
/* T(id, ikon, ad, mod, yuvalar, örnek, modAd, modAçıklama, enerji, nereye, sonuçlar, uyarı, kontak direnci / yaygın hata, ek) */
const T = (id, ikon, ad, mode, jacks, sample, modAd, modAciklama, enerji, nere, sonuc, uyari, hata, ek = {}) => ({ id, ikon, ad, mode, jacks, sample, modAd, modAciklama, enerji, nere, sonuc, uyari, hata, ...ek });
const POWER = { on: ['⚡ Enerjili', 'on'], off: ['🔌 Kesinlikle Enerjisiz', 'off'], dis: ['🪫 Önce Deşarj Et', 'dis'] };
const ok = (v, a) => ['ok', v, a], bad = (v, a) => ['bad', v, a], warn = (v, a) => ['warn', v, a];
const BIP = '))) Süreklilik / Bip', OHM = 'Ω Direnç', DIY = '->|- Diyot Testi', VDC = 'V⎓ DC Voltaj';
const ZIL = 'Zil işareti. Bazı aletlerde diyot kademesiyle aynı yerdedir; SEL tuşuyla geçilir.';
const CATS = [
  ['guc', 'Güç & Enerji'], ['anahtar', 'Anahtarlar & Bağlantılar'], ['pasif', 'Pasif Elemanlar'], ['yari', 'Yarı İletkenler'], ['ozel', 'Endüstriyel & Özel']
];
const TOPICS = [
  /* ---- Güç & Enerji ---- */
  T('pil', '🔋', 'DC Pil / Adaptör / Güç Kaynağı', 'vdc', STD, '9.32 V', VDC, 'Düz çizgili V. Rakamlı kademe varsa beklenen gerilimden büyük olanı seç.', ['on'],
    'Siyahı eksiye (−), kırmızıyı artıya (+) değdir. Fişli adaptörde genellikle iç uç artıdır; etiketten doğrula.',
    [ok('Etiket değerine yakın', '1,5 V pil ≈1,5 V · 9 V pil ≈9 V · 12 V adaptör ≈12 V'), bad('Belirgin düşük', '1,5 V pil 1,3 V altı, 9 V pil 7,5 V altı zayıf'), bad('0.00', 'Bitik, arızalı veya temas yok'), warn('Eksi (−) işaretli', 'Problar ters')],
    'Adaptörün şebeke tarafını açma. AC çıkışlı adaptör V~ ister.', 'Yaygın hata: yalnızca boşta ölçmek. Zayıf kaynak yük altında çöker; cihaz çalışırken de ölç.', { cat: 'guc' }),
  T('priz', '⚠️', 'Ev Prizi / Şebeke (AC)', 'vac', STD, '230 V', 'V~ AC Voltaj', 'Dalgalı çizgili V; rakamlı kademe varsa 600 veya 750 V.', ['on'],
    'Probları parmak korumalarının gerisinden tut ve iki deliğe sok. Metal uçlara dokunma, uçları birbirine değdirme.',
    [ok('≈ 220–240', 'Şebeke gerilimi var'), warn('≈ 0', 'Enerji yok, temas yok veya alet arızalı. Güvenli olduğu anlamına GELMEZ.'), bad('Sürekli 200 altı / 250 üstü', 'Elektrikçi çağır')],
    'Ölümcül elektrik çarpması riski! Eğitimin yoksa ölçme, elektrikçi çağır. En az CAT III 600 V etiketli multimetre ve prob kullan; ıslak elle ölçme. Pano ve cihaz içi açma.', 'Yaygın hata: kadran Ω veya bip kademesinde ya da kırmızı kablo 10A yuvasındayken prize dokunmak. Ölçmeden önce ikisini de kontrol et.', { cat: 'guc', danger: true }),
  T('trafo', '🧲', 'Doğrusal Trafo (Primer / Sekonder)', 'ohm', STD, '48.0 Ω', OHM, 'Önce enerjisiz sargı testi yap.', ['off', 'dis'],
    'Trafonun fişini çek, uçlarını devreden ayır. Önce primer iki ucunu, sonra sekonder iki ucunu, son olarak primer–sekonder ve sargı–gövde arasını ölç.',
    [ok('Primer: onlarca–binlerce Ω', 'Küçük trafoda yüksek, güçlü trafoda düşüktür'), ok('Sekonder: 0,1 – birkaç Ω', 'Primerden belirgin düşüktür'), ok('Primer–sekonder ve gövde: OL', 'Yalıtım sağlam görünüyor'), bad('Primer OL', 'Sargı veya içindeki termik sigorta kopuk'), bad('Sargılar arası Ω değeri', 'Yalıtım delinmiş: kullanma')],
    'Primer 230 V taşır. Enerjili sekonder ölçümü (V~) yalnızca primer bağlantıları tamamen yalıtılmışsa ve yetkin kişi tarafından yapılır. Multimetre yalıtım dayanımını kanıtlamaz.', 'Yaygın hata: boşta ölçülen sekonder geriliminin etiketten %5–20 yüksek çıkmasını arıza sanmak.', { cat: 'guc', danger: true, ek: [['Sargı direnci', 'ohm', '48.0 Ω'], ['Sekonder gerilimi (V~)', 'vac', '13.4 V']] }),
  T('akim', 'A', 'Devrenin Çektiği Akım (DC Amper)', 'adc', ['COM', '10A'], '0.15 A', 'A⎓ DC Akım', 'Düz çizgili A. mA yuvasına yalnızca akımın sınırın altında olduğundan eminsen geç.', ['off', 'on'],
    'Güç kapalıyken artı hattını AÇ. Kırmızıyı kaynak tarafına, siyahı devre tarafına bağla (araya SERİ). Sonra güç ver, oku, gücü kes.',
    [ok('Beklenen akım civarı', 'Devre normal'), bad('Çok yüksek', 'Kısa veya arızalı parça: gücü hemen kes'), bad('0.00', 'Devre açık veya aletin sigortası atmış'), warn('Eksi (−) işaretli', 'Problar ters')],
    'Probları kaynağa paralel değdirme: kısa devre olur. Yalnızca düşük gerilimli DC için. Ölçüm bitince kırmızı kabloyu VΩmA’ya geri tak.', 'Yaygın hata: kırmızı kabloyu 10A yuvasında unutup sonra gerilim ölçmek.', { cat: 'guc' }),
  /* ---- Anahtarlar & Bağlantılar ---- */
  T('switch', '🎚️', 'Switch / Buton / SPST–SPDT', 'buzz', STD, '0.2 Ω', BIP, ZIL, ['off'],
    'SPST: iki uca değdir, aç-kapat. SPDT: siyahı ortak (COM) uçta tut, kırmızıyı sırayla diğer iki uca değdir. Buton: basılı ve bırakılmış halde ölç.',
    [ok('Kapalı konumda bip, açıkta OL', 'Sağlam'), bad('Her konumda bip', 'Kontak yapışmış veya devrede paralel yol var'), bad('Her konumda OL', 'Kontak veya mekanizma bozuk'), warn('Bip titriyor', 'Oksitli veya aşınmış kontak')],
    'Anahtarı şebekeden tamamen ayır.', 'Ω kademesinde 0,5 Ω altı iyi (prob direncini çıkar). 1–2 Ω üstü oksitlenme işaretidir.', { cat: 'anahtar', ek: [['Bip testi', 'buzz', '0.2 Ω'], ['Kontak direnci (Ω)', 'ohm', '0.3 Ω']] }),
  T('limit', '🔘', 'Limit Switch / Mikro Switch (COM-NO-NC)', 'buzz', STD, '0.2 Ω', BIP, ZIL, ['off'],
    'Siyahı COM’a sabitle. Serbestken: NC bip, NO OL. Kola basılıyken: NC OL, NO bip. Ardından 10 kez bas-çek yap; her seferinde aynı sonucu vermeli.',
    [ok('10 denemede de tutarlı geçiş', 'Sağlam'), bad('NC serbestken OL', 'NC kontağı kopuk veya oksitli'), bad('Basınca NO OL', 'NO kontağı veya iç yay bozuk'), bad('NO ve NC aynı anda bip', 'Kontak yapışmış'), warn('Bazen geçiyor bazen geçmiyor', 'Aşınmış: değiştir')],
    'Makinede ölçmeden önce enerjiyi kes ve en az bir kablo ucunu ayır; hareketli parçalara dikkat.', 'COM–NC ve basılıyken COM–NO için 0,5 Ω altı iyi. 10 denemede değer oynuyorsa değiştir. Yaygın hata: yalnızca bir kez basıp sağlam demek.', { cat: 'anahtar', ek: [['10× bas-çek (bip)', 'buzz', '0.2 Ω'], ['Kontak direnci (Ω)', 'ohm', '0.3 Ω']] }),
  T('kablo', '〰️', 'Kablo / Konnektör / PCB Yolu', 'buzz', STD, '0.3 Ω', BIP, ZIL, ['off'],
    'Probları birbirine değdirip bipi doğrula. Sonra bir probu yolun bir ucuna, diğerini öbür ucuna değdir. Komşu pinlerle kısa olup olmadığını da dene.',
    [ok('Bip, 0–2 Ω', 'Bağlantı var'), bad('OL', 'Kopuk'), bad('Komşu tellerle bip', 'Teller arası kısa'), warn('Kabloyu oynatınca kesiliyor', 'Temassızlık')],
    'Enerji altında süreklilik ölçme.', 'Uzun ve ince kabloda birkaç Ω normal olabilir. Yaygın hata: lehim maskesinin üstünden ölçmek.', { cat: 'anahtar' }),
  T('sigorta', '🧯', 'Sigorta (Cam / SMD / PTC)', 'buzz', STD, '0.1 Ω', BIP, ZIL, ['off', 'dis'],
    'Sigortayı yuvasından çıkar (SMD devrede ölçülebilir), iki ucuna değdir.',
    [ok('Bip, ≈0 Ω', 'Cam / SMD sigorta sağlam'), ok('PTC soğukken düşük Ω', 'Modele göre yaklaşık 0,05 – birkaç Ω'), bad('OL', 'Sigorta atmış'), warn('PTC yüksek Ω', 'Açmış durumda: soğumasını bekle, tekrar ölç')],
    'Atan sigortayı daha yüksek akımlısıyla veya telle değiştirme.', 'Yaygın hata: sigorta değiştirip atma nedenini (kısa devre, aşırı yük) aramamak.', { cat: 'anahtar' }),
  /* ---- Pasif ---- */
  T('direnc', '▭', 'Direnç (Sabit / SMD)', 'ohm', STD, '0.998 kΩ', OHM, 'Rakamlı kademe varsa beklenen değerden büyük olanı seç.', ['off', 'dis'],
    'Bir bacağı devreden ayır, iki ucuna değdir. SMD kodu: 103 = 10 kΩ, 4R7 = 4,7 Ω.',
    [ok('Kodla uyumlu', '1 kΩ %5: 950–1050 Ω'), bad('OL', 'Kopuk (kademe küçükse büyüt)'), bad('0.00', 'Kısa devre (0 Ω köprü direncinde normal)'), warn('Değerden yüksek', 'Isınmayla kaymış olabilir')],
    'Enerjili devrede direnç ölçme.', 'Yaygın hata: iki ucu parmakla tutmak veya devrede ölçüp paralel yolları hesaba katmamak.', { cat: 'pasif' }),
  T('pot', '🎛️', 'Potansiyometre / Trimpot', 'ohm', STD, '4.98 kΩ', OHM, 'Nominal değerden büyük kademe.', ['off'],
    'Önce iki dış bacağı ölç. Sonra orta bacak ile bir dış bacak arasını ölçerken mili yavaşça baştan sona çevir.',
    [ok('Dışlar arası nominal', '10 kΩ potta ≈8–12 kΩ'), ok('Orta uç düzgün değişir', '0’dan nominale kesintisiz'), bad('Dönerken OL / sıçrama', 'Aşınmış iz: cızırtı yapar'), bad('Dışlar arası OL', 'İz kopuk')],
    'En az orta ucu devreden ayır.', 'Yaygın hata: analog aletsiz hızlı çevirmek; dijital ekran sıçramayı kaçırır, yavaş çevir.', { cat: 'pasif' }),
  T('kond', '┤├', 'Kondansatör (Elektrolitik / Seramik)', 'cap', STD, '468.0 µF', 'µF / nF Kapasite', 'Kondansatör işareti.', ['off', 'dis'],
    'Deşarj et, bir bacağı ayır. Elektrolitikte kırmızı artıya, siyah eksiye (şeritli taraf). Değer oturana kadar bekle.',
    [ok('Etikete yakın', 'Elektrolitikte genellikle ±%20'), bad('Çok düşük', 'Yaşlanmış veya bozuk'), bad('OL / Err', 'Kısa veya aralık dışı: bip testiyle ayır'), bad('Şişmiş / akmış', 'Ölçmeden değiştir')],
    'Yüksek gerilimli kondansatörler güç kesildikten sonra da çarpar. Tornavidayla kısa devre ETME; dirençle boşalt.', 'Yaygın hata: kapasite doğruysa sağlam sanmak. Yüksek ESR multimetreyle görülmez, ESR metre gerekir.', { cat: 'pasif' }),
  T('induktor', '➿', 'Bobin / İndüktör', 'ohm', STD, '0.8 Ω', OHM, 'En düşük Ω kademesi.', ['off', 'dis'],
    'Bir ucu devreden ayır, iki ucuna değdir.',
    [ok('Düşük ama sıfırdan büyük', 'Genellikle 1 Ω altı – onlarca Ω'), bad('OL', 'Sargı kopuk'), warn('Yanık koku / renk değişimi', 'Sarımlar arası kısa olabilir')],
    'Anahtarlamalı kaynaklarda önce kondansatörleri boşalt.', 'Yaygın hata: Ω sağlamsa bobin sağlam demek. Sarımlar arası kısa için LCR metre gerekir.', { cat: 'pasif' }),
  /* ---- Yarı iletkenler ---- */
  T('diyot', '->|-', 'Standart / Schottky Diyot', 'diode', STD, '0.572 V', DIY, 'Ok ve çizgi işareti.', ['off', 'dis'],
    'Kırmızı anoda, siyah katoda (şeritli uç). Sonra probları ters çevir.',
    [ok('0.5–0.8 ve tersi OL', 'Silisyum diyot'), ok('0.15–0.45 ve tersi OL', 'Schottky (küçük ters kaçak görülebilir)'), bad('İki yönde 0.00 / bip', 'Kısa devre'), bad('İki yönde OL', 'Kopuk')],
    'Bir bacağı devreden ayır.', 'Yaygın hata: yalnızca tek yönü ölçmek.', { cat: 'yari' }),
  T('kopru', '♢', 'Köprü Diyot (4 Bacak)', 'diode', STD, '0.540 V', DIY, 'Dört iç diyot tek tek ölçülür.', ['off', 'dis'],
    '1) Kırmızı −, siyah sırayla iki ~ ucunda. 2) Siyah +, kırmızı sırayla iki ~ ucunda. Her birini ters yönde de dene.',
    [ok('Dört ölçümde 0.4–0.7', 'Ters yönlerde OL'), ok('Kırmızı −, siyah +: ≈0.9–1.4', 'İki diyot seri'), ok('~ ile ~ arası OL', 'İki yönde de'), bad('0.00 / bip', 'İç diyot kısa: sigorta attırır'), bad('Beklenen yönde OL', 'İç diyot kopuk')],
    'Giriş kondansatörünü mutlaka deşarj et.', 'Yaygın hata: büyük kondansatör bağlıyken ölçüp kısa sanmak.', { cat: 'yari' }),
  T('led', '💡', 'LED', 'diode', STD, '1.82 V', DIY, 'Diyot kademesi LED’i hafifçe yakar.', ['off'],
    'Kırmızı anoda (uzun bacak), siyah katoda (kısa bacak, düz kenar).',
    [ok('1.6–3.0 ve hafif ışık', 'Sağlam'), warn('OL (mavi / beyaz)', 'Alet gerilimi yetmiyor olabilir: 3 V pil + 330 Ω ile dene'), bad('0.00 / bip', 'Kısa devre'), bad('İki yönde OL, ışık yok', 'Kopuk')],
    'LED’i dirençsiz pile bağlama.', 'Yaygın hata: seri bağlı LED dizisini tek diyot gibi ölçmek; dizi gerilimi aletin sınırını aşar.', { cat: 'yari' }),
  T('zener', '⚡', 'Zener Diyot', 'diode', STD, '0.715 V', DIY, 'Diyot testi yalnızca sağlamlığı gösterir; Vz için enerjili V⎓ ölçümü gerekir.', ['off', 'on'],
    'Enerjisiz: normal diyot gibi iki yönde ölç. Vz için: artıdan 1 kΩ dirençle katoda, anot GND’ye; kaynak Vz’den en az 3 V yüksek olsun ve uçlarında V⎓ ölç.',
    [ok('İleri 0.6–0.8', 'Ters yönde OL (çok düşük Vz’de değer görülebilir)'), ok('Enerjili ölçüm ≈ Vz', 'Örn. 5,1 V'), bad('0.00 iki yönde', 'Kısa devre'), bad('Kaynak gerilimine yakın', 'Zener kopuk')],
    'Seri dirençsiz enerji verme.', 'Yaygın hata: diyot testinde Vz okumayı beklemek.', { cat: 'yari', ek: [['Diyot testi', 'diode', '0.715 V'], ['Vz ölçümü (V⎓)', 'vdc', '5.08 V']] }),
  T('trans', '🔀', 'BJT Transistör (NPN / PNP)', 'diode', STD, '0.682 V', DIY, 'İki eklem diyot gibi ölçülür.', ['off', 'dis'],
    'Parçayı sök. NPN: kırmızı Baz’da, siyah sırayla E ve C. PNP: siyah Baz’da, kırmızı sırayla E ve C. Sonra ters yönleri ve C–E arasını ölç.',
    [ok('B–E ve B–C 0.5–0.8', 'Ters yönde OL'), ok('C–E iki yönde OL', 'Dahili diyot/direnç varsa farklı olabilir'), bad('C–E 0.00 / bip', 'Delinmiş'), bad('Eklemde iki yönde OL', 'Kopuk')],
    'Bacak sırasını veri sayfasından doğrula.', 'Yaygın hata: bütün transistörleri E-B-C sanmak.', { cat: 'yari' }),
  T('mosfet', '🔲', 'MOSFET (N / P-Kanal)', 'diode', STD, '0.512 V', DIY, 'Önce gövde diyodu ölçülür.', ['off', 'dis'],
    'Sök ve G–S’yi birleştirip gate’i deşarj et. N-kanal: kırmızı S, siyah D. P-kanal: kırmızı D, siyah S. Sonra D–S’nin ters yönünü ve G’yi diğer uçlara karşı ölç.',
    [ok('Gövde diyodu 0.4–0.7', 'Tek yönde'), ok('Ters yön ve gate: OL', 'Sağlam görünüyor'), bad('D–S iki yönde 0.00 / bip', 'Delinmiş'), bad('G ile S veya D arasında Ω', 'Gate oksidi bozuk')],
    'Statik elektriğe duyarlıdır.', 'Yaygın hata: gate boşaltılmadan ölçmek; yüklü gate MOSFET’i açık bırakır ve kısa gibi görünür.', { cat: 'yari' }),
  T('darlington', '⏩', 'Darlington Transistör (TIP120 sınıfı)', 'diode', STD, '1.28 V', DIY, 'İki transistör seri olduğundan B–E gerilimi yüksektir.', ['off', 'dis'],
    'NPN: kırmızı B, siyah C sonra E. PNP’de problar ters. C–E arasını iki yönde ölç.',
    [ok('B–C 0.5–0.7', 'Tek eklem'), ok('B–E ≈0.9–1.4', 'İç dirençler değeri etkileyebilir'), ok('E→C yönünde 0.4–0.7', 'NPN’de dahili koruma diyodu'), bad('C–E iki yönde 0.00', 'Delinmiş'), bad('B eklemlerinde OL', 'Kopuk')],
    'Veri sayfasındaki iç şemaya bak.', 'Yaygın hata: yüksek B–E değerini veya iç diyodu arıza sanmak.', { cat: 'yari' }),
  T('triyak', '🔁', 'Triyak / SCR (Tristör)', 'ohm', STD, '85 Ω', OHM, 'Gate yolu Ω veya diyot kademesiyle kontrol edilir.', ['off', 'dis'],
    'Devreden sök. Triyak: MT1–MT2 iki yön, G–MT1 iki yön. SCR: A–K iki yön, G–K.',
    [ok('Ana uçlar arası OL', 'Tetiksiz durumda'), ok('Triyak G–MT1: onlarca–yüzlerce Ω', 'İki yönde benzer'), ok('SCR G–K: diyot veya düşük Ω', 'Modele göre değişir'), bad('Ana uçlar arası 0 Ω', 'Delinmiş: yük hep çalışır'), bad('Gate yolu OL', 'Kopuk')],
    'Bu parçalar çoğunlukla şebekede kullanılır: fişi çek, kondansatörleri boşalt.', 'Yaygın hata: multimetre testini kesin saymak. Tetikleme akımı yetmeyebilir; yük altında davranış ayrıca doğrulanır.', { cat: 'yari' }),
  /* ---- Endüstriyel & Özel ---- */
  T('role', '🧰', 'Röle (Bobin + NO/NC Kontak)', 'ohm', STD, '160 Ω', OHM, 'Önce bobin direnci, sonra bip kademesiyle kontaklar.', ['off', 'on'],
    'Röleyi sök. Bobin uçlarını Ω ile ölç. Enerjisizken COM–NC bip, COM–NO OL. Sonra bobine ayrı kaynaktan anma gerilimini ver ve tekrar ölç.',
    [ok('12 V bobin çoğunlukla yüzlerce Ω', 'Veri sayfasındaki değere yakın'), ok('Enerjilenince NO bip, NC OL', 'Tık sesi duyulur'), bad('Bobin OL', 'Sargı kopuk'), bad('Bobinsiz NO bip', 'Kontak yapışmış'), warn('Tık var, NO geçmiyor', 'Kontak yanmış')],
    'Kontak tarafında şebeke bağlantısı varken ölçme. Dahili diyotlu rölede bobin kutbuna uy.', 'Boşta 0,5 Ω altı beklenir; yük altında gerilim düşümü daha güvenilirdir. Yaygın hata: yalnızca tık sesine güvenmek.', { cat: 'ozel', ek: [['Bobin direnci', 'ohm', '160 Ω'], ['NO/NC kontak', 'buzz', '0.2 Ω']] }),
  T('opto', '🔦', 'Optokuplör (PC817)', 'diode', STD, '1.08 V', DIY, 'Giriş tarafı bir LED’dir.', ['off', 'on'],
    'Pin 1 anot, 2 katot: kırmızı 1, siyah 2. Çıkış için: pin 1–2’ye 5 V + 1 kΩ ver, kırmızıyı 4’e (kolektör), siyahı 3’e koy.',
    [ok('Giriş ≈0.9–1.3, ters OL', 'LED sağlam'), ok('Sürülünce 4–3 iletir, sürülmeyince OL', 'Transistör sağlam'), ok('Giriş–çıkış arası OL', 'Yalıtım'), bad('4–3 sürülmeden 0.00', 'Çıkış delinmiş'), bad('Giriş iki yönde OL', 'LED kopuk')],
    'Enerjili test için devreden sök.', 'Yaygın hata: giriş LED’i sağlam diye optokuplörü sağlam saymak; çıkışı da sürerek dene.', { cat: 'ozel' }),
  T('regulator', '📉', 'Voltaj Regülatörü (78xx / LM317)', 'vdc', STD, '5.01 V', VDC, '20 V veya üstü kademe.', ['on'],
    'Siyah GND’de. Kırmızıyla önce IN, sonra OUT. LM317’de OUT–ADJ arasını da ölç.',
    [ok('78xx: OUT anma ±%5', '7805 için ≈4,8–5,2 V'), ok('LM317: OUT–ADJ ≈1,25 V', 'Her ayarda sabit'), bad('IN var, OUT 0', 'Regülatör bozuk veya çıkışta kısa'), bad('OUT = IN', 'Delinmiş veya GND/ADJ kopuk')],
    'Bitişik bacakları prob ucuyla kısa devre etme. 79xx’in bacak sırası farklıdır.', 'Yaygın hata: giriş gerilimini (çıkıştan en az 2–3 V fazla) kontrol etmeden regülatörü suçlamak.', { cat: 'ozel' }),
  T('ntc', '🌡️', 'NTC / PTC Termistör ve LDR', 'ohm', STD, '10.2 kΩ', OHM, 'Nominal değerden büyük kademe.', ['off'],
    'Bir ucu ayır, iki ucuna değdir. Termistörü parmakla ısıt; LDR’yi elinle kapatıp aç.',
    [ok('NTC ısınınca direnç düşer', '10 kΩ NTC 25 °C’de ≈10 kΩ'), ok('PTC ısınınca direnç artar', 'Eşik sıcaklığında hızla'), ok('LDR karanlıkta yükselir', 'Aydınlıkta birkaç kΩ, karanlıkta yüzlerce kΩ üstü'), bad('OL / 0.00', 'Kopuk veya kısa'), bad('Hiç değişmiyor', 'Bozuk')],
    'Isıtmak için alev veya havya kullanma.', 'Yaygın hata: parmakla tutup ölçerek soğuk değeri okuduğunu sanmak.', { cat: 'ozel' }),
  T('kristal', '💠', 'Kristal Osilatör', 'ohm', STD, 'OL', OHM, 'Multimetre yalnızca kısa/kaçak bulur; salınımı DOĞRULAYAMAZ.', ['off', 'dis'],
    'Kristalin bir bacağını ayırıp iki bacak arasını ve bacak–metal gövde arasını en yüksek Ω kademesinde ölç.',
    [ok('OL', 'Kısa veya kaçak yok (çalıştığı anlamına gelmez)'), bad('Ölçülebilir direnç', 'Kaçak veya kısa: değiştir'), warn('Devre yine çalışmıyor', 'Osiloskop / frekans sayıcı veya bilinen sağlam kristal gerekir')],
    'Düşürülen kristal içten kırılabilir.', 'Yaygın hata: OL gördü diye sağlam demek. 4 bacaklı osilatör modülü ise enerjiliyken frekans ölçümü ister.', { cat: 'ozel' }),
  T('kisa', '🔎', 'Kartta Kısa Devre Arama', 'buzz', STD, '0.4 Ω', BIP, ZIL, ['off', 'dis'],
    '1) Siyah GND’de, kırmızıyla besleme hatlarını dene. 2) Kısa bulunduysa: akım sınırlı ayarlı kaynağı o hatta DOĞRU kutupla bağla; 0,5–1 V ve 0,1 A ile başla, gerekirse akımı yavaş artır (en fazla ≈1 A). 3) Isınan parçayı termal kamera, izopropil alkol veya dikkatli dokunuşla bul.',
    [ok('OL veya kısa bip sonra OL', 'Kısa yok'), bad('Sürekli bip / ≈0 Ω', 'Kısa var'), bad('Enjeksiyonda ilk ısınan parça', 'Baş şüpheli'), warn('Onlarca Ω', 'İşlemci veya bobinli hat olabilir: sağlam kartla karşılaştır')],
    'Enjeksiyon yalnızca düşük gerilimli hatlarda yapılır; kart fişten çekili olmalı. Hattın anma gerilimini asla aşma, şebeke tarafına uygulama.', 'Yaygın hata: akım sınırı ayarlamadan enerji vermek; yollar yanabilir.', { cat: 'ozel', ek: [['1) Bip ile ara', 'buzz', '0.4 Ω'], ['2) Enjeksiyonda gerilim (V⎓)', 'vdc', '0.62 V']] }),
  T('bobin', '⚙️', 'DC / Step Motor Sargısı', 'ohm', STD, '4.2 Ω', OHM, 'En düşük Ω kademesi; önce prob direncini not et.', ['off'],
    'Sürücüden ayır. DC motor: iki uç, mili yavaşça çevirerek. Bipolar step (4 tel): aynı sargının iki telini bul. Her sargı–gövde arasını da ölç.',
    [ok('DC motor: 1 – onlarca Ω', 'Büyük motorda 1 Ω altı olabilir'), ok('Step: iki eşit sargı', 'Sargılar arası OL; 5–6 telli tipte orta uç yarım değer'), bad('OL', 'Sargı veya fırça kopuk'), bad('Gövdeyle iletim', 'Yalıtım bozuk')],
    'Şebeke motorunu prize bağlıyken ölçme.', 'Yaygın hata: mili çevirmeden tek konumda ölçmek; kirli kolektör dilimi kaçar.', { cat: 'ozel' })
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
    $('#topicCards').innerHTML = CATS.map(([cat, baslik]) => `<h3 style="grid-column:1/-1;margin:.6rem 0 0">${baslik}</h3>` + TOPICS.filter(t => t.cat === cat).map(t => `<button type="button" class="pick topic ${t.danger ? 'danger' : ''}" data-t="${t.id}" aria-pressed="false"><i>${esc(t.ikon)}</i><b>${t.ad}</b></button>`).join('')).join('');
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
    $('#meterSteps').innerHTML = `<h3>${t.ad}</h3>${t.danger ? `<div class="danger-box" role="alert"><b>⛔ DİKKAT: ŞEBEKE ELEKTRİĞİ ÖLDÜREBİLİR</b><br>${t.uyari}</div>` : ''}<ol class="steps">
      ${step(1, 'Hangi mod / sembol?', `<p><code>${esc(t.modAd)}</code></p><p>${t.modAciklama}</p>${t.ek ? `<div class="row">${t.ek.map((e, i) => `<button type="button" class="btn mini ${i ? '' : 'on'}" data-ek="${i}">${e[0]}</button>`).join('')}</div>` : ''}`)}
      ${step(2, 'Problar hangi deliğe?', `<p>${black}<br>${red}</p>`)}
      ${step(3, 'Enerjili mi, enerjisiz mi?', `<p>${t.enerji.map(e => `<span class="pw ${POWER[e][1]}">${POWER[e][0]}</span>`).join(' ')}</p>${t.id === 'akim' ? '<p>Bağlarken enerjisiz, okurken enerjili.</p>' : ''}`)}
      ${step(4, 'Probları nereye değdir?', `<p>${t.nere}</p>`)}
      ${step(5, 'Ekranda ne görürsen?', `<ul class="results">${t.sonuc.map(([c, v, a]) => `<li class="${c}"><b>${c === 'ok' ? '✅' : c === 'bad' ? '❌' : '⚠️'} ${v}</b><span>${a}</span></li>`).join('')}</ul><div class="safety">💡 <b>Kontak direnci / yaygın hata:</b> ${t.hata}</div>`)}
    </ol>${t.danger ? '' : `<div class="safety">⚠️ ${t.uyari}</div>`}<p class="muted">Ekrandaki değer örnektir.</p>`;
    $$('#meterSteps [data-ek]').forEach(b => b.onclick = () => {
      const [, mode, sample] = t.ek[+b.dataset.ek];
      this.draw({ mode, sample, jacks: t.jacks });
      $$('#meterSteps [data-ek]').forEach(x => x.classList.toggle('on', x === b));
    });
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
