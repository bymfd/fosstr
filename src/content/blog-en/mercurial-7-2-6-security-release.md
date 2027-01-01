---
title: 'Mercurial 7.2.6: critical security release with four HG-SA fixes'
description: 'Mercurial 7.2.6 fixes four issues that can combine into code execution from a malicious repo or bundle. Affected versions, exposure, and upgrade steps.'
pubDate: '2026-12-03'
heroImage: ../../assets/mercurial-7-2-6-security-release-hero.jpg
tags: ['security', 'mercurial', 'vcs', 'supply-chain', 'rce']
translationOf: 'mercurial-7-2-6-security-release'
---

The Mercurial project published **7.2.6** on December 3, 2026 as a critical security release. According to the announcement, four vulnerabilities can be chained into arbitrary code execution on clients and remote code execution on servers. In most cases the trigger is attacker-crafted data: a repository, a bundle, or a clone bundle. If you clone, pull, unbundle, or apply patches from an untrusted source, you are exposed.

## Quick summary

| Field | Verified information |
|---|---|
| Release | Mercurial 7.2.6 (announced Dec 3, 2026) |
| Impact | Arbitrary code execution on clients, remote code execution on servers (per announcement) |
| Trigger | Untrusted repo/bundle/clone bundle; operations like `hg archive`, `hg cat`, `hg diff`, `hg log --patch`, `hg clone`, `hg pull -u` |
| Issues | HG-SA-2026-001 (all versions), HG-SA-2026-002 (7.1-7.2.5), HG-SA-2026-003 (2.6-7.2.5), HG-SA-2026-004 (all versions, including Windows) |
| Fix | Upgrade to 7.2.6 or install your distro's patched package |
| CVE | No CVE IDs listed in the announcement |
| KEV/exploitation | No CISA KEV entry or active-exploitation evidence seen in these primary sources (Dec 3, 2026) |

![Mercurial 7.2.6 malicious changeset to code execution flow](/diagrams/mercurial-7-2-6-security-release.svg)

## Technical view

The release notice describes four issues:

- **HG-SA-2026-001** (all versions): changesets containing `.hg/` paths or writing through symlinks could be exported and exchanged, leading to configuration injection or writes outside the working copy. Reported by Taylor Campbell (NetBSD).
- **HG-SA-2026-002** (7.1 to 7.2.5): a crafted bundle could make Mercurial use non-validated content in the same process, for example during `hg clone` or `hg pull -u`. Found by Pierre-Yves David (Mercurial).
- **HG-SA-2026-003** (2.6 to 7.2.5): a race in symlink auditing of parallel workers could be reliably exploited by a malicious changeset. Reported by Thomas Chauchefoin (Trail of Bits).
- **HG-SA-2026-004** (all versions, including Windows): line breaks in subrepository URLs in a malformed `.hgsub` could inject configuration into repositories created in the background, from operations as simple as `hg log --patch`, without checking anything out. Reported by Özgün Kültekin (WakeField).

Servers are also exposed. If untrusted people can push, some server-side validation could be bypassed and seemingly harmless read-only operations could execute arbitrary code. Unpatched servers can also relay malicious data to users.

## What to do

1. **Upgrade to 7.2.6.** The fastest path is your distro package. No new upstream releases are planned for older series, but backported patches are being provided to distributions on request.
2. **Review server config.** If `web.archivesubrepos` is enabled, turn it off and keep it off even after upgrading to 7.2.6, per the announcement.
3. **Limit untrusted-source flows.** Do not clone/pull/unbundle/apply patches from sources you do not fully trust. If you must handle untrusted patches, use `hg import` rather than `patch` (temporary mitigation from the release notes).
4. **Treat old archives as suspect.** Upgrading does not fix archives made by earlier versions; do not run `hg` inside archives of untrusted repositories made before 7.2.6.
5. **Watch for the abort signal.** After upgrade, `path contains illegal component: .hg/...` can indicate a malicious changeset accepted before the fix.

## What not to claim

- Do not claim a CVE ID was assigned; the announcement lists HG-SA identifiers only.
- Do not frame this as server-only; routine client commands can trigger it.
- Do not assume upgrading cleans old archives; the project says it does not.
- Do not assume `web.archivesubrepos` is safe on 7.2.6; the announcement says keep it off.
- Do not call it "no emergency" just because no active exploitation is cited; the impact is explicitly high and chainable.

## Status

As of December 3, 2026, Mercurial 7.2.6 is published and announced on oss-security. Verified: four HG-SA issues, affected version ranges, trigger paths, and the 7.2.6 fix. Still unclear: CVE assignments, in-the-wild exploitation, and when each downstream distro package includes the patch.

## From this series

- [Synology Central Management System: 8 CVEs in SA_26_24, one unauthenticated](/en/blog/synology-central-management-cve-2026-19690)
- [Acronis Backup plugin auth flaw: CVE-2026-87887 lands in KEV](/en/blog/acronis-backup-cve-2026-87887)
- [CISA BOD 26-04: SSVC and timelines replace CVSS labels](/en/blog/cisa-bod-26-04-ssvc)

## Sources

- [Mercurial 7.2.6 released](https://mercurial-scm.org/news/2026/0009-release-7.2.6)
- [oss-security: Mercurial 7.2.6 critical security release](https://openwall.com/lists/oss-security/2026/12/03/15)
- [Mercurial Security](https://mercurial-scm.org/wiki/Security)
