---
title: 'Django security releases: 7 CVEs, SQLi and GeoDjango file-write risk'
description: 'Django 6.1.4, 6.0.11, and 5.2.20 fix seven security issues. Highest impact: range/in lookup SQL injection (CVE-2026-132092) and RasterField file write (CVE-2026-124827). No KEV listing.'
pubDate: '2026-12-03'
heroImage: ../../assets/django-security-releases-2026-12-02-hero.jpg
tags: ['security', 'django', 'python', 'cve', 'sqli', 'web']
translationOf: 'django-security-releases-2026-12-02'
---

The Django team released 6.1.4, 6.0.11, and 5.2.20 on December 2, 2026. The package fixes seven security issues; the highest-impact areas are SQL injection in ORM `range`/`in` lookups and server-side file writes through GeoDjango `RasterField` assignment. As of December 3, 2026 the NVD records are "Deferred"; CVSS values below are secondary scores from the Django CNA record, not NVD/NIST base scores.

![Django 2026-12-02 security releases: 7 CVEs](/diagrams/django-security-releases-2026-12-02.svg)

## Quick summary

| CVE | Component | Impact | CVSS 3.1 (CNA) | CVSS 4.0 (CNA) | Note |
|---|---|---:|---:|---:|---|
| CVE-2026-132092 | ORM `range`/`in` lookups | SQL injection (CWE-89) | 9.8 Critical | 9.3 Critical | Requires `%` in alias/key transform and specific conditions |
| CVE-2026-124827 | GeoDjango `RasterField` | Server-side file write (CWE-73) | 8.8 High | 8.7 High | Driver-dependent; RCE possible. PostGIS only |
| CVE-2026-115868 | `truncatechars_html` | XSS (CWE-79) | 6.1 Medium | 5.1 Medium | Specific input length + HTML attribute context |
| CVE-2026-125673 | Cache middleware | Cache poisoning (CWE-41) | 3.7 Low | 6.3 Medium | `.`/`..` path normalization; deployment dependent |
| CVE-2026-119642 | Admin changelist | Information leak (CWE-200) | 2.7 Low | 5.1 Medium | Needs view permission + custom `OneToOneField` PK knowledge |
| CVE-2026-127929 | Admin changelist | Information leak (CWE-200) | 2.7 Low | 5.1 Medium | Needs reverse relation name/`related_query_name` knowledge |
| CVE-2026-132809 | `OGRGeometry.wkb` | Heap buffer overflow (CWE-131) | 5.3 Medium | 6.9 Medium | 64-bit, >4GB geometry; crash/UB risk |

Affected supported branches: Django 5.2, 6.0, 6.1, and main. Fixed versions: 5.2.20, 6.0.11, 6.1.4.

## Technical view

**CVE-2026-132092 (SQLi):** `range` and `in` lookups were vulnerable to SQL injection in queries involving aliases or key transforms containing percent signs. `__range` required incorrectly using more than two right-hand side values; `__in` required a bilateral transform. The fix enforces exactly two RHS values for `range`. Percent signs in column aliases and key transforms were deprecated in Django 6.0 and are scheduled for removal in Django 2028.

**CVE-2026-124827 (GeoDjango file write):** Assigning a raster data definition to `RasterField` with a user-controlled `name` and a non-default `driver` could make GDAL write a file to an attacker-controlled location. Depending on the raster driver, Django says this could enable remote code execution. Because `RasterField` fell back to the `CharField` form field, the flaw was reachable by default on models with `RasterField` registered in admin or using `ModelForm`s/writable model serializers. The patch defaults `RasterField.editable` to `False`, rejects non-default drivers with `GDALException`, and requires wrapping trusted definitions in `GDALRaster`. Geometry fields were not affected; `RasterField` is implemented on PostGIS only.

**CVE-2026-125673 (cache poisoning):** A bug in `HttpRequest.build_absolute_uri()` incorrectly normalized paths containing `.` or `..` segments. Under certain deployment and URL configurations, cached responses could be served for unintended URLs. The patch preserves dot segments; existing caches are not invalidated automatically after upgrade.

The other four issues are narrower: `truncatechars_html` can trigger XSS in an HTML attribute context for inputs whose text length matches the truncation length; two admin changelist CVEs let staff users with view permission enumerate related data via querystring manipulation; `OGRGeometry.wkb` allocated an undersized buffer for geometries larger than 4GB on 64-bit platforms.

## What to do

1. **Upgrade.** Move to 5.2.20, 6.0.11, or 6.1.4. Update lockfiles too.
2. **Prioritize GeoDjango/RasterField users.** If you use PostGIS + `RasterField` and user input can reach raster definitions, patch first and review any non-default driver assignments not wrapped in `GDALRaster`.
3. **Review ORM patterns.** Search for aliases/key transforms containing `%` and for user-influenced `__range`/`__in` usage; simplify those patterns even after patching.
4. **Purge caches.** If you use cache middleware or `cache_page`, clear affected cache layers after upgrade; old entries are not invalidated automatically for CVE-2026-125673.
5. **Review admin exposure.** For view-only staff accounts, assess models with custom `OneToOneField` primary keys and reverse-relation lookup surfaces.

## What not to claim

- Do not call CVE-2026-124827 "Django4Shell for everyone". It applies to PostGIS `RasterField` setups where the affected data path is reachable.
- Do not present CVSS 9.8 as an NVD score. As checked on December 3, 2026, NVD records are Deferred; 9.8/9.3 are Django CNA (Secondary) values.
- Do not claim KEV listing or confirmed exploitation. None of these seven CVEs were found in the CISA KEV JSON feed (checked December 3, 2026).
- Do not skip cache purge after patching. Django explicitly states existing cached responses are not invalidated for CVE-2026-125673.
- Do not treat SQLi as the only priority. Depending on your deployment, RasterField file write or cache poisoning may be more reachable.

## Status

As of December 3, 2026, the Django advisory and release notes are published. NVD API records for these seven CVEs are "Deferred" with CNA/CISA-ADP enrichment and no NVD/NIST base score. None of the seven CVEs appear in the CISA KEV catalog. Verified evidence: Django advisory, release notes, patch commits, NVD CVE records, and CISA KEV JSON lookup. No primary-source confirmation of in-the-wild exploitation was found.

## From this series

- [TYPO3 CVE-2026-125160: Form Framework error message and KEV](/en/blog/typo3-cve-2026-125160)
- [WordPress 7.1.5 security release: 10 fixes](/en/blog/wordpress-7-1-5-security-release)
- [Drupal Core CVE-2026-132165: installer recovery trap](/en/blog/drupal-installer-cve-2026-132165)

## Sources

- [Django security releases issued: 6.1.4, 6.0.11, and 5.2.20](https://www.djangoproject.com/weblog/2026/dec/02/security-releases/)
- [Django security archive](https://docs.djangoproject.com/en/dev/releases/security/)
- [NVD: CVE-2026-132092](https://nvd.nist.gov/vuln/detail/CVE-2026-132092)
- [NVD: CVE-2026-124827](https://nvd.nist.gov/vuln/detail/CVE-2026-124827)
- [CISA KEV Catalog (JSON feed checked)](https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json)
