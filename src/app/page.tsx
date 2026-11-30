import type { Metadata } from "next";
import Image from "next/image";
import Script from "next/script";
import { ArrowRight, Menu, Tag } from "lucide-react";
import { LandingPreview } from "@/components/landing-preview";
import { demoCatalog } from "@/server/catalog";
import { formatSgd } from "@/domain/discovery";

export const metadata: Metadata = {
  title: "RewardDis: a reward finder for your little wins",
  description:
    "Set an SGD or MYR item budget and choose what fits your day. RewardDis helps you find up to three rewards in its guided discovery demo.",
  other: { "page-type": "software", "site-kind": "software" },
  openGraph: {
    title: "RewardDis — A reward finder for your little wins",
    description: "Your occasion, your budget, a few things that fit.",
    type: "website",
    images: [
      {
        url: "/share.jpg",
        width: 1440,
        height: 900,
        alt: "RewardDis reward finder with its orange notebook and SGD budget tag",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/icon.svg" },
};

function PrimaryAction({ large = false }: { large?: boolean }) {
  return (
    <a
      className={`btn btn--primary${large ? " btn--xl btn--wide" : ""}`}
      href="/discover"
    >
      Find my reward
      <ArrowRight className="m-arrow" aria-hidden="true" />
    </a>
  );
}

export default function Home() {
  const notebook = demoCatalog.find(
    (product) => product.id === "demo-notebook",
  )!;
  return (
    <>
      {/* Deal and brand decisions: docs/LANDING-PLAN.md. Kit runtime files are copied unchanged. */}
      <link rel="stylesheet" href="/assets/system.css" />
      <link rel="stylesheet" href="/assets/ui/base.css" />
      <link rel="stylesheet" href="/assets/ui/cards.css" />
      <link rel="stylesheet" href="/assets/motion/motion.css" />
      <link rel="stylesheet" href="/assets/layout/layout.css" />
      <link rel="stylesheet" href="/assets/moments/word-highlight/moment.css" />
      <link rel="stylesheet" href="/landing.css" />
      <script
        dangerouslySetInnerHTML={{
          __html:
            "document.documentElement.classList.add('m-enter','mo-js');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700);setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)",
        }}
      />

      <header className="nav nav--centre">
        <div className="wrap nav__bar">
          <a className="skip-link" href="#top">
            Skip to content
          </a>
          <a
            className="nav__logo landing-wordmark"
            href="#top"
            aria-label="RewardDis home"
          >
            rewarddis.
          </a>
          <nav className="nav__links" aria-label="Main navigation">
            <div className="nav__item">
              <a className="nav__link" href="#collection">
                Collection
              </a>
            </div>
            <div className="nav__item">
              <a className="nav__link" href="#journey">
                Journey
              </a>
            </div>
          </nav>
          <div className="nav__actions">
            <PrimaryAction />
          </div>
          <button
            className="nav__toggle"
            type="button"
            aria-expanded="false"
            aria-label="Open menu"
          >
            <Menu aria-hidden="true" />
          </button>
        </div>
      </header>

      <main id="top" className="landing-main">
        <section
          className="hero hero--collage"
          data-enter
          aria-labelledby="hero-h"
        >
          <div className="wrap">
            <div className="hero-text grid hero__grid">
              <div className="hero__text span-5">
                <h1 id="hero-h">A reward finder for your little wins</h1>
                <p className="hero__lead">
                  Tell RewardDis what you’re celebrating and set an item budget.
                  Get up to 3 choices from the demo collection, with a reason
                  for each.
                </p>
                <div className="btn-row">
                  <PrimaryAction />
                  <a className="btn btn--secondary" href="#collection">
                    See the collection
                  </a>
                </div>
                <p className="hero__proof">Singapore & Malaysia · SGD / MYR</p>
              </div>
              <div
                className="hero__art span-6 start-7"
                role="img"
                aria-label="Singapore example: RewardDis shows a pocket notebook at S$18 within an S$40 item budget"
              >
                <div
                  className="ly-piece ly-piece--main hero-reward-window ui"
                  aria-hidden="true"
                >
                  <div className="hero-window-bar">
                    <span>rewarddis.</span>
                    <span>Singapore demo · SGD</span>
                  </div>
                  <div className="hero-window-content">
                    <div className="hero-window-heading">
                      A few things that fit
                    </div>
                    <div className="hero-notebook">
                      <Image
                        src="/images/rewards/notebook.webp"
                        width={640}
                        height={640}
                        alt=""
                        sizes="(max-width: 1023px) 60vw, 35vw"
                        priority
                        unoptimized
                      />
                    </div>
                    <div className="hero-window-title">
                      <span>{notebook.title}</span>
                      <span>{formatSgd(notebook.priceMinor)}</span>
                    </div>
                    <p>Room for your next idea</p>
                  </div>
                </div>
                <div
                  className="ly-piece ly-piece--note hero-budget-ticket"
                  aria-hidden="true"
                >
                  <Tag />
                  <div>
                    <span>Item budget</span>
                    <strong>S$40.00</strong>
                    <small>A little celebration</small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          className="section collection-section"
          id="collection"
          aria-labelledby="collection-h"
        >
          <div className="wrap">
            <div className="grid section-head">
              <h2 className="span-5" id="collection-h">
                Your budget shapes the shortlist
              </h2>
              <p className="span-6 start-7">
                Change the item budget to see which rewards fit your
                preferences.
              </p>
            </div>
            <LandingPreview catalog={demoCatalog} />
          </div>
        </section>

        <section
          className="section journey-section"
          id="journey"
          aria-labelledby="journey-h"
          data-moment="word-highlight"
        >
          <div className="wrap">
            <div className="section-head">
              <h2 id="journey-h">From occasion to three choices</h2>
            </div>
            <div className="grid journey-content">
              <div className="span-6 journey-copy">
                <p className="mo-wh__text">
                  Tell us what you’re celebrating. Choose a budget and a
                  direction. Get up to three rewards that fit your day.
                </p>
                <p className="journey-note">
                  Keep a memory, improve the everyday, or try a creative
                  routine. You can change your preferences as you go.
                </p>
              </div>
              <div className="span-6 start-7 journey-art" data-visual>
                <Image
                  src="/images/rewards/paint.webp"
                  width={640}
                  height={640}
                  alt="A watercolour starter set with a brush and six colours"
                  sizes="(max-width: 1023px) 70vw, 45vw"
                  unoptimized
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer
        className="footer closing footer--statement"
        id="demo"
        aria-labelledby="close-h"
      >
        <div className="wrap">
          <div className="closing__cta close--type">
            <div className="section-head">
              <h2 id="close-h">Your next reward starts with you</h2>
              <p>
                Choose an occasion and a budget. The guided flow takes it from
                there.
              </p>
            </div>
            <PrimaryAction large />
          </div>
          <div className="closing__links">
            <div className="grid footer-info">
              <div className="span-4">
                <a className="nav__logo landing-wordmark" href="#top">
                  rewarddis.
                </a>
                <nav aria-label="Footer navigation">
                  <a href="#collection">Collection</a>
                  <a href="#journey">Journey</a>
                </nav>
              </div>
              <div className="span-4">
                <h3>Can I buy these rewards?</h3>
                <p>
                  This page shows fictional demo products. Choosing a reward
                  does not place an order. Connected marketplace listings open
                  on Shopee or Lazada.
                </p>
              </div>
              <div className="span-4">
                <h3>Do I need an account?</h3>
                <p>
                  No account is needed. Your demo session lasts 30 minutes, and
                  you can delete it from the discovery page.
                </p>
              </div>
            </div>
            <div className="footer__legal">
              <span>RewardDis · 2026</span>
              <span>Singapore · SGD / Malaysia · MYR</span>
              <span>Product illustrations generated for RewardDis</span>
            </div>
          </div>
        </div>
      </footer>
      <Script
        src="/assets/system.js"
        type="module"
        strategy="afterInteractive"
      />
      <Script
        src="/assets/layout/layout.js"
        type="module"
        strategy="afterInteractive"
      />
      <Script
        src="/assets/motion/motion.js"
        type="module"
        strategy="afterInteractive"
      />
    </>
  );
}
