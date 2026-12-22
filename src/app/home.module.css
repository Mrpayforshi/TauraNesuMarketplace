/* ============================================================
   TAURANESU HOMEPAGE STYLES
   ============================================================ */

.container {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 24px;
}
 
/* ── HERO ── */
.hero {
  position: relative;
  background: #2e2e2e;
  min-height: 580px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.heroBg {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.heroCarLeft {
  position: absolute;
  left: -40px;
  bottom: 0;
  height: 75%;
  max-width: 42%;
  object-fit: contain;
  object-position: bottom left;
}

.heroCarRight {
  position: absolute;
  right: -40px;
  bottom: 0;
  height: 75%;
  max-width: 42%;
  object-fit: contain;
  object-position: bottom right;
}

.heroContent {
  position: relative;
  z-index: 2;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 60px 24px;
  max-width: 640px;
}

.heroBadge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: rgba(255,255,255,0.1);
  border: 1px solid rgba(255,255,255,0.15);
  color: rgba(255,255,255,0.85);
  font-size: 0.8rem;
  font-weight: 500;
  padding: 6px 14px;
  border-radius: 999px;
  backdrop-filter: blur(8px);
}

.heroBadgeDot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #FFCE1B;
  flex-shrink: 0;
}

.heroHeadline {
  font-family: 'Syne', sans-serif;
  font-weight: 800;
  font-size: clamp(2.8rem, 6vw, 4.5rem);
  color: #fff;
  line-height: 1.05;
  letter-spacing: -0.03em;
  text-shadow: 0 2px 20px rgba(0,0,0,0.3);
}

.heroAccent {
  color: #FFCE1B;
}

.heroSub {
  color: rgba(255,255,255,0.65);
  font-size: 1rem;
  margin-top: -8px;
}

.heroSearch {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 12px;
  width: 100%;
  max-width: 560px;
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(0,0,0,0.25);
  position: relative;
}

.heroSearchIcon {
  position: absolute;
  left: 16px;
  color: #9ca3af;
  display: flex;
  pointer-events: none;
}

.heroSearchInput {
  flex: 1;
  border: none;
  outline: none;
  padding: 16px 16px 16px 46px;
  font-size: 0.95rem;
  color: var(--text-1);
  background: transparent;
}
.heroSearchInput::placeholder { color: #9ca3af; }

.heroSearchBtn {
  background: var(--blue);
  color: #0F172A;
  font-weight: 600;
  font-size: 0.95rem;
  padding: 14px 24px;
  border: none;
  cursor: pointer;
  transition: background 0.15s;
  flex-shrink: 0;
}
.heroSearchBtn:hover { background: var(--blue-dark); }

.heroPills {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
}

.heroPill {
  background: rgba(255,255,255,0.1);
  border: 1px solid rgba(255,255,255,0.2);
  color: rgba(255,255,255,0.8);
  font-size: 0.8rem;
  padding: 6px 14px;
  border-radius: 999px;
  transition: background 0.15s, color 0.15s;
}
.heroPill:hover { background: rgba(255,255,255,0.2); color: #fff; }

/* ── CHOOSE YOUR PATH ──
   One bordered panel split by hairlines instead of three separate cards.
   Single accent colour (brand yellow); no tinted icon tiles, no per-role
   button colours. */
.paths {
  background: var(--navy);
  padding: 88px 0 72px;
}

.pathsHead {
  max-width: 560px;
  margin-bottom: 36px;
}

.pathsTitle {
  font-family: 'Syne', sans-serif;
  font-weight: 700;
  font-size: clamp(1.6rem, 3vw, 2.2rem);
  letter-spacing: -0.02em;
  color: #fff;
}

.pathsGrid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 20px;
  overflow: hidden;
  background: rgba(255,255,255,0.02);
}

.path {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 36px 32px 32px;
  color: #fff;
  transition: background 0.25s ease;
}

.path + .path { border-left: 1px solid rgba(255,255,255,0.1); }

/* Accent rule along the top: always on for the primary path, grows in on hover for the rest */
.path::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--blue);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.pathPrimary::before { transform: scaleX(1); }
.path:hover::before,
.path:focus-visible::before { transform: scaleX(1); }

