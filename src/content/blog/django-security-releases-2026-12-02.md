---
title: 'Django güvenlik sürümleri: 7 CVE, SQLi ve GeoDjango dosya yazma riski'
description: 'Django 6.1.4, 6.0.11 ve 5.2.20 yedi güvenlik açığını kapatıyor. En kritik olanlar: range/in lookup SQLi (CVE-2026-132092) ve RasterField ile dosya yazma (CVE-2026-124827). KEV kaydı yok.'
pubDate: '2026-12-03'
heroImage: ../../assets/django-security-releases-2026-12-02-hero.jpg
tags: ['security', 'django', 'python', 'cve', 'sqli', 'web']
---

Django ekibi 2 Aralık 2026'da 6.1.4, 6.0.11 ve 5.2.20 sürümlerini yayımladı. Paket yedi güvenlik açığını kapatıyor; en yüksek etki alanlar ORM `range`/`in` lookup'larında SQL enjeksiyonu ve GeoDjango `RasterField` atamasında dosya yazma. Kayıtlar 3 Aralık 2026 itibarıyla NVD'de "Deferred" görünüyor; aşağıdaki CVSS değerleri Django CNA'nın ikincil kaydıdır, NVD kendi NIST skoru üretmemiştir.

![Django 2026-12-02 güvenlik sürümleri: 7 CVE](/diagrams/django-security-releases-2026-12-02.svg)

## Kısa özet

| CVE | Bileşen | Etki | CVSS 3.1 (CNA) | CVSS 4.0 (CNA) | Not |
|---|---|---:|---:|---:|---|
| CVE-2026-132092 | ORM `range`/`in` lookups | SQL injection (CWE-89) | 9.8 Critical | 9.3 Critical | Alias/key transform içinde `%` ve özel koşullar gerekir |
| CVE-2026-124827 | GeoDjango `RasterField` | Server-side file write (CWE-73) | 8.8 High | 8.7 High | Sürücüye bağlı; RCE mümkün olabilir. Sadece PostGIS |
| CVE-2026-115868 | `truncatechars_html` | XSS (CWE-79) | 6.1 Medium | 5.1 Medium | Belirli uzunlukta girdi + HTML attribute bağlamı |
| CVE-2026-125673 | Cache middleware | Cache poisoning (CWE-41) | 3.7 Low | 6.3 Medium | `.`/`..` yol normalizasyonu; deployment bağımlı |
| CVE-2026-119642 | Admin changelist | Bilgi sızıntısı (CWE-200) | 2.7 Low | 5.1 Medium | View izni + özel `OneToOneField` PK bilgisi gerekir |
| CVE-2026-127929 | Admin changelist | Bilgi sızıntısı (CWE-200) | 2.7 Low | 5.1 Medium | Reverse relation adı/`related_query_name` bilgisi gerekir |
| CVE-2026-132809 | `OGRGeometry.wkb` | Heap buffer overflow (CWE-131) | 5.3 Medium | 6.9 Medium | 64-bit, >4GB geometri; crash/UB riski |

Etkilenen desteklenen dallar: Django 5.2, 6.0, 6.1 ve main. Düzeltmeler: 5.2.20, 6.0.11, 6.1.4.

## Teknik görünüm

**CVE-2026-132092 (SQLi):** `range` ve `in` lookup'ları, alias veya key transform içinde yüzde işareti geçen sorgularda SQL enjeksiyonuna açıktı. `__range` için iki değerden fazla sağ taraf değeri yanlış kullanımı; `__in` için bilateral transform koşulu gerekiyor. Yama, `range` için tam iki değer şartı getiriyor. Sütun alias/key transform içinde `%` kullanımı Django 6.0'da deprecated ve Django 2028'de kaldırılacak.

**CVE-2026-124827 (GeoDjango dosya yazma):** Kullanıcı kontrolündeki `name` parametresi ve varsayılan olmayan `driver` ile `RasterField`'a raster veri tanımı atamak, GDAL'ın saldırganın seçtiği konuma dosya yazmasına neden olabiliyordu. Django'ya göre sürücüye bağlı olarak bu RCE'ye gidebilir. `RasterField` varsayılan olarak `CharField` form alanına düştüğü için admin/ModelForm/writable serializer kullanan modellerde varsayılan erişim yüzeyi vardı. Yama `RasterField.editable` değerini `False` yapıyor, varsayılan dışı sürücüyü `GDALException` ile reddediyor; güvenilen sürücü için `GDALRaster` sarmalayıcısı gerekiyor. Geometri alanları etkilenmez; `RasterField` yalnızca PostGIS'te uygulanır.

