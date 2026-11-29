---
title: 'Mitel MiCollab MISA-2026-0012: yamadan önce istismar'
description: 'MiCollab AWV bileşenindeki 5 KEV açığı, MISA-2026-0012, 10.0 CVSS kör komut enjeksiyonu, Accenture APEX Labs kanıtı ve LDAP bağlantı zinciri.'
pubDate: '2026-11-30'
heroImage: ../../assets/mitel-micollab-misa-2026-0012-hero.jpg
tags: ['security', 'mitel', 'micollab', 'cve', 'kev', 'awv', 'misa-2026-0012']
---

30 Kasım 2026 itibarıyla CISA, 25 Kasım'da beş MiCollab açığını KEV kataloğuna ekledi. Satıcı danışması MISA-2026-0012 16 Kasım'da yayımlandı; NVD'nin de referans gösterdiği Accenture APEX Labs raporu ise bir kurbanda 15 Kasım 23:00 UTC öncesine ait web shell etkinliği bulduğunu bildiriyor. Bu yüzden "yama çıktı, kapattık" cümlesi bu olayda yeterli değil; yamadan önce kurulmuş bir erişim hâlâ duruyor olabilir. Bu yazı [CVE-2026-133323 analizinin](/blog/mitel-micollab-cve-2026-133323) yerine geçmez; skor ve KEV ayrıntıları orada duruyor. Burada yeni olan, yama öncesi istismar kanıtı, log ve kimlik katmanındaki saldırı zinciri ve avlanma verileri.

## Kısa özet

| Alan | Değer |
|---|---|
| CVE seti | CVE-2026-133275, -133303, -133311, -133323, -133324 |
| Satıcı danışması | MISA-2026-0012; ilk yayın 16 Kasım 2026, revizyon 2.0 / 24 Kasım |
| Ürün | MiCollab 10.3 (10.3.0.18) ve öncesi; etki Audio, Web and Video Conferencing (AWV) bileşeninde |
| Çözüm | 10.3.0.18'e yükseltip KB000129195 yamasını uygulamak veya daha sonraki sürüme geçmek |
| Zayıflıklar | CWE-434, CWE-91, CWE-1390, CWE-78, CWE-636 |
| En yüksek skor | 10.0 CVSS 3.1, MITRE ikincil metriği; NVD birincil metriği 9.8 |
| KEV | 25 Kasım eklendi; dört CVE için 28 Kasım, 133311 için 9 Aralık; adli üçleme 133303/133323'te `Yes`, diğerlerinde `No` |
| Ransomware | `Unknown`; KEV kayıtlarında aktör, kampanya veya IOC yok |
| Gözlemlenen zincir | auth bypass → dosya yükleme → web shell → root → LDAPS → domain controller |
| IOC özeti | `204.76.203[.]204`, `204.76.203[.]216`, `204-76-203-204.sslip[.]io`, `/bkup/` üzerinden HTTP PUT |

![Mitel MiCollab AWV istismar zinciri şeması](/diagrams/mitel-micollab-misa-2026-0012.svg)

## Teknik görünüm

Mitel danışması AWV bileşeninde beş ayrı açık listeliyor: keyfi dosya yükleme (CVE-2026-133275, CWE-434, 5.3), XML enjeksiyonu (CVE-2026-133303, CWE-91, 9.0), zayıf kimlik doğrulama (CVE-2026-133311, CWE-1390, 5.9), kör komut enjeksiyonu (CVE-2026-133323, CWE-78, 10.0) ve kimlik doğrulama atlatma (CVE-2026-133324, CWE-636, 5.3). Satıcı beşinin birlikte kullanılmasının etkiyi büyütebileceğini yazıyor. Beşi de kimlik doğrulamasız sınıfta; ancak 133311 için saldırganın sistem ürettiği özel bir rastgele tanımlayıcıyı veya hazırlanmış içeriği bilmesi gerekiyor ve satıcı bu açığın etkilenen işlevle sınırlı olduğunu, keyfi dosya erişimi vermediğini belirtiyor.

Skorlar tek bir sayıya indirgenmemeli. 9.0 ve 10.0 değerleri satıcının yayımladığı, MITRE kaynaklı ikincil CVSS 3.1 metrikleri. NVD birincil metriklerinde 133303 ve 133323 için 9.8 görünüyor; 10.0 vektörü `S:C/C:N/I:H/A:H`, NVD vektörü `S:U/C:H/I:H/A:H` kullanıyor. Yani "NVD 10.0 verdi" ifadesi kaynaklara aykırı. NVD kayıtları 19 Kasım'da yayımlandı, 27 Kasım'da güncellendi ve `Analyzed` durumunda. CISA Coordinator SSVC 2.0.3 blokları beş kaydın tamamında `exploitation: active` diyor; `automatable` 133275/133323/133324 için `yes`, 133303/133311 için `no`; `technicalImpact` 133303 ve 133323'te `total`, diğerlerinde `partial`. SSVC burada yalnızca istismar durumunu değil, BOD 26-04'teki süre farkının risk gerekçesini de gösteriyor.