.path:hover,
.path:focus-visible { background: rgba(255,255,255,0.045); }
.path:focus-visible { outline: 2px solid var(--blue); outline-offset: -2px; }

.pathIndex {
  font-family: 'Syne', sans-serif;
  font-weight: 700;
  font-size: 0.8rem;
  letter-spacing: 0.12em;
  color: rgba(255,255,255,0.3);
}

.pathIcon {
  color: rgba(255,255,255,0.7);
  margin-top: 8px;
  transition: color 0.25s ease;
}
.path:hover .pathIcon,
.path:focus-visible .pathIcon,
.pathPrimary .pathIcon { color: var(--blue); }

.pathName {
  font-family: 'Syne', sans-serif;
  font-weight: 700;
  font-size: 1.45rem;
  letter-spacing: -0.01em;
  margin-top: 6px;
}

.pathDesc {
  color: rgba(255,255,255,0.58);
  font-size: 0.95rem;
  line-height: 1.55;
  max-width: 34ch;
}

.pathCta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  padding-top: 18px;
  font-weight: 600;
  font-size: 0.9rem;
  color: #fff;
}

.pathArrow { transition: transform 0.25s ease; }
.path:hover .pathArrow,
.path:focus-visible .pathArrow { transform: translateX(5px); }

/* ── STATS BAR (live numbers) ── */
.statsBar {
  background: var(--navy);
  border-top: 1px solid rgba(255,255,255,0.06);
  border-bottom: 1px solid rgba(255,255,255,0.06);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px 24px;
}

.statItem {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 0 48px;
}

/* Hairline between any visible items, so hiding one never leaves a stray divider */
.statItem + .statItem { border-left: 1px solid rgba(255,255,255,0.1); }

.statIcon {
  color: var(--blue);
  flex-shrink: 0;
}

.statNum {
  display: block;
  font-family: 'Syne', sans-serif;
  font-size: 1.5rem;
  font-weight: 800;
  color: #fff;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.statLabel {
  display: block;
  font-size: 0.8rem;
  color: rgba(255,255,255,0.5);
  margin-top: 2px;
}

/* ── BROWSE BY BUDGET ── */
.budgetSection {
  background: var(--bg);
  padding: 72px 0;
}

.sectionHeading {
  font-family: 'Syne', sans-serif;
  font-weight: 800;
  font-size: 1.1rem;
  letter-spacing: 0.1em;
  color: var(--text-1);
  text-align: center;
  margin-bottom: 36px;
}

.budgetGrid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 16px;
}

.budgetCard {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  transition: transform 0.2s;
}
.budgetCard:hover { transform: translateY(-4px); }

.budgetImgWrap {
  width: 100%;
  aspect-ratio: 4/3;
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--bg-3);
}

.budgetImg {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}
.budgetCard:hover .budgetImg { transform: scale(1.05); }

.budgetLabel {
  font-size: 0.875rem;
  color: var(--text-2);
  font-weight: 500;
  text-align: center;
}

/* ── LATEST LISTINGS ── */
.listingsSection {
  background: var(--navy);
  padding: 72px 0;
}

.sectionHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 32px;
}

.sectionHeadingLight {
  font-family: 'Syne', sans-serif;
  font-weight: 800;
  font-size: 1.1rem;
  letter-spacing: 0.1em;
  color: #fff;
}

.viewAll {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--blue);
  font-size: 0.875rem;
  font-weight: 500;
  transition: opacity 0.15s;
}
.viewAllArrow { transition: transform 0.2s ease; }
.viewAll:hover .viewAllArrow { transform: translateX(3px); }
.viewAll:hover { opacity: 0.75; }

.listingsGrid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 16px;
}

.emptyState {
  grid-column: 1 / -1;
  text-align: center;
  color: rgba(255,255,255,0.35);
  padding: 48px 0;
  font-size: 0.9rem;
}

.listingCard {
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: var(--radius-lg);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: border-color 0.2s, transform 0.2s;
}
.listingCard:hover {
  border-color: rgba(255,255,255,0.18);
  transform: translateY(-3px);
}

