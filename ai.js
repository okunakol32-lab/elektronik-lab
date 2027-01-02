'use strict';
/* Gemini (BYOK) sohbet, görsel analiz ve yerel arşiv.
   gemini-2.0-flash kapatıldı, gemini-2.5-flash kullanımdan kaldırıldı (1 Aralık 2026);
   bu yüzden varsayılanlar güncel modellerdir. Ayarlardan değiştirilebilir. */
const DEFAULT_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
const SYSTEM = 'Sen Türkçe konuşan, deneyimli bir elektronik atölyesi akıl hocasısın. Kısa, adım adım ve uygulanabilir yanıt ver. Ölçümlerde multimetre kademesini, prob yerlerini ve beklenen değeri belirt. Enerjisiz ölçüm, kondansatör deşarjı ve şebeke gerilimi tehlikesini gerektiğinde hatırlat. Fotoğrafta okuyamadığın yazı veya göremediğin bağlantı için tahmin uydurma; emin olmadığını söyle ve hangi açıdan yeni fotoğraf gerektiğini iste. Devre şeması istenirse bağlantı listesi (hangi bacak nereye) ve malzeme listesi ver.';
const PROMPTS = {
  part: 'Bu fotoğrafların hepsi AYNI elektronik parçanın farklı açıları. Birlikte incele: 1) Parça türü 2) Okunan renk kodu / kondansatör değeri / SMD kodu / entegre yazısı 3) Özellikleri ve bacak dizilimi 4) Kullanım amacı 5) Multimetre ile adım adım ölçüm 6) Emin olma derecen (yüksek/orta/düşük) ve nedeni.',
  pcb: 'Bu fotoğraflar AYNI devre kartının ön/arka yüzü ve yakın planları. Çapraz okuyarak raporla: 1) Kart büyük olasılıkla ne 2) Başlıca parçalar ve soketler 3) Görünen bakır yol ve bağlantı mantığı 4) Gözle görülen hasarlar (şişmiş kondansatör, soğuk lehim, yanık, çatlak) ve hangi fotoğrafta 5) Önerilen multimetre kontrolleri 6) Emin olmadığın noktalar.'
};

const MSG = {
  quota: 'API kotası doldu veya hız sınırına ulaşıldı. Biraz bekleyip tekrar deneyin.',
  missing: 'İstenen AI modeli veya kaynak bulunamadı.',
  key: 'API anahtarı geçersiz veya yetkisiz. Ayarlar\'dan kontrol edin.',
  net: 'İnternet bağlantısı kurulamadı. Yerel rehberler ve hafıza çalışmaya devam ediyor.',
  server: 'Google sunucusu şu an yanıt veremiyor. Biraz sonra tekrar deneyin.'
};

