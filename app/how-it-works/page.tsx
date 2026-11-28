export default function HowItWorksPage() {
  return (
    <main>
      {/* NAVIGATION */}
      <nav className="navbar">
        <a href="/" className="logo">
          verita<span>.</span>
        </a>

        <div className="navLinks">
          <a href="/about">About</a>
          <a href="/projects">Explore projects</a>
          <a href="/how-it-works">How it works</a>
        </div>

        <div className="navActions">
          <a href="/login" className="loginButton">Log in</a>
          <a href="/register" className="navButton">
            Get involved ↗
          </a>
        </div>
      </nav>

      {/* HERO */}
      <section className="howHero">
        <div className="howHeroContent">
          <span className="eyebrow darkEyebrow">
            HOW VERITA WORKS
          </span>

          <h1>
            From good ideas
            <span> to real impact.</span>
          </h1>

          <p>
            We connect project creators, contributors and
            reviewers through a transparent funding process
            designed to turn meaningful ideas into measurable
            community impact.
          </p>

          <a href="/projects" className="limeButton">
            Explore projects ↗
          </a>
        </div>

        <div className="howHeroImage" />
      </section>

      {/* PROCESS INTRO */}
      <section className="howIntro">
        <span className="eyebrow darkEyebrow">
          THE PROCESS
        </span>

        <h2>
          Four steps. One transparent journey.
        </h2>

        <p>
          Every project follows a structured process that
          connects funding to progress and accountability.
        </p>
      </section>

      {/* PROCESS STEPS */}
      <section className="howSteps">
        <article className="howStep">
          <div className="howStepImage stepImageOne" />

          <div className="howStepContent">
            <span className="howStepNumber">01</span>

            <span className="eyebrow darkEyebrow">
              PROJECT SUBMISSION
            </span>

            <h3>It starts with an idea.</h3>

            <p>
              Project creators submit their initiatives with
              a clear description, funding target, proposed
              milestones and supporting documents.
            </p>

            <span className="howStepTag">
              CREATORS SUBMIT PROJECTS
            </span>
          </div>
        </article>

        <article className="howStep reverseStep">
          <div className="howStepImage stepImageTwo" />

          <div className="howStepContent">
            <span className="howStepNumber">02</span>

            <span className="eyebrow darkEyebrow">
              AI-ASSISTED ASSESSMENT
            </span>

            <h3>Evidence builds confidence.</h3>

            <p>
              Firecrawl and AI help examine project proposals
              and available public evidence. Assessment reports
              support human reviewers in evaluating project
              credibility and completeness.
            </p>

            <span className="howStepTag">
              AI ASSISTS. HUMANS DECIDE.
            </span>
          </div>
        </article>

        <article className="howStep">
          <div className="howStepImage stepImageThree" />

          <div className="howStepContent">
            <span className="howStepNumber">03</span>

            <span className="eyebrow darkEyebrow">
              SECURE CONTRIBUTIONS
            </span>

            <h3>Support what matters.</h3>

            <p>
              Contributors choose projects they believe in
              and contribute SOL through Verita's Solana
              smart-contract escrow system. Contributions
              are recorded on the blockchain.
            </p>

            <span className="howStepTag">
              POWERED BY SOLANA
            </span>
          </div>
        </article>

        <article className="howStep reverseStep">
          <div className="howStepImage stepImageFour" />

          <div className="howStepContent">
            <span className="howStepNumber">04</span>

            <span className="eyebrow darkEyebrow">
              MILESTONE VERIFICATION
            </span>

            <h3>Progress before release.</h3>

            <p>
              As projects progress, authorised reviewers
              evaluate milestone completion. Once the required
              approvals are obtained, the smart contract
              releases the allocated funds.
            </p>

            <span className="howStepTag">
              ACCOUNTABILITY AT EVERY STAGE
            </span>
          </div>
        </article>
      </section>

      {/* TECHNOLOGY SECTION */}
      <section className="howTechnology">
        <div className="howTechnologyHeading">
          <span className="eyebrow">
            THE TECHNOLOGY
          </span>

          <h2>
            Trust powered by
            <span> technology.</span>
          </h2>

          <p>
            Verita combines blockchain transparency, AI-assisted
            assessment and organised project evidence to create
            a more accountable funding experience.
          </p>
        </div>

        <div className="howTechnologyGrid">
          <article>
            <div className="technologyIcon">◎</div>
            <h3>Solana</h3>
            <p>
              Smart-contract escrow, on-chain contributions
              and milestone-based fund releases.
            </p>
          </article>

          <article>
            <div className="technologyIcon">✳</div>
            <h3>Firecrawl + AI</h3>
            <p>
              Public evidence gathering and AI-assisted
              proposal assessment.
            </p>
          </article>

          <article>
            <div className="technologyIcon">▤</div>
            <h3>Supabase</h3>
            <p>
              Organised project records, documents,
              supporting evidence and assessment reports.
            </p>
          </article>
        </div>
      </section>

      {/* TRANSPARENCY BANNER */}
      <section className="howTransparency">
        <div>
          <span className="eyebrow">
            BUILT AROUND ACCOUNTABILITY
          </span>

          <h2>
            Every contribution should tell a story of impact.
          </h2>

          <p>
            From the first contribution to the final milestone,
            Verita is designed to make project progress easier
            to follow and funding activity easier to verify.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="howCTA">
        <span className="eyebrow darkEyebrow">
          YOUR SUPPORT MATTERS
        </span>

        <h2>
          Ready to support a meaningful idea?
        </h2>

        <p>
          Explore community projects and discover opportunities
          to make a difference.
        </p>

        <a href="/projects" className="limeButton">
          Explore projects ↗
        </a>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footerMain">
          <div>
            <a href="/" className="logo footerLogo">
              verita<span>.</span>
            </a>

            <p>
              Funding good ideas.<br />
              Making impact visible.
            </p>
          </div>
        </div>

        <div className="footerBottom">
          <span>
            © 2026 Verita. Built for meaningful impact.
          </span>
        </div>
      </footer>
    </main>
  );
}