.listingImgWrap {
  position: relative;
  width: 100%;
  aspect-ratio: 4/3;
  display: block;
  overflow: hidden;
  background: rgba(255,255,255,0.04);
}

.listingImg {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.listingImgPlaceholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bodyBadge {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 2;
  background: rgba(15,23,42,0.85);
  color: #fff;
  font-size: 0.7rem;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 4px;
  text-transform: capitalize;
  backdrop-filter: blur(4px);
}

.listingBody {
  padding: 12px 14px;
  flex: 1;
}

.listingTitle {
  font-size: 0.875rem;
  font-weight: 600;
  color: #fff;
  margin-bottom: 4px;
}

.listingPrice {
  font-family: 'Syne', sans-serif;
  font-weight: 800;
  font-size: 1rem;
  color: #fff;
  margin-bottom: 2px;
}

.listingDealer {
  font-size: 0.75rem;
  color: rgba(255,255,255,0.4);
}

.waBtn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: #16a34a;
  color: #fff;
  font-size: 0.8rem;
  font-weight: 600;
  padding: 10px;
  text-decoration: none;
  transition: background 0.15s;
}
.waBtn:hover { background: #15803d; }

/* ── BROWSE BY BODY TYPE ── */
.bodyTypeSection {
  background: var(--navy);
  padding: 72px 0;
  border-top: 1px solid rgba(255,255,255,0.06);
}

.bodyTypeGrid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 16px;
  margin-top: 32px;
}

.bodyTypeCard {
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: var(--radius-lg);
  padding: 20px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  transition: border-color 0.2s, background 0.2s;
  text-decoration: none;
}
.bodyTypeCard:hover {
  border-color: rgba(255,255,255,0.2);
  background: rgba(255,255,255,0.07);
}

.bodyTypeImg {
  width: 100%;
  max-height: 110px;
  object-fit: contain;
  object-position: center;
}

.bodyTypeLabel {
  font-family: 'Syne', sans-serif;
  font-weight: 700;
  font-size: 0.95rem;
  color: #fff;
}

/* ── SELL CTA ── */
.sellSection {
  background: var(--navy);
  padding: 48px 0 72px;
}