const Gemini = {
  key: () => Store.get('apiKey', ''),
  models() { const s = Store.get('settings', {}); return [...new Set([s.model1 || DEFAULT_MODELS[0], s.model2 || DEFAULT_MODELS[1]])]; },
  /* Gerçek HTTP kodu ve Google'ın error.status alanı birlikte değerlendirilir */
  kind(code, status, message, reason) {
    if (code === 429 || status === 'RESOURCE_EXHAUSTED') return 'quota';
    if (code === 404 || status === 'NOT_FOUND') return 'missing';
    if (reason === 'API_KEY_INVALID' || /API_KEY_INVALID/.test(message) || [400, 401, 403].includes(code)) return 'key';
    return code >= 500 ? 'server' : 'other';
  },
  async call(contents) {
    const key = this.key();
    if (!key) throw new Error('API anahtarı yok. ⚙️ Ayarlar’dan Google AI Studio anahtarını ekle.');
    if (!navigator.onLine) throw new Error(MSG.net);
    const missing = [];
    for (const model of this.models()) {
      const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 90000);
      let res, data;
      try {
        res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST', signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({ system_instruction: { parts: [{ text: SYSTEM }] }, contents })
        });
        data = await res.json().catch(() => ({}));
      } catch (e) {
        throw new Error(e.name === 'AbortError' ? 'Yanıt 90 saniyede gelmedi (zaman aşımı). Tekrar deneyin.' : MSG.net);
      } finally { clearTimeout(timer); }
      if (!res.ok) {
        const err = data.error || {}, detail = err.message || res.statusText;
        const reason = (err.details || []).map(d => d.reason).find(Boolean);
        const kind = this.kind(res.status, err.status, detail, reason);
        const line = `${model} → HTTP ${res.status}${err.status ? ' ' + err.status : ''}: ${detail}`;
        if (kind === 'missing') { missing.push(line); continue; } // yalnızca model yoksa yedeğe geç
        throw new Error(`${MSG[kind] || 'İstek başarısız.'}\n\nAyrıntı: ${line}`);
      }
      const cand = data.candidates && data.candidates[0];
      const text = cand && cand.content && (cand.content.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
      if (!text) throw new Error(`Yapay zekâ boş yanıt döndürdü (${(cand && cand.finishReason) || (data.promptFeedback && data.promptFeedback.blockReason) || 'neden belirtilmedi'}).`);
      return { text, model, complete: !cand.finishReason || cand.finishReason === 'STOP' };
    }
    throw new Error(`${MSG.missing}\n\nAyrıntı: ${missing.join('\n')}`);
  }
};

