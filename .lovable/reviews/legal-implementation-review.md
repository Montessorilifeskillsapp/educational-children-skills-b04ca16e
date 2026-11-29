# Legal implementation review — November 29, 2026

This is an implementation record, not a legal opinion or compliance certification.

## Corrected recommendations
- Do not publish the EU ODR link: the Commission closed the platform on July 20, 2025. Source: https://consumer-redress.ec.europa.eu/site-relocation_en
- The 2024 FTC negative-option amendment was vacated in July 2025; do not describe it as an operative federal mandate. ROSCA, FTC Act and applicable state renewal laws still require assessment. Source: https://www.morganlewis.com/pubs/2025/07/ftcs-click-to-cancel-rule-vacated-ahead-of-planned-july-14-effective-date
- Digital content and ongoing digital services have different withdrawal treatment. A combined Terms/privacy checkbox is not a universal waiver. Preserve rights for subscriptions until classification, consent evidence and durable confirmation have been reviewed. Source: https://www.legislation.gov.uk/uksi/2013/3134/regulation/37
- Availability from Germany alone does not establish every DDG disclosure obligation. Assess establishment, targeting, applicable law and required disclosures; a phone number is not universally compulsory.
- An arithmetic gate is an accidental-action safeguard, not COPPA verifiable parental consent, proof of age or a certification of Apple/Google policy compliance. Confirm actual store categories and intended audiences.
- A DMCA contact clause does not register an agent or establish safe-harbor eligibility. Do not describe private teacher notes as automatically triggering registration.
- Do not impose arbitration, a class-action waiver, an assumed registration state, or a dispute-board participation decision without owner and counsel approval.
- Never claim immediate cryptographic erasure or invent a 72-hour regulatory deadline. School incident commitments and backup retention require operational verification; notification laws vary and may trigger from awareness, not confirmation.
- Accessibility scope, exemptions and technical standards depend on the service and market; an accessibility statement alone is not evidence of conformity.

## Outstanding evidence and owner actions
1. Company address, state/entity filing details, authorized representative and appropriate public contact; jurisdiction-specific provider disclosure review.
2. Signed processor agreements, subprocessor identities, hosting locations, transfer safeguards and retention evidence.
3. COPPA applicability, separate verifiable parental consent where required; GDPR Article 8 applicability, children's best interests/DPIA; PIPL sensitive and cross-border separate consent; India's commenced DPDP obligations. Adult accounts alone do not resolve these.
4. School contracts: FERPA school-official criteria, school control, redisclosure limitations and applicable state/district addenda. Private school notes and health data require their own legal-basis assessment.
5. Country-specific consumer cancellation, renewal notices, pricing/tax inclusion, VAT/GST/sales-tax registration and invoicing; mobile-store refund/IAP requirements.
6. Content ownership, song/composition/recording licenses, book/image/model permissions, testimonial permissions, AMI/AMS mark use and affiliate disclosures.
7. Accessibility audit, captions/transcripts and remediation evidence; incident response and legal deadline register; retention/deletion procedures and data-rights handling.
8. Marketing-email permissions and unsubscribe operation, processor/hosting analytics disclosures and checks for child-facing analytics. The current privacy text's verifiable-consent, transfer-contract and backup-deletion claims remain subject to evidence review, not certified.
9. Market availability and distribution list, entity business/tax registrations, insurance, sanctions/payment restrictions and local representation/registration obligations where applicable.

No global-compliance claim should be published before those reviews. Native store declaration and real billing/refund execution remain unverified here.

## Implementation verification
- Safety, consumer-rights, copyright complaints and mandatory legal protections added in all six Terms versions; the fixed revision date no longer changes daily. Liability exclusions preserve non-excludable rights.
- Checkout displays withdrawal/guarantee information without asserting a universal waiver. Returning from sign-in restores plan selection but requires fresh agreement and an explicit action, never automatic checkout.
- Song and video terms reconciled with licensed downloads and authorized in-app offline copies. No change to media entitlement or license scope.
- Privacy notices now describe Lovable click recording, hosting storage and consent-choice duration in all six languages. Google defaults name EU/EEA, UK, Switzerland, Quebec, China, Brazil, India, Kenya and South Korea; Lovable cannot distinguish Canadian provinces and holds interactions back for all Canada. Other app consent-region logic is wider and requires separate regional review; no analytics-off-before-consent certification.
- Adult prompts protect public external anchors (including email/phone), declared purchases and share actions. Dedicated school/admin workspaces remain uninterrupted. This is not server authorization, verified age/parental consent, or proof of app-store policy conformity; programmatic destinations and embedded providers need separate review.
- Full regression suite: 526 tests passed. Desktop 1181 × 733 and mobile 390 × 844: wrong answer stays put, cancel stays put, correct purchase prompt proceeds to sign-in, storybook social links prompt; all six language screens render without page-wide overflow. A confirmed social action opens the exact intended URL in a new tab; the original page stays put and the next action asks again. No runtime errors in those checks. No actual payment or refund was executed.
- Company notice remains held for owner details. The school addendum is a private review draft, not a signed DPA. Changes require publishing to reach the public site.