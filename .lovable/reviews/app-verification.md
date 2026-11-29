# App verification — November 29, 2026

## Completed
- Pricing now uses the app background, text and card appearance; one heading and one back control, two readable columns rather than four narrow ones, choices before the comparison, and visible terms acceptance with expandable renewal details.
- Pricing checked at 390 × 844, 768 × 1024 and 1181 × 733, and in English, Spanish, German, Chinese, Swahili and Hindi.
- Real browser flow: monthly Premium $29.99 / Family $49; annual Premium $199 / Family $349; paid choices disabled before terms acceptance; chosen monthly Premium preserved through the sign-in redirect.
- Free Carrying a Tray lesson opens with instructions; paid Carrying a Chair opens the upgrade gate.
- Restored the public “Walking Around Another Child's Work” activity name, which lesson protection had mistakenly replaced. Protected instructions remain tokenized; vault regenerated and lesson-content deployed.
- Lazy pages show a loading indicator instead of an empty screen during downloads.
- 493 automated tests across 77 test files passed. Latest preview compilation reports build OK.
- Basic security scan passed. Updated production libraries and compatible nested dependencies; dependency scan reports no known vulnerabilities across 77 production dependencies.
- Fresh deep scan identified four warnings, all repaired, tested and deployed: signup response enumeration, full-song playback after staff removal, full-song download after removal, caller-selected Stripe session lookup. Marked all four fixed; none ignored.
- Live negative checks: forged song stream ticket denied (403); invalid payment identity denied (401); forged confirmation-resend receipt returns generic success without granting sending rights.
- Published `/`, `/pricing`, `/plans`, `/compare` return 200 and have correct distinct titles and self-canonical links. This confirms existing published metadata, not publication of today's new repairs.

## Earlier-risk evidence reviewed
| Protection | Evidence |
|---|---|
| Existing passwords cannot be overwritten by signup | Real handler regression test |
| Invitation acceptance requires exact, confirmed email | Identity and handler tests |
| Parent/student records remain scoped | School rule, validation and parent-record regression tests |
| School audit history requires active school | Applied migration includes active-school condition; basic scan |
| Email export/deletion uses literal ownership matching | Account handler regression tests |
| Push tokens cannot transfer owners | Dashboard handler regression test |
| Server product-photo requests reject arbitrary destinations | Host/redirect rule tests |
| Direct paid-lesson links remain gated | Browser paid gate, entitlement tests |
| Paid lesson instructions stay out of public download | Vault tokenization and registry tests; not a new independent production bundle extraction |
| Email sender requires the real service credential | Forged-credential regression tests |
| Song samples cannot sign the full song | Handler and alias tests |

Additional tested protections include signup creator receipts, retired add-on billing, immediate next-request video/song revocation, manual shared invitations, and separate per-child school scope. These are protection-domain checks, not an invented mapping of unspecified historical finding IDs.

## Public interface and speed sweep
69 route/viewport combinations across 33 routes (desktop/mobile plus three tablet pages), repeated after dependency updates. No uncaught page errors, page-wide horizontal overflow or broken already-loaded images observed. Route rendering and signed-out guards were exercised; this is not a claim that every action on every route was performed.

Local Vite readiness measurements: median 1.41 seconds; slowest 7.76 seconds; largest observed main-thread task 218 ms. Timings include local development navigation and settling, not production Core Web Vitals. A visible loading state addresses blank-page waits, but these figures do not establish optimal performance or absence of every stall.

## Not certified / blocked
- Real signed-in family, school, administrator, billing, subscription revocation, account export/erasure and signup confirmation flows: the external Supabase project cannot mint a sandbox session. No credentials requested; mocked tests are not represented as real-account verification.
- Native purchase/restore, real-device push, offline expiry/synchronization, production slow-network and long-session stability: no real device/account run in this review.
- Deep scan of the final saved revision: the completed scan examined the earlier revision. The four reported problems have targeted fix evidence, but an independent final deep rescan remains required.
- Publication of today's frontend repairs and signed checkout receipt handling remains required; server changes are already deployed. A checkout initiated on the older published interface does not provide the new receipt and cannot immediately verify a previously unrecorded purchase; the new preview interface provides it.
- No universal or risk-free security certification is offered.