/* ---- Yerel yanıt hafızası (kota koruma) ---- */
const STOP = new Set('bir bu şu o ve ile de da ki mi mı mu mü misin mısın nasıl ne nedir neden acaba lütfen bana ben için olan olarak ederim ederiz edilir etmek etmeli yapılır yaparım yapabilirim yapmalıyım anlarım anlaşılır anlayabilirim hakkında bilgi ver söyle anlat'.split(' '));
const Cache = {
  MAX: 150,
  all: () => Store.get('cache', []),
  norm(q) {
    return String(q).toLocaleLowerCase('tr').replace(/µ|μ/g, 'u').replace(/(\d),(\d)/g, '$1.$2')
      .replace(/[?!;:"'’“”()\[\]]+|[.,](?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
  },
  /* Anlamlı kelimeler: sayı/birim ayrılır, Türkçe ekler kabaca kırpılır, sıra önemsiz */
  tokens(q) {
    return [...new Set(this.norm(q).replace(/(\d)(\p{L})/gu, '$1 $2').split(' ')
      .filter(w => w && !STOP.has(w))
      .map(w => /^(ölç|test|kontrol)/.test(w) ? 'test' : /\d/.test(w) ? w : w.slice(0, 5)))].sort();
  },
  hash(s) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    return (b >>> 0).toString(36) + (a >>> 0).toString(36);
  },
  find(scope, q) {
    const n = this.norm(q), sig = this.tokens(q).join(' '), list = this.all().filter(x => x.s === scope);
    return list.find(x => x.k === n) || (sig && list.find(x => this.tokens(x.q).join(' ') === sig)) || null;
  },
  put(scope, q, a) {
    const k = this.norm(q), sig = this.tokens(q).join(' ');
    let list = this.all().filter(x => !(x.s === scope && (x.k === k || this.tokens(x.q).join(' ') === sig)));
    list.unshift({ s: scope, k, q: String(q), a, t: Date.now() });
    list = list.slice(0, this.MAX);
    while (list.length) { if (Store.set('cache', list)) return true; list = list.slice(0, Math.floor(list.length / 2)); } // depolama doluysa eskileri at
    return false;
  }
};

/* Önce hafıza, yoksa API. force = "Yeniden AI'a Sor" */
async function askAI({ scope = '', q, contents, force = false }) {
  const hit = !force && Cache.find(scope, q);
  if (hit) return { text: hit.a, source: 'cache', savedQ: hit.q };
  const r = await Gemini.call(contents);
  const saved = r.complete && Cache.put(scope, q, r.text); // yarım kalan yanıt hafızaya alınmaz
  return { text: r.text, source: 'api', saved };
}

function addBadge(el, info, redo) {
  const d = document.createElement('div');
  d.className = 'badge-row';
  const label = info.source === 'cache' ? 'Hafızadan (Kota harcanmadı)' : info.source === 'guide' ? 'Yerleşik rehber (Kota harcanmadı)'
    : info.saved ? 'AI Yanıtı (Hafızaya kaydedildi)' : 'AI Yanıtı (hafızaya kaydedilmedi)';
  const s = document.createElement('span');
  s.className = 'badge ' + info.source; s.textContent = label; d.appendChild(s);
  if (redo && info.source !== 'api') {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn mini redo'; b.textContent = info.source === 'guide' ? 'AI’a Sor' : 'Yeniden AI’a Sor';
    b.onclick = () => redo(b); d.appendChild(b);
  }
  if (info.savedQ) { d.title = 'Kayıtlı soru: ' + info.savedQ; const m = document.createElement('small'); m.className = 'muted'; m.textContent = 'Kayıtlı soru: ' + info.savedQ.slice(0, 80); d.appendChild(m); }
  el.prepend(d);
}

/* Güvenli, küçük Markdown çevirici: önce her şey kaçışlanır */
function md(src) {
  return String(src).split(/```/).map((chunk, i) => {
    if (i % 2) return '<pre><code>' + esc(chunk.replace(/^\w*\n/, '')) + '</code></pre>';
    return esc(chunk)
      .replace(/^#{1,4}\s+(.+)$/gm, '<h3>$1</h3>')
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/`([^`\n]+)`/g, '<code>$1</code>')
      .replace(/^\s*[*-]\s+(.+)$/gm, '• $1')
      .replace(/\n/g, '<br>');
  }).join('');
}
function addMsg(box, role, text) {
  const d = document.createElement('div');
  d.className = 'msg ' + role;
  if (role === 'model') d.innerHTML = md(text); else { d.textContent = text; if (role === 'error') d.style.whiteSpace = 'pre-wrap'; }
  box.appendChild(d);
  return d;
}

const Archive = {
  all: () => Store.get('arch', []),
  add(type, q, a) {
    const list = this.all();
    list.unshift({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), type, q, a, t: Date.now() });
    if (!Store.set('arch', list.slice(0, 200))) { toast('Depolama dolu: arşive yazılamadı'); return false; }
    this.render(); return true;
  },
  render() {
    const q = trLower($('#archSearch').value);
    const items = this.all().filter(x => trLower(x.q + ' ' + x.a).includes(q));
    $('#archive').innerHTML = items.map(x => `<details class="card" data-id="${esc(x.id)}"><summary>${x.type === 'vision' ? '📷' : '💬'} ${esc(String(x.q).slice(0, 90))} <span class="muted">${new Date(x.t).toLocaleDateString('tr-TR')}</span></summary><div>${md(x.a)}</div><button class="btn warn" data-del="${esc(x.id)}">Sil</button></details>`).join('') || '<p class="muted">Arşiv boş.</p>';
    $$('#archive [data-del]').forEach(b => b.onclick = () => { Store.set('arch', this.all().filter(x => x.id !== b.dataset.del)); this.render(); });
  }
};

