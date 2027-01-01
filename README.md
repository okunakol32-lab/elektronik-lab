# Elektronik Laboratuvarı & Devre Kütüphanesi

Derleme gerektirmeyen, çevrimdışı çalışan PWA.

## GitHub Pages'e yükleme
1. GitHub'da yeni bir depo aç (ör. `elektronik-lab`).
2. **Add file → Upload files** ile bu klasördeki tüm dosyaları (klasörün kendisini değil) yükle.
3. **Settings → Pages → Deploy from a branch → main / (root) → Save**.
4. `https://KULLANICIADIN.github.io/elektronik-lab/` adresini aç. Telefonda tarayıcı menüsünden **Ana ekrana ekle**.

Bilgisayarda denemek için `index.html` çift tıklanabilir; PWA/çevrimdışı özelliği yalnızca https veya localhost'ta çalışır.

## Yapay zekâ
https://aistudio.google.com adresinden API anahtarı al, uygulamada ⚙️ Ayarlar'a yapıştır.
Anahtar tarayıcının localStorage alanında durur. Aynı `KULLANICIADIN.github.io` altındaki diğer sayfalar da bu alana erişebilir;
o adreste güvenmediğin kod yayımlama. Ücretsiz kota ve model adları zamanla değişebilir.

## Güncelleme
Dosyaları değiştirince uygulamayı iki kez yenile (ilk açılış eski sürümü gösterip arka planda günceller).