.sellBanner {
  background: linear-gradient(135deg, #3d0030 0%, #6b0050 50%, #3d0030 100%);
  border-radius: 20px;
  padding: 48px;
  display: grid;
  grid-template-columns: 220px 1fr 200px;
  gap: 32px;
  align-items: center;
  overflow: hidden;
  position: relative;
}

.sellLeft {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sellTitle {
  font-family: 'Syne', sans-serif;
  font-weight: 800;
  font-size: 1.6rem;
  color: #fff;
  line-height: 1.2;
}

.sellDesc {
  color: rgba(255,255,255,0.6);
  font-size: 0.875rem;
  line-height: 1.5;
}

.sellBtn {
  display: inline-block;
  background: #ec4899;
  color: #fff;
  font-weight: 700;
  font-size: 0.9rem;
  padding: 12px 22px;
  border-radius: 8px;
  margin-top: 4px;
  transition: background 0.15s;
  align-self: flex-start;
  text-decoration: none;
}
.sellBtn:hover { background: #db2777; }

.sellSteps {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  justify-content: center;
}

.sellStep {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
  max-width: 130px;
}

.sellStep strong {
  color: #fff;
  font-size: 0.875rem;
  font-weight: 700;
}

.sellStep span {
  color: rgba(255,255,255,0.5);
  font-size: 0.75rem;
  line-height: 1.4;
}

.sellStepCircle {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: #ec4899;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Syne', sans-serif;
  font-weight: 800;
  font-size: 1.1rem;
  color: #fff;
  box-shadow: 0 0 0 4px rgba(236,72,153,0.2);
}

.sellArrow {
  display: flex;
  color: rgba(255,255,255,0.35);
  margin-top: 16px;
  flex-shrink: 0;
}

.sellCarWrap {
  display: flex;
  justify-content: flex-end;
  align-items: flex-end;
  overflow: hidden;
  height: 160px;
}

.sellCar {
  height: 100%;
  max-width: 100%;
  object-fit: contain;
  object-position: bottom right;
}

/* ── FOOTER ── */
.footer {
  background: var(--navy);
  border-top: 1px solid rgba(255,255,255,0.08);
  padding: 64px 0 0;
}

.footerGrid {
  display: grid;
  grid-template-columns: 260px repeat(4, 1fr);
  gap: 40px;
}

.footerBrand {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.footerLogo {
  align-self: flex-start;
  font-family: 'Syne', sans-serif;
  font-weight: 800;
  font-size: 1.2rem;
  color: #fff;
}

.footerTagline {
  color: rgba(255,255,255,0.4);
  font-size: 0.85rem;
  line-height: 1.5;
}

.footerSocials {
  display: flex;
  gap: 10px;
  margin-top: 4px;
}

.socialIcon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: rgba(255,255,255,0.07);
  border: 1px solid rgba(255,255,255,0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255,255,255,0.6);
  transition: background 0.15s, color 0.15s;
}
.socialIcon:hover { background: rgba(255,255,255,0.14); color: #fff; }

.footerCol {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.footerColHeading {
  font-family: 'Syne', sans-serif;
  font-weight: 700;
  font-size: 0.75rem;
  letter-spacing: 0.1em;
  color: rgba(255,255,255,0.35);
  margin-bottom: 4px;
}

.footerLink {
  color: rgba(255,255,255,0.55);
  font-size: 0.875rem;
  transition: color 0.15s;
}
.footerLink:hover { color: #fff; }

.footerPriceGrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px 20px;
}

.footerBottom {
  position: relative;
  margin-top: 48px;
  border-top: 1px solid rgba(255,255,255,0.08);
  padding: 20px 0;
  text-align: center;
  color: rgba(255,255,255,0.3);
  font-size: 0.8rem;
}

.footerAdminLink {
  position: absolute;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 10px 12px;
  color: rgba(255,255,255,0.1);
  transition: color 0.2s;
}
.footerAdminLink:hover {
  color: rgba(255,255,255,0.45);
}

/* ── TRADE-IN BADGE (homepage listing card) ── */
.tradeBadge {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  background: rgba(34, 197, 94, 0.9);
  color: #fff;
  font-size: 0.7rem;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 4px;
  letter-spacing: 0.02em;
}

/* ============================================================
   RESPONSIVE — added
   ============================================================ */

@media (max-width: 1024px) {
  .container { padding: 0 20px; }

  .paths { padding: 64px 0 56px; }
  .pathsGrid { grid-template-columns: 1fr; }
  .path + .path { border-left: none; border-top: 1px solid rgba(255,255,255,0.1); }
  .path { padding: 28px 24px; }
  .pathCta { padding-top: 6px; margin-top: 4px; }
  .statItem { padding: 0 32px; }

  .budgetGrid { grid-template-columns: repeat(3, 1fr); }
  .listingsGrid { grid-template-columns: repeat(3, 1fr); }
  .bodyTypeGrid { grid-template-columns: repeat(3, 1fr); }

  .sellBanner {
    grid-template-columns: 1fr;
    padding: 36px;
  }
  .sellCarWrap { justify-content: center; height: 130px; }
  .sellCar { object-position: center; }
  .sellSteps { flex-wrap: wrap; justify-content: flex-start; gap: 20px; }

  .footerGrid {
    grid-template-columns: repeat(2, 1fr);
    gap: 32px;
  }
  .footerBrand { grid-column: 1 / -1; }
}

/* Phone: the same design as desktop, tightened to fit. Card sections stay
   single rows that swipe sideways instead of stacking into tall grids. */
@media (max-width: 640px) {
  .container { padding: 0 16px; }

  /* Hero: cars stay solid and frame the content from below */
  .hero { min-height: 0; }
  .heroCarLeft, .heroCarRight {
    height: auto;
    max-height: 120px;
    max-width: 50%;
  }
  .heroCarLeft { left: -12px; }
  .heroCarRight { right: -12px; }
  .heroContent { width: 100%; padding: 28px 16px 120px; gap: 14px; }
  .heroHeadline { font-size: clamp(2.3rem, 11vw, 3rem); }
  .heroSearch { max-width: 100%; }
  .heroSearchInput { min-width: 0; padding: 14px 8px 14px 42px; font-size: 1rem; }
  .heroSearchInput::placeholder { font-size: 0.85rem; }
  .heroSearchBtn { padding: 14px 16px; font-size: 0.85rem; }
  .heroPills {
    align-self: stretch;
    flex-wrap: nowrap;
    justify-content: flex-start;
    overflow-x: auto;
    overscroll-behavior-y: auto;
    scrollbar-width: none;
    margin: 0 -16px;
    padding: 0 16px;
  }
  .heroPill { flex-shrink: 0; white-space: nowrap; font-size: 0.75rem; padding: 5px 12px; }

  /* Three ways in: still one panel, each path a compact row */
  .paths { padding: 36px 0; }
  .pathsHead { margin-bottom: 18px; }
  .path {
    display: grid;
    grid-template-columns: 28px 1fr 18px;
    column-gap: 14px;
    row-gap: 2px;
    align-items: center;
    padding: 16px;
  }
  .pathIndex, .pathDesc { display: none; }
  .pathIcon { grid-column: 1; margin-top: 0; }
  .pathName { grid-column: 2; margin-top: 0; font-size: 1.05rem; }
  .pathCta { grid-column: 3; margin: 0; padding: 0; font-size: 0; }

  /* Stats: one line, as on desktop */
  .statsBar { padding: 18px 8px; }
  .statItem { flex: 1; flex-direction: column; gap: 4px; padding: 0 6px; text-align: center; }
  .statNum { font-size: 1.2rem; }
  .statLabel { font-size: 0.7rem; line-height: 1.35; }

  /* Card rows: swipe sideways; the part-visible card shows there is more */
  .budgetSection, .listingsSection, .bodyTypeSection { padding: 36px 0; }
  .sectionHeading { text-align: left; margin-bottom: 16px; font-size: 0.95rem; }
  .sectionHeadingLight { font-size: 0.95rem; }
  .sectionHeader { gap: 8px; margin-bottom: 16px; }
  .viewAll { font-size: 0.8rem; white-space: nowrap; }
  .viewAllArrow { flex-shrink: 0; }

  .budgetGrid, .listingsGrid, .bodyTypeGrid {
    display: flex;
    gap: 12px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    overscroll-behavior-y: auto;
    scroll-snap-type: x mandatory;
    scroll-padding: 0 16px;
    scrollbar-width: none;
    margin-left: -16px;
    margin-right: -16px;
    padding: 0 16px;
  }
  .budgetGrid > *, .listingsGrid > *, .bodyTypeGrid > * {
    flex-shrink: 0;
    scroll-snap-align: start;
  }
  .budgetCard { width: 40%; }
  .listingCard { width: 66%; }
  .bodyTypeGrid { margin-top: 16px; }
  .bodyTypeCard { width: 38%; padding: 14px 10px; gap: 8px; }
  .emptyState { width: 100%; }

  /* Sell CTA: three steps side by side, as on desktop */
  .sellSection { padding: 24px 0 36px; }
  .sellBanner { padding: 24px 16px; border-radius: 16px; gap: 22px; }
  .sellTitle { font-size: 1.3rem; }
  .sellSteps { flex-wrap: nowrap; justify-content: space-between; gap: 8px; }
  .sellArrow { display: none; }
  .sellStep { flex: 1; max-width: none; }
  .sellStep span { display: none; }
  .sellStep strong { font-size: 0.75rem; line-height: 1.35; }
  .sellStepCircle { width: 40px; height: 40px; font-size: 0.95rem; }

  /* Footer: two columns */
  .footer { padding: 36px 0 0; }
  .footerGrid { grid-template-columns: 1fr 1fr; gap: 28px 20px; }
  .footerBrand { grid-column: 1 / -1; }
  .footerPriceGrid { grid-template-columns: 1fr; }
  .footerBottom { margin-top: 32px; padding: 16px 0; }
  .footerAdminLink { position: static; transform: none; margin-top: 8px; display: inline-flex; }
}