const Mentor = {
  history: [], isLoading: false,
  init() {
    this.history = Store.get('mentor', []);
    this.paint();
    $('#mentorForm').addEventListener('submit', e => { e.preventDefault(); this.send(); });
    $('#mentorAsk').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); this.send(); } });
    $('#mentorClear').onclick = () => { if (this.isLoading) return; this.history = []; Store.set('mentor', []); this.paint(); };
    $('#archSearch').addEventListener('input', () => Archive.render());
    Archive.render();
  },
  paint() {
    const box = $('#mentorChat'); box.innerHTML = '';
    this.history.forEach((h, i) => {
      const el = addMsg(box, h.role, h.text);
      if (h.role === 'model') {
        if (h.info) addBadge(el, h.info, btn => this.redo(i, btn));
        const b = document.createElement('button'); b.className = 'btn'; b.textContent = '💾 Arşivle';
        b.onclick = () => { if (Archive.add('chat', this.history[i - 1].text, h.text)) toast('Arşive eklendi'); };
        el.appendChild(b);
      }
    });
  },
  /* "bu, onu, peki..." gibi önceki konuşmaya bağlı sorular yalnızca aynı bağlamda hafızadan gelir */
  scope(q, i) {
    const prev = this.history[i - 1];
    if (!prev) return '';
    const words = Cache.norm(q).split(' ');
    const linked = Cache.tokens(q).length < 3 || words.some(w => /^(bu|bunu|bunun|buna|bunda|bunlar|şu|şunu|şunun|o|onu|onun|ona|onda|onlar|peki|aynı|yukarıdaki|devam|ya)$/.test(w));
    return linked ? 'ctx-' + Cache.hash(prev.text) : '';
  },
  request(q, i, force) {
    const past = this.history.slice(Math.max(0, i - 12), i).map(h => ({ role: h.role, parts: [{ text: h.text }] }));
    return askAI({ scope: this.scope(q, i), q, force, contents: [...past, { role: 'user', parts: [{ text: q }] }] });
  },
  async redo(i, b) {
    if (this.isLoading) return;
    this.isLoading = true; b.disabled = true; b.textContent = 'Soruluyor…';
    $('#mentorForm button').disabled = true;
    try {
      const r = await this.request(this.history[i - 1].text, i - 1, true);
      this.history[i] = { role: 'model', text: r.text, info: { source: r.source, saved: r.saved } };
      Store.set('mentor', this.history); this.paint();
    } catch (e) {
      this.paint(); addMsg($('#mentorChat'), 'error', e.message);
    } finally { this.isLoading = false; $('#mentorForm button').disabled = false; }
  },
  async send() {
    const input = $('#mentorAsk'), q = input.value.trim();
    if (!q || this.isLoading) return;
    this.isLoading = true;
    const btn = $('#mentorForm button'), box = $('#mentorChat');
    btn.disabled = true;
    addMsg(box, 'user', q);
    const wait = addMsg(box, 'model', 'Düşünüyorum…');
    try {
      const r = await this.request(q, this.history.length, false);
      this.history.push({ role: 'user', text: q }, { role: 'model', text: r.text, info: { source: r.source, saved: r.saved, savedQ: r.savedQ } });
      this.history = this.history.slice(-40);
      Store.set('mentor', this.history);
      input.value = '';
      this.paint();
    } catch (e) {
      wait.remove(); addMsg(box, 'error', e.message);
    } finally { this.isLoading = false; btn.disabled = false; }
  }
};

/* HEIC / HEIF: uzantıdan veya MIME türünden tanı (Android bazen türü boş bırakır) */
const isHeic = f => /\.(heic|heif)$/i.test(f.name || '') || /^image\/hei[cf](-sequence)?$/i.test(f.type || '');

async function heicToJpeg(file) {
  try {
    if (typeof heic2any !== 'function') throw new Error('Dönüştürücü yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenile.');
    const out = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.85 });
    return Array.isArray(out) ? out[0] : out; // çoklu (seri) HEIC dosyasında ilk kare
  } catch (e) {
    // Yedek: bazı tarayıcılar (ör. Safari) HEIC açabilir; uzantısı yanlış JPEG'ler de buradan geçer
    try { (await createImageBitmap(file)).close(); return file; } catch (ignored) { /* tarayıcı da açamıyor */ }
    const detail = (e && e.message) || String(e);
    const why = /yüklenemedi/.test(detail) ? detail
      : /LIBHEIF|format not supported/i.test(detail) ? 'Dosya bozuk olabilir veya bu HEIC türü desteklenmiyor.'
      : 'Dosya bozuk veya okunamıyor.';
    throw new Error(`HEIC fotoğraf dönüştürülemedi (${file.name}). ${why} Fotoğrafı telefonda JPEG olarak kaydedip ya da ekran görüntüsünü alıp tekrar ekle.`);
  }
}

