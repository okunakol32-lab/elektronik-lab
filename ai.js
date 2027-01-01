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

const Gemini = {
  key: () => Store.get('apiKey', ''),
  models() { const s = Store.get('settings', {}); return [...new Set([s.model1 || DEFAULT_MODELS[0], s.model2 || DEFAULT_MODELS[1]])]; },
  explain(status, msg) {
    const m = String(msg || '');
    if (status === 400 && /api.?key/i.test(m) || status === 401) return 'Geçersiz API anahtarı. Ayarlardan anahtarı kontrol et.';
    if (status === 400) return 'Geçersiz istek.';
    if (status === 403) return 'Erişim reddedildi: anahtarın bu modele veya API’ye izni yok.';
    if (status === 404) return 'Model bulunamadı. Ayarlardan model adını güncelle.';
    if (status === 429) return 'Hız sınırı / kota aşıldı. Biraz bekleyip tekrar dene.';
    if (status >= 500) return 'Google sunucusu şu an yanıt veremiyor.';
    return 'İstek başarısız.';
  },
  async call(contents) {
    const key = this.key();
    if (!key) throw new Error('API anahtarı yok. ⚙️ Ayarlar’dan Google AI Studio anahtarını ekle.');
    if (!navigator.onLine) throw new Error('İnternet bağlantısı yok. Yapay zekâ özellikleri çevrimiçi çalışır.');
    const errors = [];
    for (const model of this.models()) {
      const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 90000);
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST', signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({ system_instruction: { parts: [{ text: SYSTEM }] }, contents })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const detail = data.error && data.error.message || res.statusText;
          errors.push(`${model} → HTTP ${res.status}: ${this.explain(res.status, detail)} (${detail})`);
          if (res.status === 401 || res.status === 403 || /api.?key/i.test(detail) && res.status === 400) break;
          continue;
        }
        const cand = data.candidates && data.candidates[0];
        const text = cand && cand.content && (cand.content.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
        if (!text) { errors.push(`${model} → boş yanıt (${(cand && cand.finishReason) || (data.promptFeedback && data.promptFeedback.blockReason) || 'bilinmeyen neden'})`); continue; }
        return { text, model };
      } catch (e) {
        errors.push(`${model} → ${e.name === 'AbortError' ? 'zaman aşımı (90 sn)' : 'ağ hatası: ' + e.message}`);
      } finally { clearTimeout(timer); }
    }
    throw new Error(errors.join('\n'));
  }
};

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
        const b = document.createElement('button'); b.className = 'btn'; b.textContent = '💾 Arşivle';
        b.onclick = () => { if (Archive.add('chat', this.history[i - 1].text, h.text)) toast('Arşive eklendi'); };
        el.appendChild(b);
      }
    });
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
      const past = this.history.slice(-12).map(h => ({ role: h.role, parts: [{ text: h.text }] }));
      const { text } = await Gemini.call([...past, { role: 'user', parts: [{ text: q }] }]);
      this.history.push({ role: 'user', text: q }, { role: 'model', text });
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
  async run(turn, question) {
    const box = $('#visionChat');
    this.lock(true);
    if (question) addMsg(box, 'user', question);
    const wait = addMsg(box, 'model', question ? 'Düşünüyorum…' : `${this.photos.length} fotoğraf inceleniyor…`);
    try {
      const { text } = await Gemini.call([...this.history, turn]);
      this.history.push(turn, { role: 'model', parts: [{ text }] });
      wait.innerHTML = md(text);
      $('#visionForm').hidden = false; $('#saveVision').hidden = false;
      $('#visionAsk').value = '';
    } catch (e) {
      wait.remove(); addMsg(box, 'error', e.message);
    } finally { this.lock(false); }
  }
};
