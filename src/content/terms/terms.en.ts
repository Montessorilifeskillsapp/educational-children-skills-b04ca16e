import type { LegalDoc } from '@/content/legal/types';

/**
 * Terms of Service, English source. Translations in ./<lang>.json mirror this exact shape.
 * Inline markup: **bold**, *italic*, [text](link). `{{date}}` in `updated` shows today's date.
 */
export const termsEn: LegalDoc = {
  seoTitle: 'Terms of Service - Montessori Learning App',
  seoDescription: 'Terms of service and user agreement for our Montessori learning application. Learn about your rights and responsibilities.',
  pageTitle: 'Terms of Service',
  updated: 'Last updated: November 29, 2026',
  translationNote: 'This translation is provided for convenience. If it differs from the English version, the English version applies.',
  sections: [
    { title: 'Agreement to Terms', blocks: [
      { p: 'By accessing and using Montessori Life Skills App, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service.' },
    ] },
    { title: 'Description of Service', blocks: [
      { p: "Montessori Life Skills App provides digital Montessori learning activities, progress tracking, and educational content designed to support children's development through guided practical life skills." },
    ] },
    { title: 'User Accounts', blocks: [
      { ul: [
        'You must provide accurate and complete information when creating an account',
        'You are responsible for maintaining the security of your account',
        'You must notify us immediately of any unauthorized use of your account',
        'One account per user is permitted',
      ] },
    ] },
    { title: 'Subscription Terms (Auto-Renewable Subscriptions)', blocks: [
      { p: 'Montessori Life Skills App offers auto-renewable subscriptions that give you access to the full Montessori curriculum, all premium activities, and priority support. Premium includes one child profile; Family includes up to four child profiles.' },
      { h3: 'Available Plans, Length & Price' },
      { ul: [
        '**Premium Monthly** — 1 month of full access for **$29.99 USD**, billed every month.',
        '**Premium Annual** — 12 months of full access for **$199.00 USD**, billed once per year (approximately $16.58/month).',
        '**Family Monthly** — up to four child profiles for **$49.00 USD**, billed every month.',
        '**Family Annual** — up to four child profiles for **$349.00 USD**, billed once per year (approximately $29.08/month).',
        'Prices in other currencies are shown at the point of purchase and may vary by region and applicable taxes.',
      ] },
      { h3: 'Payment & Auto-Renewal' },
      { ul: [
        'Payment will be charged to your Apple ID (iOS), Google Play account (Android), or the payment method on file with Stripe (web) at confirmation of purchase.',
        'Subscriptions **automatically renew** at the same price and duration unless auto-renew is turned off at least 24 hours before the end of the current period.',
        'Your account will be charged for renewal within 24 hours prior to the end of the current period.',
        'You can manage subscriptions and turn off auto-renewal in your account settings on the App Store, Google Play, or Stripe customer portal after purchase.',
        'For annual plans bought on our website, we email a reminder 15 to 30 days before each renewal with the renewal date, the amount and how to cancel.',
      ] },
      { h3: 'Free Trial (if offered)' },
      { ul: [
        'Any unused portion of a free trial period, if offered, will be forfeited when you purchase a subscription.',
      ] },
      { h3: 'Cancellation & Refunds' },
      { ul: [
        'You may cancel your subscription at any time. Cancellation takes effect at the end of the current billing period; access continues until then.',
        '**iOS:** Manage or cancel in *Settings > [your name] > Subscriptions*.',
        '**Android:** Manage or cancel in the Google Play Store under *Payments & subscriptions > Subscriptions*.',
        '**Web (Stripe):** Sign in, open the Plans page and choose *Manage or cancel*. You can also use the link in your receipt email or contact support.',
        'Refund requests for App Store purchases are handled by Apple at [reportaproblem.apple.com](https://reportaproblem.apple.com). Web purchases are covered by our 30-day money-back guarantee — contact montessorilifeskills@gmail.com.',
      ] },
      { h3: 'Links' },
      { ul: [
        '[Terms of Use (EULA)](/terms-of-service)',
        '[Privacy Policy](/privacy-policy)',
        'Apple standard EULA: [apple.com/legal/internet-services/itunes/dev/stdeula](https://www.apple.com/legal/internet-services/itunes/dev/stdeula/)',
      ] },
    ] },
    { title: 'Acceptable Use', blocks: [
      { p: 'You agree not to:' },
      { ul: [
        'Share your account credentials with others',
        'Use the service for any illegal or unauthorized purpose',
        'Attempt to gain unauthorized access to our systems',
        'Distribute or reproduce copyrighted content without permission',
        'Use the service in any way that could damage or impair functionality',
      ] },
    ] },
    { title: 'Intellectual Property', blocks: [
      { p: 'The original content in Montessori Life Skills App is protected by intellectual property law. Access to the app or purchase of the song collection gives you permission to use the content as described below; it does not transfer copyright or ownership of the recordings, videos, or other original materials. Montessori principles and methods themselves are not claimed as our exclusive property.' },
      { h3: 'Kerry’s Montessori Songs' },
      { p: "Kerry Howard retains rights in her original songs and recordings. The song collection is licensed, not sold. Household and school use, including any permitted downloads, are governed by the full [Songs License Agreement](/songs-licence). Free previews do not grant full-track or redistribution rights. You may not share files outside the licensed household or school, resell them, or use them in another product without written permission. A household purchase does not grant a school license or rights to any name or mark." },
      { h3: 'School license' },
      { p: 'Classroom and other institutional use of the songs is permitted only under a school license arranged directly with Kerry. The school license is a single agreement covering the curriculum app, the School Portal and the song collection for the licensed school and its named staff. Family subscriptions or song purchases cannot be used for classroom or institutional purposes. For school licensing, contact montessorilifeskills@gmail.com. The full [Songs License Agreement](/songs-licence) applies.' },
      { h3: 'Instructional videos and app content' },
      { p: "Original instructional videos and other app materials belong to Montessori Life Skills or their respective rights holders. Access is limited to your account and the entitlement shown for each activity. Where the app provides authorized offline saving, those copies remain subject to the applicable access window and must not be extracted, shared, republished, sold, or used to create derivative works. Any other copying or distribution requires written permission from the relevant rights holder. For permission or licensing inquiries, contact montessorilifeskills@gmail.com." },
    ] },
    {"id": "child-safety", "title": "Child Safety and Adult Supervision", "blocks": [{"p": "The curriculum is educational guidance for adult users, not medical advice, therapy, childcare, or a substitute for professional judgment. An adult must assess each child’s readiness and supervise every physical activity."}, {"ul": ["Choose materials suitable for the child’s age, abilities, and developmental readiness; inspect tools and the environment before use.", "Provide active, direct adult supervision whenever a child uses glass, water, cutting tools, heat, food, or other potentially hazardous materials. Follow the manufacturer’s safety instructions.", "Small objects can present a choking hazard, especially for children under 3. Do not offer small parts to a child who mouths objects. Supervision does not make an unsafe material safe.", "Check allergies, hygiene, and food safety before food preparation. Stop an activity when the child is tired, distressed, or unable to handle the materials safely."]}]},
    {"id": "consumer-rights", "title": "Statutory Consumer Rights and Withdrawal", "blocks": [{"p": "These Terms and our voluntary guarantee do not limit mandatory consumer rights, including remedies for defective digital content or services. Starting access, accepting these Terms, or using an adult confirmation prompt does not by itself waive a statutory withdrawal right."}, {"p": "For consumers in the EU, EEA, and UK, an applicable statutory withdrawal period is generally 14 days from concluding the contract. We do not rely on a blanket waiver for curriculum subscriptions. If you wish to withdraw, send an unambiguous statement, with your account email and purchase date, to montessorilifeskills@gmail.com before the applicable deadline. No particular form is required. A model statement is: “I give notice that I withdraw from my contract for [purchase], concluded on [date]. My name is [name] and my account email is [email].”"}, {"p": "When a statutory withdrawal right applies, we will provide any refund required by law, generally within 14 days of receiving your notice, using the original payment method unless otherwise agreed. Our voluntary 30-day money-back guarantee for web purchases is additional to, not a replacement for, your statutory rights. Store purchases use the relevant store’s refund process without limiting mandatory rights."}, {"p": "Turning off automatic renewal normally preserves access until the paid period ends; statutory withdrawal is a separate right and may end access earlier. We charge no cancellation fee. You can use the existing online subscription controls without first contacting support."}]},
    {"id": "copyright-complaints", "title": "Copyright Complaints", "blocks": [{"p": "Send copyright complaints to montessorilifeskills@gmail.com. To help us assess a notice under 17 U.S.C. § 512(c)(3), include:"}, {"ul": ["A physical or electronic signature of the rights holder or an authorized representative.", "Identification of the copyrighted work, or a representative list of works.", "Identification and location of the allegedly infringing material, sufficient for us to find it. Do not disclose unrelated children’s records.", "Your name, mailing address, telephone number, and email address.", "A statement of good faith that the disputed use is not authorized by the rights holder, its agent, or the law.", "A statement that the information is accurate and, under penalty of perjury, that you are authorized to act for the rights holder."]}, {"p": "We assess notices and respond as appropriate under applicable law. This contact does not represent that a designated agent has been registered with the U.S. Copyright Office or that the Service qualifies for a safe harbor. Any applicable counter-notice process and legally required disclosures will be explained to the affected person."}]},
    {"id": "disputes", "title": "Complaints and Mandatory Legal Protections", "blocks": [{"p": "You may contact montessorilifeskills@gmail.com to seek an informal resolution. Contacting us first is not a condition for exercising statutory rights, contacting a regulator, or bringing a claim. These Terms do not impose mandatory arbitration or a class-action waiver and do not exclude any court jurisdiction or governing law that applies mandatorily to you."}]},
    { title: 'Limitation of Liability', blocks: [
      { p: "To the extent permitted by applicable law, we are not liable for indirect, incidental, special, consequential, or punitive losses arising from use of the Service. Nothing excludes or limits liability that cannot lawfully be excluded or limited, including liability for fraud or death or personal injury caused by our negligence, or your mandatory consumer remedies." },
    ] },
    { title: 'Changes to Terms', blocks: [
      { p: 'We reserve the right to modify these terms at any time. We will notify users of significant changes via email or app notification. Continued use of the service constitutes acceptance of modified terms.' },
    ] },
    { title: 'Contact Information', blocks: [
      { p: 'For questions about these Terms of Service, please contact us at:' },
      { p: 'Email: montessorilifeskills@gmail.com' },
    ] },
  ],
};
