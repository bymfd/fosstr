---
title: 'Mitel MiCollab MISA-2026-0012: exploited before the patch'
description: 'Five MiCollab AWV KEV flaws, MISA-2026-0012, the 10.0 blind command injection, Accenture APEX Labs evidence and the LDAP path to the directory.'
pubDate: '2026-11-30'
heroImage: ../../assets/mitel-micollab-misa-2026-0012-hero.jpg
tags: ['security', 'mitel', 'micollab', 'cve', 'kev', 'awv', 'misa-2026-0012']
translationOf: 'mitel-micollab-misa-2026-0012'
---

As of November 30, 2026, CISA added five MiCollab flaws to the KEV catalog on November 25. The vendor advisory MISA-2026-0012 was published on November 16, while the Accenture APEX Labs report referenced by NVD reports web shell activity before 23:00 UTC on November 15 at one victim. "The patch is out, we are done" is therefore not enough here: access established before the patch may still be present. This post does not replace the [CVE-2026-133323 analysis](/en/blog/mitel-micollab-cve-2026-133323); the score and KEV detail stay there. What is new here is the pre-patch exploitation evidence, the attack chain across logs and identity, and the hunting data.

## Quick summary

| Field | Value |
|---|---|
| CVE set | CVE-2026-133275, -133303, -133311, -133323, -133324 |
| Vendor advisory | MISA-2026-0012; first issued November 16, 2026, revision 2.0 / November 24 |
| Product | MiCollab 10.3 (10.3.0.18) and earlier; impact in the Audio, Web and Video Conferencing (AWV) component |
| Solution | Upgrade to 10.3.0.18 and apply KB000129195, or move to a later release |
| Weaknesses | CWE-434, CWE-91, CWE-1390, CWE-78, CWE-636 |
| Highest score | 10.0 CVSS 3.1, MITRE secondary metric; NVD primary metric is 9.8 |
| KEV | Added November 25; four CVEs due November 28, 133311 due December 9; forensic triage `Yes` for 133303/133323, `No` for the others |
| Ransomware | `Unknown`; no actor, campaign or IOC in the KEV records |
| Observed chain | auth bypass → file upload → web shell → root → LDAPS → domain controller |
| IOC summary | `204.76.203[.]204`, `204.76.203[.]216`, `204-76-203-204.sslip[.]io`, HTTP PUT to `/bkup/` |

![Mitel MiCollab AWV exploitation chain diagram](/diagrams/mitel-micollab-misa-2026-0012.svg)

## Technical view

Mitel's advisory lists five separate AWV flaws: arbitrary file upload (CVE-2026-133275, CWE-434, 5.3), XML injection (CVE-2026-133303, CWE-91, 9.0), weak authentication (CVE-2026-133311, CWE-1390, 5.9), blind command injection (CVE-2026-133323, CWE-78, 10.0) and authentication bypass (CVE-2026-133324, CWE-636, 5.3). The vendor warns that exploiting them together can significantly amplify impact. All five are in the unauthenticated class, but 133311 requires knowledge of a specific system-generated random identifier or pre-staged content; the vendor also says that flaw is limited to the affected functionality and does not provide unrestricted file access.

Scores should not be flattened into one number. The 9.0 and 10.0 values are MITRE-sourced secondary CVSS 3.1 metrics published by the vendor. NVD's primary metrics give 9.8 for both 133303 and 133323; the 10.0 vector is `S:C/C:N/I:H/A:H`, while NVD uses `S:U/C:H/I:H/A:H`. Saying "NVD assigned 10.0" is therefore wrong. The NVD records were published on November 19, updated on November 27 and are `Analyzed`. Their CISA Coordinator SSVC 2.0.3 blocks say `exploitation: active` for all five; `automatable` is `yes` for 133275/133323/133324 and `no` for 133303/133311; `technicalImpact` is `total` for 133303 and 133323 and `partial` for the others. SSVC here shows not only exploitation status but the risk rationale behind the BOD 26-04 deadline split.

The TLP:CLEAR APEX Labs report has high confidence in pre-patch exploitation at one confirmed victim. The observed timeline is short: T+0 version check, T+1 authentication bypass, T+9 two uploads to AWV, T+12 first command through a web shell, T+15 to T+30 root privileges, T+32 authentication to a domain controller over LDAPS using MiCollab's LDAP connector credentials, T+36 removal of web shell requests from local logs, and hundreds of short HTTPS uploads from T+40 onward. At roughly T+20 hours, the actor reached a backup server and a line-of-business database server and dumped data with custom Java tooling, according to the report.

A second organization's MiCollab server held persistent HTTPS connections to the same actor server from November 9. APEX Labs could not determine how that server was compromised, so it does not confirm MISA-2026-0012 as the initial vector there. The report does not name the actor; it assesses the activity as a broader, data-theft extortion campaign. The authors also observed traffic from the actor server to commercial AI API services, but that is a moderate-confidence assessment based on sampled telemetry, with provider names withheld. "AI drove the attack" is not a confirmed claim.

Local logs are misleading. The report says system logs were reset as a side effect of privilege escalation and web shell requests were filtered out of web, error and admin logs. It also says exploitation passed through an internet-facing reverse proxy and the proxy did not protect AWV. Clean MiCollab logs or the presence of a proxy are therefore not proof of no compromise; upstream proxy or WAF logs and disk images are more reliable.

