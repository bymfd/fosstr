---
title: 'Mercurial 7.2.6: kritik güvenlik güncellemesi, dört HG-SA düzeltmesi'
description: 'Mercurial 7.2.6, kötü niyetli repo/bundle ile istemci ve sunucuda kod çalıştırmaya uzanabilen dört açığı kapatıyor. Etkilenen sürümler, risk ve yamalama adımları.'
pubDate: '2026-12-03'
heroImage: ../../assets/mercurial-7-2-6-security-release-hero.jpg
tags: ['security', 'mercurial', 'vcs', 'supply-chain', 'rce']
---

Mercurial projesi 3 Aralık 2026'da **7.2.6** sürümünü "kritik güvenlik sürümü" olarak yayımladı. Duyuruya göre dört açık birlikte zincirlenebildiğinde istemcide keyfi kod çalıştırma ve sunucuda uzaktan kod çalıştırma mümkün olabiliyor. Saldırı çoğu senaryoda saldırganın hazırladığı repo, bundle veya clone bundle üzerinden geliyor; kaynak güvenilir değilse clone/pull/unbundle/patch akışları riskli.

## Kısa özet

| Alan | Doğrulanmış bilgi |
|---|---|
| Sürüm | Mercurial 7.2.6 (3 Aralık 2026 duyurusu) |
| Etki | İstemcide arbitrary code execution, sunucuda remote code execution (duyuruya göre) |
| Tetikleyici | Güvenilmeyen repo/bundle/clone bundle; `hg archive`, `hg cat`, `hg diff`, `hg log --patch`, `hg clone`, `hg pull -u` gibi işlemler |
| Açıklar | HG-SA-2026-001 (tüm sürümler), HG-SA-2026-002 (7.1-7.2.5), HG-SA-2026-003 (2.6-7.2.5), HG-SA-2026-004 (tüm sürümler, Windows dahil) |
| Düzeltme | 7.2.6'ya yükseltin veya dağıtımınızın yamalı paketini kurun |
| CVE | Duyuruda CVE numarası listelenmedi |
| KEV/istismar | CISA KEV kaydı veya aktif istismar kanıtı bu birincil kaynaklarda görülmedi (3 Aralık 2026) |

![Mercurial 7.2.6 kötü niyetli değişiklik setinden kod çalıştırmaya akış](/diagrams/mercurial-7-2-6-security-release.svg)

## Teknik görünüm

Mercurial duyurusu dört sorunu ayrı ayrı tanımlıyor:

- **HG-SA-2026-001** (tüm sürümler): `.hg/` yolu içeren veya symlink üzerinden yazan changeset'ler dışarı aktarılıp paylaşılabiliyor. Sonuç yapılandırma enjeksiyonu veya çalışma dizini dışına yazma olabilir. Raporlayan: Taylor Campbell (NetBSD).
- **HG-SA-2026-002** (7.1-7.2.5): Kötü niyetli bundle, aynı süreçte doğrulanmamış içeriğin kullanılmasına yol açabiliyor; örnek `hg clone` veya `hg pull -u`. Bulan: Pierre-Yves David (Mercurial).
- **HG-SA-2026-003** (2.6-7.2.5): Paralel update sırasında symlink denetiminde yarış; kötü niyetli changeset ile güvenilir biçimde tetiklenebiliyor. Raporlayan: Thomas Chauchefoin (Trail of Bits).
- **HG-SA-2026-004** (tüm sürümler, Windows dahil): Bozuk `.hgsub` içindeki satır sonları, arka planda oluşturulan repolara yapılandırma enjekte edebiliyor; `hg log --patch` gibi görünürde zararsız işlemler yeterli olabiliyor. Raporlayan: Özgün Kültekin (WakeField).

Sunucu tarafı da etkileniyor: güvenilmeyen kişilerin push yapabildiği sunucularda bazı doğrulamalar atlanabiliyor, görünürde salt-okunur işlemler kod çalıştırabiliyor ve yamalanmamış sunucular kötü veriyi kullanıcılara aktarabiliyor.

## Ne yapmalı?

1. **7.2.6'ya yükseltin.** En hızlı yol dağıtım paketini güncellemek; eski seriler için upstream yeni sürüm planlamıyor ama dağıtımlara backport yama sağlanıyor.
2. **Sunucu yapılandırmasını gözden geçirin.** Duyuruya göre `web.archivesubrepos` açıksa kapatın; 7.2.6 sonrası da kapalı kalmalı.
3. **Güvenilmeyen kaynak akışlarını sınırlayın.** Güvenmediğiniz repo/bundle/patch uygulamayın; gerekiyorsa `patch` yerine `hg import` kullanın (duyurunun geçici önlemi).
4. **Eski arşivlere dikkat edin.** 7.2.6 öncesi üretilmiş arşivler yükseltmeyle düzelmez; güvenilmeyen repoların eski arşivlerinde `hg` çalıştırmayın.
5. **Uyarı işaretlerini ciddiye alın.** Yükseltme sonrası `path contains illegal component: .hg/...` hatası, repoda daha önce kabul edilmiş kötü niyetli changeset olabileceğini gösterir.

## Ne yapmamalı?

- "CVE-XXXX atandı" demeyin; duyuruda CVE listelenmedi.
- "Sadece sunucular etkilenir" demeyin; istemci clone/pull/archive/log gibi günlük işlemlerle de tetiklenebilir.
- "Yükselttim, eski arşivler de güvenli" demeyin; duyuru eski arşivlerin düzelmediğini açıkça söylüyor.
- "web.archivesubrepos 7.2.6 ile güvenli" demeyin; duyuru kapalı kalmasını istiyor.
- Aktif istismar yoksa "acil değil" demeyin; duyuru kritik ve zincirlenebilir etkiyi açıkça bildiriyor.

## Durum

3 Aralık 2026 itibarıyla Mercurial 7.2.6 yayımlandı ve oss-security listesine duyuruldu. Doğrulananlar: dört HG-SA kaydı, etkilenen sürüm aralıkları, tetikleyici komut/akışlar ve 7.2.6 yükseltmesi. Belirsiz kalanlar: CVE ataması olup olmadığı, sahada istismar ve dağıtım paketlerinin hangi sürümde yamayı taşıdığı (dağıtıma göre değişir).

## Bu seriden

- [Synology Central Management System: SA_26_24'te 8 CVE](/blog/synology-central-management-cve-2026-19690)
- [Acronis Backup eklentilerinde yetkilendirme hatası: CVE-2026-87887 KEV'de](/blog/acronis-backup-cve-2026-87887)
- [CISA BOD 26-04: CVSS etiketi yerine SSVC ve süre](/blog/cisa-bod-26-04-ssvc)

## Kaynaklar

- [Mercurial 7.2.6 released](https://mercurial-scm.org/news/2026/0009-release-7.2.6)
- [oss-security: Mercurial 7.2.6 critical security release](https://openwall.com/lists/oss-security/2026/12/03/15)
- [Mercurial Security](https://mercurial-scm.org/wiki/Security)
