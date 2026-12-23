import styles from './FaqSection.module.css';

/**
 * Homepage FAQ. Edit the questions and answers here — this array is the only place they live.
 * Uses native <details> so it works without JavaScript and is keyboard accessible.
 *
 * CONFIRM: answers marked below describe policy the site copy doesn't state outright.
 */
const FAQS: { q: string; a: string }[] = [
  {
    q: 'What is TauraNesu?',
    a: 'TauraNesu is a car marketplace for Zimbabwe. Verified dealers list their cars in one place, so you can compare them side by side and enquire through us. You can also sell your car through us.',
  },
  {
    q: 'What does TauraNesu do?',
    a: 'We bring buyers, sellers and dealers together. Buyers browse and compare stock from verified dealers. Sellers submit their car once and verified dealers come to them with offers. Dealers list their stock for free and receive vetted seller leads.',
  },
  {
    q: 'How do I buy a car?',
    a: 'Browse all cars, or search by make, model or body type, then tap Enquire on WhatsApp. You will need a free account, and we arrange the viewing with the dealer. If you would rather not search, use "Find me a car" at the top of this page and tell us what you need.',
  },
  {
    q: 'How do I sell my car?',
    a: 'Go to Sell My Car and enter your car\'s details in a few steps. You get an estimated value, then verified dealers view your car and make offers.',
  },
  {
    q: 'Can I trade in my car?',
    a: 'Some dealers accept trade-ins. Look for the Trade-in OK badge on listings, or use the Trade-in accepted filter on the browse page.',
  },
  {
    // CONFIRM: how dealers are verified (what checks, who does them)
    q: 'Are the dealers verified?',
    a: 'Yes. Dealers are checked by TauraNesu before they are shown as a verified dealer.',
  },
  {
    // CONFIRM: whether sellers pay anything, and any dealer fees
    q: 'Does it cost anything to use?',
    a: 'Browsing is free and you do not need an account. You only sign up when you want to enquire about a car. Dealers can list their stock for free.',
  },
  {
    q: 'How do I enquire about a car?',
    a: 'Tap Enquire on WhatsApp on any listing. Your message to TauraNesu is already written; just press send. For other help, use "Find me a car" at the top of this page.',
  },
];

export default function FaqSection() {
  return (
    <section className={styles.faq} id="faq" aria-labelledby="faq-heading">
      <div className={styles.container}>
        <h2 id="faq-heading" className={styles.heading}>FREQUENTLY ASKED QUESTIONS</h2>
        <div className={styles.list}>
          {FAQS.map(({ q, a }) => (
            <details key={q} className={styles.item}>
              <summary className={styles.summary}>
                <span className={styles.question}>{q}</span>
                <svg
                  className={styles.chev}
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <p className={styles.answer}>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