**CVE-2026-125673 (cache poisoning):** `HttpRequest.build_absolute_uri()` içindeki hata, `.`/`..` içeren yolları yanlış normalize ediyordu. Belirli deployment ve URL yapılandırmalarında önbellek yanıtları yanlış URL için servis edilebilirdi. Yama dot segment'leri koruyor; yükseltmeden sonra potansiyel etkilenmiş önbelleklerin temizlenmesi gerekiyor.

Diğer dört açık daha dar koşullu: `truncatechars_html` belirli uzunlukta girdiyle HTML attribute XSS'i tetikleyebiliyor; admin changelist iki ayrı CVE ile view izni olan personele ilişkili model verilerini saydırabiliyor; `OGRGeometry.wkb` 64-bit platformda >4GB geometride undersized buffer ayırıyor.

## Ne yapmalı?

1. **Sürümü yükseltin.** 5.2.20, 6.0.11 veya 6.1.4'e geçin. Paket yöneticinizin kilit dosyasını da güncelleyin.
2. **GeoDjango/RasterField kullananları önceleyin.** PostGIS + `RasterField` varsa ve kullanıcı girdisi raster tanımına ulaşıyorsa yamayı hemen uygulayın; `GDALRaster` sarmalayıcısı olmayan varsayılan dışı sürücü atamalarını gözden geçirin.
3. **ORM tarafını kontrol edin.** Uygulama kodunda `%` içeren alias/key transform ve kullanıcı girdisiyle beslenen `__range`/`__in` kullanımlarını arayın; yama uygulansa bile bu kalıpları sadeleştirin.
4. **Önbelleği temizleyin.** Cache middleware/cache_page kullanıyorsanız yükseltme sonrası ilgili cache katmanını boşaltın; eski yanıtlar otomatik geçersiz sayılmaz.
5. **Admin yüzeyini gözden geçirin.** View-only staff hesaplarının eriştiği modellerde özel `OneToOneField` PK ve reverse relation arama yüzeylerini değerlendirin.

## Ne yapmamalı?

- "Django4Shell herkesi etkiler" demeyin. CVE-2026-124827 yalnızca PostGIS `RasterField` kullanan ve ilgili veri yolunu açan kurulumlarla ilgilidir.
- "CVSS 9.8 NVD skoru" demeyin. 3 Aralık 2026 kontrolünde NVD kaydı Deferred; 9.8/9.3 değerleri Django CNA (Secondary) kaydından.
- "KEV'de var, aktif sömürülüyor" demeyin. CISA KEV JSON'unda bu yedi CVE bulunmadı (3 Aralık 2026 kontrolü).
- "Yama yeter, cache'i elle temizlemeye gerek yok" demeyin. CVE-2026-125673 için Django, mevcut önbelleklerin otomatik geçersiz olmayacağını açıkça yazıyor.
- "Sadece SQLi önemli" demeyin. Kurulumunuza göre RasterField dosya yazma veya cache poisoning daha ulaşılabilir olabilir.

## Durum

3 Aralık 2026 itibarıyla Django güvenlik bildirimi ve sürüm notları yayımlanmış durumda. NVD API kayıtları bu yedi CVE için "Deferred" ve CNA/CISA-ADP zenginleştirmesi içeriyor; NVD NIST skoru yok. CISA KEV kataloğunda yedi CVE de yok. Doğrulanmış kanıt: Django advisory, sürüm notları, yama commit'leri, NVD CVE kayıtları ve CISA KEV JSON sorgusu. Saha istismarı için birincil kaynakta teyit görülmedi.

## Bu seriden

- [TYPO3 CVE-2026-125160: Form Framework hata mesajı ve KEV](/blog/typo3-cve-2026-125160)
- [WordPress 7.1.5 güvenlik sürümü: 10 düzeltme](/blog/wordpress-7-1-5-security-release)
- [Drupal Core CVE-2026-132165: installer kurtarma tuzağı](/blog/drupal-installer-cve-2026-132165)

## Kaynaklar

- [Django security releases issued: 6.1.4, 6.0.11, and 5.2.20](https://www.djangoproject.com/weblog/2026/dec/02/security-releases/)
- [Django security archive](https://docs.djangoproject.com/en/dev/releases/security/)
- [NVD: CVE-2026-132092](https://nvd.nist.gov/vuln/detail/CVE-2026-132092)
- [NVD: CVE-2026-124827](https://nvd.nist.gov/vuln/detail/CVE-2026-124827)
- [CISA KEV Catalog (JSON feed checked)](https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json)