APEX Labs'ın TLP:CLEAR raporu, doğrulanmış bir kurbanda yama öncesi istismara yüksek güvenle inanıyor. Gözlemlenen zaman çizelgesi kısa: T+0 sürüm kontrolü, T+1 kimlik doğrulama atlatma, T+9 AWV'ye iki dosya yükleme, T+12 web shell ile ilk komut, T+15-T+30 root yetkisi, T+32 MiCollab'ın LDAP bağlantı hesabıyla domain controller'a LDAPS oturumu, T+36 web shell isteklerinin yerel loglardan filtrelenmesi, T+40 sonrası yüzlerce kısa HTTPS yükleme. Yaklaşık 20. saatte yedek sunucu ve iş uygulaması veritabanına geçilip özel Java aracıyla veri döküldüğü bildiriliyor.

İkinci bir kuruluşun MiCollab sunucusu 9 Kasım'dan itibaren aynı aktör sunucusuna sürekli HTTPS bağlantısı kurmuş; APEX Labs bu sunucunun nasıl ele geçirildiğini belirleyemediği için ilk erişim yöntemini MISA-2026-0012 olarak kesinleştirmiyor. Rapor aktörü isimlendirmiyor; veri hırsızlığı ve fidye tehdidi olasılığını "daha geniş kampanya" olarak değerlendiriyor. Yazarlar ayrıca aktör sunucusunun ticari AI API'leriyle iletişim kurduğunu belirtiyor; ancak bu, örneklenmiş ağ verisine dayanan orta güvenlikli bir değerlendirme ve sağlayıcı adları gizlenmiş. "AI ile saldırı yapıldı" kesinliği kaynakta yok.

Yerel loglar yanıltıcı. Raporda sistem loglarının yetki yükseltme sırasında sıfırlandığı, web shell isteklerinin web, hata ve yönetim loglarından çıkarıldığı yazıyor. Saldırının internete açık bir reverse proxy üzerinden geçtiği ve bunun AWV'yi korumadığı da belirtiliyor. Bu nedenle temiz MiCollab logları veya proxy'nin varlığı, "ele geçirilmedi" kanıtı değil; upstream proxy/WAF logları ve disk imajları daha güvenilir.

## Ne yapmalı?

1. **Yamayı doğru uygulayın.** MiCollab 10.3.0.18'e yükseltip KB000129195 yamasını uygulayın veya daha sonraki bir sürüme geçin; geride kalmış sürümlerde MISA-2026-0006 gibi eski düzeltmeleri de kapatın.
2. **AWV dış erişimini kısıtlayın.** Yama tamamlanana kadar AWV bileşenini internete açmayın; MiVoice Border Gateway web proxy ile yayınlanan yolları da kapsayın. Geçici azaltma önerisi satıcıda var.
3. **Önce imaj alın.** 10.3.0.18 veya öncesindeki internete açık her MiCollab sunucusunu yamadan veya yeniden kurmadan önce görüntüleyin; yama kanıtı silebilir.
4. **Yamalı sistemleri de soruşturun.** İstismar danışmadan önce başladığı için "şu an güncel" olmak temiz olduğu anlamına gelmiyor.
5. **Upstream loglarda avlanın.** Yeni `/pictures/` altındaki dosya istekleri, `/awcuser/cgi-bin/` üzerindeki alışılmadık POST'lar ve `/pictures/*/shell.asp?c=` veya `shell.jsp` kalıplarını MiCollab ve gateway loglarında arayın.
6. **Ağı ve kimliği kontrol edin.** `204.76.203[.]204`, `204.76.203[.]216`, sslip alan adı, `/bkup/` PUT yüklemeleri, IP-echo servisleri ve Cloudflare quick tunnel isteklerini arayın; LDAP bağlantı hesabının çok sayıda DC'ye oturumunu ve RC4 Kerberos bilet patlamalarını izleyin.
7. **Ele geçirmeyi dizin ihlali gibi ele alın.** LDAP connector, kerberoastlanabilir servis hesapları, yönetici, SIP trunk ve dosya paylaşımı kimlik bilgilerini sıfırlayın; tüm domain controller'lardaki oturumları gözden geçirin.
8. **Süreleri ayırt edin.** Dört CVE için federal son teslim 28 Kasım, CVE-2026-133311 için 9 Aralık. BOD 26-04 yalnızca FCEB kurumlarını bağlar; diğer kurumlar için öncelik sinyalidir.