/* Fotoğrafı en uzun kenar 1024 px, JPEG 0.8 olacak şekilde sıkıştırır */
async function compressImage(file) {
  let img, url;
  if (isHeic(file)) file = await heicToJpeg(file);
  try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch (e) {
    url = URL.createObjectURL(file);
    img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
  }
  const k = Math.min(1, 1024 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  if (url) URL.revokeObjectURL(url);
  if (img.close) img.close();
  return c.toDataURL('image/jpeg', 0.8);
}

const Vision = {
  MAX: 5, LABELS: ['Ön Yüz', 'Arka Yüz / Lehim', 'Yakın Plan', 'Yan Görünüm', 'Yazı / Etiket'],
  photos: [], history: [], mode: 'part', isLoading: false, converting: 0, lastReport: '', queue: Promise.resolve(),
  init() {
    ['camInput', 'fileInput'].forEach(id => $('#' + id).addEventListener('change', e => { this.add([...e.target.files]); e.target.value = ''; }));
    const dz = $('#dropzone');
    ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('over'); }));
    dz.addEventListener('drop', e => this.add([...e.dataTransfer.files]));
    // Bırakma alanı dışına düşen dosyanın sayfayı değiştirmesini engelle
    ['dragover', 'drop'].forEach(ev => window.addEventListener(ev, e => e.preventDefault()));
    $$('#visionMode button').forEach(b => b.onclick = () => {
      if (this.isLoading) return;
      this.mode = b.dataset.v; $$('#visionMode button').forEach(x => x.classList.toggle('on', x === b)); this.reset();
    });
    $('#analyzeBtn').onclick = () => this.analyze();
    $('#clearPhotos').onclick = () => { if (this.isLoading || this.converting) return; this.status(''); this.photos = []; $('#visionNote').value = ''; this.reset(); this.gallery(); };
    $('#visionForm').addEventListener('submit', e => { e.preventDefault(); this.ask(); });
    $('#saveVision').onclick = () => {
      const title = (this.mode === 'part' ? 'Parça analizi' : 'Kart analizi') + ($('#visionNote').value.trim() ? ': ' + $('#visionNote').value.trim() : '');
      const full = this.history.map((h, i) => i === 0 ? '' : (h.role === 'user' ? '\n**Soru:** ' : '') + h.parts.map(p => p.text || '').join('')).join('\n').trim();
      if (Archive.add('vision', title, full)) toast('Analiz arşive kaydedildi');
    };
  },
  status(msg, error) {
    const el = $('#visionStatus');
    el.textContent = msg; el.hidden = !msg; el.classList.toggle('error', !!error);
  },
  add(files) {
    if (!files.length) return;
    this.converting++; // dönüştürme bitmeden analiz/temizle çalışmasın
    this.queue = this.queue.then(async () => {
      if (this.isLoading) return;
      const errors = [];
      this.status('');
      for (const f of files) {
        const heic = isHeic(f);
        if (!heic && f.type && !f.type.startsWith('image/')) continue;
        if (this.photos.length >= this.MAX) { toast('En fazla 5 fotoğraf eklenebilir'); break; }
        if (heic) this.status("HEIC fotoğraf JPEG'e dönüştürülüyor...");
        try {
          this.photos.push({ url: await compressImage(f), label: this.LABELS[Math.min(this.photos.length, 2)] });
          this.reset(); this.gallery();
        } catch (e) {
          errors.push(heic && e instanceof Error ? e.message : `Bu görsel açılamadı: ${f.name}. JPEG veya PNG olarak tekrar dene.`);
        }
      }
      this.status(errors.join('\n'), true);
    }).catch(() => this.status('Fotoğraf eklenirken beklenmeyen bir hata oluştu.', true))
      .finally(() => { this.converting--; });
  },
  reset() {
    this.history = [];
    $('#visionChat').innerHTML = ''; $('#visionForm').hidden = true; $('#saveVision').hidden = true;
  },
  gallery() {
    $('#gallery').innerHTML = this.photos.map((p, i) => `<div class="shot"><img src="${p.url}" alt="Fotoğraf ${i + 1}"><b>${i + 1}</b><button type="button" data-x="${i}" aria-label="Sil">×</button><select data-l="${i}" aria-label="Açı">${this.LABELS.map(l => `<option ${l === p.label ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`).join('');
    $$('#gallery [data-x]').forEach(b => b.onclick = () => { if (this.isLoading) return; this.photos.splice(+b.dataset.x, 1); this.reset(); this.gallery(); });
    $$('#gallery [data-l]').forEach(s => s.onchange = () => { if (this.isLoading) return; this.photos[+s.dataset.l].label = s.value; this.reset(); });
  },
  lock(on) {
    this.isLoading = on;
    $$('#analyzeBtn, #visionForm button, #clearPhotos, #gallery button, #gallery select, #camInput, #fileInput, #visionMode button').forEach(b => { b.disabled = on; });
  },
  async analyze() {
    if (this.isLoading) return;
    if (this.converting) { toast('Fotoğraflar hazırlanıyor, bitince tekrar bas'); return; }
    if (!this.photos.length) { toast('Önce en az bir fotoğraf ekle'); return; }
    this.reset();
    const parts = [];
    this.photos.forEach((p, i) => {
      parts.push({ text: `Fotoğraf ${i + 1} (${p.label}):` });
      parts.push({ inline_data: { mime_type: 'image/jpeg', data: p.url.split(',')[1] } });
    });
    const note = $('#visionNote').value.trim();
    parts.push({ text: PROMPTS[this.mode] + (note ? '\nKullanıcının notu: ' + note : '') });
    await this.run({ role: 'user', parts }, null);
  },
  async ask() {
    const q = $('#visionAsk').value.trim();
    if (!q || this.isLoading) return;
    await this.run({ role: 'user', parts: [{ text: q }] }, q);
  },
  async run(turn, question, force) {
    const box = $('#visionChat');
    this.lock(true);
    if (question && !force) addMsg(box, 'user', question);
    const wait = addMsg(box, 'model', question ? 'Düşünüyorum…' : `${this.photos.length} fotoğraf inceleniyor…`);
    try {
      // Hafıza anahtarı: fotoğraflar, mod ve o ana kadarki konuşma birebir aynı olmalı
      const scope = 'foto-' + Cache.hash(JSON.stringify([this.mode, this.history, question ? null : turn]));
      const q = question || (this.mode === 'part' ? 'Parça analizi' : 'Kart analizi') + ($('#visionNote').value.trim() ? ': ' + $('#visionNote').value.trim() : '');
      const r = await askAI({ scope, q, force, contents: [...this.history, turn] });
      $$('.redo', box).forEach(b => b.remove()); // yalnızca son yanıt yenilenebilir
      if (force) { wait.previousElementSibling.remove(); }
      const at = this.history.length;
      this.history.push(turn, { role: 'model', parts: [{ text: r.text }] });
      wait.innerHTML = md(r.text);
      addBadge(wait, { source: r.source, saved: r.saved }, () => {
        if (this.isLoading) return;
        const removed = this.history.splice(at);
        this.run(turn, question, true).then(() => { if (this.history.length === at) this.history.push(...removed); });
      });
      $('#visionForm').hidden = false; $('#saveVision').hidden = false;
      $('#visionAsk').value = '';
    } catch (e) {
      wait.remove(); addMsg(box, 'error', e.message);
    } finally { this.lock(false); }
  }
};
