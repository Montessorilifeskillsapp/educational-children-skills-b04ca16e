# Cookie inventory and school privacy draft — November 29, 2026

## Delivered
- Privacy page includes a tabular cookie/device-storage inventory in all six languages, with stacked full-width rows on mobile; technical identifiers remain unchanged across languages. Other languages load on demand.
- Existing homepage Cookie settings was already present. The inventory adds another entry point using the same consent dialog; no duplicate consent system or settings was introduced.
- Downloadable, prebuilt English school data privacy review PDF at `/downloads/School_Student_Data_Privacy_Addendum_Draft.pdf`, linked from the privacy page with localized draft warnings. Source: `src/content/legal/schoolPrivacyAddendum.md`; regenerate using `python3 scripts/generate-school-addendum.py`.
- Draft covers processing details, confidentiality/instructions, lawful authority, school/parent isolation, subprocessor authorization, transfers, security/device duties, incidents, rights/DPIA assistance, deletion/return, audits and local riders. It does not authorize processing, amend existing published commitments, collect signatures or certify global compliance.

## Corrected unsupported claims
- No invented hosting-cookie name or exact expiry; necessary cookie described as expiring within 7 days.
- Google identifiers are not called anonymous; 2-year default is distinguished from a verified actual setting, and refusal does not promise automatic cookie deletion. Cookieless Google signals are disclosed.
- Current embedded player uses `youtube.com`, not a verified privacy-enhanced host.
- No claim that every draft disappears on synchronization, every cache is physically erased on access expiry, or all device storage has a uniform retention period.
- SDPA does not assert a Supabase region/plan, executed transfer instruments, exact transit/storage encryption, universal COPPA school exemption, automatic FERPA status, universally fixed incident deadlines or unverified school-wide deletion/backup-expiry implementation.

## Verification
- Full suite: 532 tests passed across 82 files; latest preview build OK.
- Browser at desktop 1181 × 733 and mobile 390 × 844: all six languages have 14 inventory rows and no page-wide horizontal overflow. Initial mobile table required sideways scrolling; replaced with fully readable stacked rows and rechecked all languages.
- Consent refused/saved then reopened as off; homepage footer entry opens the same dialog. No real signed-in access was needed for these public flows.
- Clicked the download in the live local app; received a valid 51,750-byte PDF with 3 pages, no failed download requests and no page errors. All PDF page renders visually inspected: no clipping, overlaps or missing glyphs found. Paragraphs can continue onto the following page normally.

## Owner/review items retained
- Complete verified company/party details, schedules, actual processor contracts/locations/transfer safeguards, operational retention/deletion and breach procedures; jurisdiction-specific school/legal review and authorized signatures before treating the draft as an effective agreement.
- Cookie inventory is an implementation-based disclosure, not a completed live-provider cookie crawl or consent-compliance certificate. Actual third-party cookie configuration and legal applicability still require verification. No tracking behavior or regional defaults changed in this task.
- Google defaults in the head name EU/EEA territories, UK, Switzerland, Quebec, China, Brazil, India, Kenya and South Korea. App consent regions are wider. Lovable cannot distinguish Canadian provinces and holds back relevant interactions for all Canada; basic cookie-free visits remain counted. Visitor analytics and click tracking were both enabled when checked.
- Existing policy claims about verifiable consent, transfer safeguards and backup/deletion periods remain subject to the earlier evidence review, not certified by this work.
- Publishing is pending; no publish was requested or performed during this task.