## Ne yapmamalı?

- "Bu yeni bir açık" demeyin. Danışma 16 Kasım, NVD kayıtları 19 Kasım, KEV eklemesi 25 Kasım; istismar kanıtı danışmadan önceye dayanıyor.
- "NVD 10.0 verdi" demeyin. 10.0 MITRE kaynaklı ikincil metrik; NVD birincil metriği 9.8.
- "Ransomware grubu belli" demeyin. KEV alanı `Unknown`; APEX Labs da aktör adı vermiyor.
- "Yamalıysak güvendeyiz" demeyin. Rapor, yama öncesinde kurulmuş web shell ve C2 kanalı olabileceğini gösteriyor.
- "Loglar temiz, sorun yok" demeyin. Yerel loglar sıfırlanmış ve filtrelenmiş olabilir.
- "Reverse proxy korudu" demeyin. Doğrulanmış kurbanda istismar internete açık bir proxy'den geçti.
- "Beş açığın süresi aynı" demeyin. CVE-2026-133311'in KEV son teslimi 9 Aralık, diğerlerininkiler 28 Kasım.
- "AI kesin saldırı aracıydı" demeyin. Raporda bu, örneklenmiş trafiğe dayalı orta güvenlikli bir değerlendirme.
- "İkinci sunucu kesin bu açıklarla girildi" demeyin. İlk erişim yöntemi raporda belirlenemedi.

## Durum

30 Kasım 2026 itibarıyla MISA-2026-0012, CISA KEV JSON, CISA'nın 25 Kasım duyurusu, Mitel danışması, NVD API kayıtları ve Accenture APEX Labs raporuyla doğrulanmış bir küme. Beş CVE'nin tamamı KEV'de; dördünün federal son teslimi 28 Kasım, CVE-2026-133311'inki 9 Aralık. `forensicTriage` 133303 ve 133323'te `Yes`, diğer üçünde `No`. Satıcı 10.3.0.18 + KB000129195 çözümünü ve AWV erişim kısıtlamasını veriyor; NVD kayıtları `Analyzed`, 27 Kasım'da güncellenmiş ve CISA Coordinator SSVC alanı beşinde de aktif istismar diyor.

Belirsizlikler net: KEV ransomware alanı `Unknown` ve aktör ismi yok; APEX Labs tek kurbanda yama öncesi istismara yüksek güvenle inanıyor, ikinci sunucunun giriş yöntemini belirleyemiyor ve geniş kampanya ile AI kullanımını değerlendirme olarak sunuyor. Bu yazı "yama öncesi istismar" iddiasını APEX Labs'ın kanıtına, "aktif istismar" iddiasını CISA KEV'e dayandırıyor; isimlendirilmiş bir grup veya ransomware kampanyası iddiası taşımıyor.

## Bu seriden

- [Mitel MiCollab CVE-2026-133323: AWV komut enjeksiyonu ve KEV](/blog/mitel-micollab-cve-2026-133323)
- [CISA BOD 26-04: CVSS etiketi yerine SSVC ve süre](/blog/cisa-bod-26-04-ssvc)
- [LiteLLM CVE-2026-40217: yönetici yetkisiyle guardrail atlatma](/blog/litellm-guardrail-cve-2026-40217)
- [Synology DSM CVE-2024-10441: ransomware ve KEV](/blog/synology-dsm-cve-2024-10441)

## Kaynaklar

- [Mitel - MISA-2026-0012, MiCollab Multiple Vulnerabilities](https://www.mitel.com/support/security-advisories/mitel-product-security-advisory-misa-2026-0012)
- [Accenture APEX Labs - When patch day comes too late](https://accenture.github.io/cyber-intelligence/micollab-exploitation/)
- [CISA - 25 Kasım 2026 KEV ekleme duyurusu](https://www.cisa.gov/news-events/alerts/2026/11/25/cisa-adds-10-known-exploited-vulnerabilities-catalog)
- [CISA KEV JSON feed'i](https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json)
- [NVD API - CVE-2026-133275](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-133275)
- [NVD API - CVE-2026-133303](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-133303)
- [NVD API - CVE-2026-133311](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-133311)
- [NVD API - CVE-2026-133323](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-133323)
- [NVD API - CVE-2026-133324](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-133324)
- [CISA - BOD 26-04 risk temelli güncelleme yönergesi](https://www.cisa.gov/news-events/directives/bod-26-04-prioritizing-security-updates-based-risk)