## What to do

1. **Apply the fix correctly.** Upgrade to MiCollab 10.3.0.18 and apply KB000129195, or move to a later release; close older fixes such as MISA-2026-0006 on systems that fell behind.
2. **Restrict AWV access.** Do not expose the AWV component to the internet until patching is complete, including paths published through a MiVoice Border Gateway web proxy. The vendor lists this as a mitigation.
3. **Image before changing anything.** Image every internet-facing MiCollab server on 10.3.0.18 or earlier before patching or rebuilding, because patching can overwrite evidence.
4. **Investigate patched servers too.** Exploitation predates the advisory, so "currently up to date" does not mean clean.
5. **Hunt in upstream logs.** Look for new files under `/pictures/`, unusual POSTs to `/awcuser/cgi-bin/`, and `/pictures/*/shell.asp?c=` or `shell.jsp` patterns in MiCollab and gateway logs.
6. **Check the network and identity plane.** Hunt for `204.76.203[.]204`, `204.76.203[.]216`, the sslip domain, PUT uploads to `/bkup/`, IP-echo services and Cloudflare quick tunnel requests; watch the LDAP connector account authenticating to many domain controllers and bursts of RC4 Kerberos tickets.
7. **Treat compromise as a directory incident.** Reset the LDAP connector, Kerberoastable service accounts, administrator, SIP trunk and file-share credentials, and review authentications on every domain controller.
8. **Read the deadlines separately.** Four CVEs have a federal due date of November 28; CVE-2026-133311 is due December 9. BOD 26-04 binds FCEB agencies, but serves as a priority signal for others.

## What not to claim

- Do not call this a new flaw. The advisory is from November 16, the NVD records from November 19, the KEV addition from November 25, and the exploitation evidence predates the advisory.
- Do not say NVD assigned 10.0. That is the MITRE-sourced secondary metric; NVD's primary metric is 9.8.
- Do not name a ransomware group. The KEV field is `Unknown` and APEX Labs names no actor.
- Do not assume a patched server is safe. The report shows a pre-patch web shell and C2 channel may already exist.
- Do not say clean logs prove no compromise. Local logs were reset and filtered.
- Do not say a reverse proxy protected the server. The confirmed victim's exploitation traffic passed through an internet-facing proxy.
- Do not give all five CVEs the same deadline. CVE-2026-133311 is due December 9; the others are due November 28.
- Do not claim AI was definitively the attack tool. The report presents that as a moderate-confidence assessment from sampled traffic.
- Do not say the second server was definitely compromised through these flaws. The initial access method was not determined.

## Status

As of November 30, 2026, MISA-2026-0012 is verified through the CISA KEV JSON, CISA's November 25 alert, the Mitel advisory, NVD API records and the Accenture APEX Labs report. All five CVEs are in KEV; four have a federal due date of November 28 and CVE-2026-133311 is due December 9. `forensicTriage` is `Yes` for 133303 and 133323 and `No` for the other three. Mitel provides the 10.3.0.18 + KB000129195 solution and AWV access restriction; the NVD records are `Analyzed`, were updated on November 27, and carry CISA Coordinator SSVC fields marking active exploitation for all five.

The open questions are clear: the KEV ransomware field is `Unknown`, no actor is named, APEX Labs has high confidence in pre-patch exploitation at one victim but could not determine the second server's entry vector, and the broader campaign and AI use are assessments rather than confirmed attribution. This article limits its pre-patch exploitation claim to APEX Labs' evidence and its active-exploitation claim to CISA KEV, without naming a group or ransomware campaign.

## From this series

- [Mitel MiCollab CVE-2026-133323: AWV command injection and KEV](/en/blog/mitel-micollab-cve-2026-133323)
- [CISA BOD 26-04: SSVC and deadlines over CVSS labels](/en/blog/cisa-bod-26-04-ssvc)
- [LiteLLM CVE-2026-40217: guardrail escape with admin access](/en/blog/litellm-guardrail-cve-2026-40217)
- [Synology DSM CVE-2024-10441: ransomware and KEV](/en/blog/synology-dsm-cve-2024-10441)

## Sources

- [Mitel - MISA-2026-0012, MiCollab Multiple Vulnerabilities](https://www.mitel.com/support/security-advisories/mitel-product-security-advisory-misa-2026-0012)
- [Accenture APEX Labs - When patch day comes too late](https://accenture.github.io/cyber-intelligence/micollab-exploitation/)
- [CISA - November 25, 2026 KEV addition alert](https://www.cisa.gov/news-events/alerts/2026/11/25/cisa-adds-10-known-exploited-vulnerabilities-catalog)
- [CISA KEV JSON feed](https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json)
- [NVD API - CVE-2026-133275](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-133275)
- [NVD API - CVE-2026-133303](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-133303)
- [NVD API - CVE-2026-133311](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-133311)
- [NVD API - CVE-2026-133323](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-133323)
- [NVD API - CVE-2026-133324](https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-133324)
- [CISA - BOD 26-04 risk-based update guidance](https://www.cisa.gov/news-events/directives/bod-26-04-prioritizing-security-updates-based-risk)
