export default function AboutPage() {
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

      {/* ABOUT HERO */}
      <section className="aboutHero">
        <div className="aboutHeroContent">
          <span className="eyebrow darkEyebrow">
            ABOUT VERITA
          </span>

          <h1>
            Good ideas deserve
            <span> transparent support.</span>
          </h1>

          <p>
            Verita connects meaningful community projects with
            people who want to make a difference. We make
            community funding more transparent, accountable
            and accessible.
          </p>

          <a href="/projects" className="limeButton">
            Explore projects ↗
          </a>
        </div>

        <div className="aboutHeroImage" />
      </section>

      {/* THE PROBLEM */}
      <section className="aboutProblem">
        <div className="aboutSectionHeading">
          <span className="eyebrow darkEyebrow">
            WHY VERITA EXISTS
          </span>

          <h2>
            Good intentions need
            <span> accountability.</span>
          </h2>
        </div>

        <div className="aboutProblemContent">
          <div className="aboutProblemImage" />

          <div className="aboutText">
            <h3>The challenge with community funding</h3>

            <p>
              Across communities, people develop meaningful
              ideas that can improve lives. But turning those
              ideas into reality often requires financial support.
            </p>

            <p>
              Contributors also need confidence that their
              support is reaching the right projects and being
              used for its intended purpose.
            </p>

            <p>
              Without clear progress updates, verifiable
              transactions and accountability, trust becomes
              difficult to maintain.
            </p>
          </div>
        </div>
      </section>

      {/* OUR SOLUTION */}
      <section className="aboutSolution">
        <div className="aboutSolutionText">
          <span className="eyebrow">
            OUR APPROACH
          </span>

          <h2>
            Funding that follows
            <span> measurable impact.</span>
          </h2>

          <p>
            Verita introduces a transparent approach to
            community funding. Instead of treating contributions
            as ordinary transfers, our platform connects funding
            to project milestones and review processes.
          </p>

          <p>
            Contributors can follow project progress while
            authorised reviewers assess milestone completion
            before funds are released.
          </p>
        </div>

        <div className="aboutSolutionImage" />
      </section>

      {/* OUR THREE PILLARS */}
      <section className="aboutPillars">
        <div className="aboutSectionHeading">
          <span className="eyebrow darkEyebrow">
            WHAT POWERS VERITA
          </span>

          <h2>
            Three pillars.
            <span> One purpose.</span>
          </h2>

          <p>
            Technology and accountability working together
            to support meaningful projects.
          </p>
        </div>

        <div className="aboutPillarGrid">
          <article className="aboutPillarCard pillarGreen">
            <span className="pillarNumber">01</span>
            <h3>Solana escrow</h3>
            <p>
              Contributions are secured through a Solana
              smart contract. Funds can be released when
              authorised reviewers approve project milestones.
            </p>
            <span className="pillarTag">TRANSPARENT FUNDING</span>
          </article>

          <article className="aboutPillarCard pillarGold">
            <span className="pillarNumber">02</span>
            <h3>AI-assisted assessment</h3>
            <p>
              AI helps examine project proposals and available
              evidence, producing assessment reports to support
              informed human review.
            </p>
            <span className="pillarTag">EVIDENCE-BASED REVIEW</span>
          </article>

          <article className="aboutPillarCard pillarCoral">
            <span className="pillarNumber">03</span>
            <h3>Human accountability</h3>
            <p>
              Authorised reviewers assess project milestones
              before funds are released, helping ensure
              accountability throughout the funding process.
            </p>
            <span className="pillarTag">MILESTONE VERIFICATION</span>
          </article>
        </div>
      </section>

      {/* OUR VISION */}
      <section className="aboutVision">
        <div>
          <span className="eyebrow">
            OUR VISION
          </span>

          <h2>
            A world where every meaningful idea has a fair
            chance to create lasting impact.
          </h2>

          <p>
            We believe transparency builds trust, and trust
            makes collective action stronger.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="aboutCTA">
        <span className="eyebrow darkEyebrow">
          BE PART OF THE CHANGE
        </span>

        <h2>
          Someone's good idea could change an entire community.
        </h2>

        <p>
          Discover projects, follow their progress and become
          part of something meaningful.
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
