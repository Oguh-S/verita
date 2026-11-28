import Link from "next/link";

const contributions = [
  {
    id: 1,
    project: "Clean Water for Every Community",
    category: "Community Development",
    amount: "0.01 SOL",
    date: "Demo transaction",
    status: "Confirmed",
    statusClass: "contributionConfirmed",
    transaction: "Verified on Solana Devnet",
    transactionUrl:
      "https://explorer.solana.com/tx/jvTAK2J6ciRQRMncP8Z2zVyBaA7hNr2fxeo3oSReT9ST8ZiVhLn8CazYwYKqipRjX6MfpFohDXiFzT9FeNWnd4K?cluster=devnet",
  },
];

export default function ContributionsPage() {
  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome">
        <div>
          <span className="dashboardEyebrow">
            YOUR GENEROSITY MATTERS
          </span>
          <h1>My Contributions</h1>
          <p>
            Follow your contributions and see how they support meaningful
            projects.
          </p>
        </div>

        <Link href="/projects" className="dashboardPrimaryButton">
          Support a project <span>→</span>
        </Link>
      </section>

      <section className="contributionSummary">
        <article className="contributionStat contributionStatGreen">
          <span>Total contributed</span>
          <strong>0.01 SOL</strong>
          <small>Across your recorded contributions</small>
        </article>

        <article className="contributionStat contributionStatGold">
          <span>Projects supported</span>
          <strong>01</strong>
          <small>Projects you've contributed to</small>
        </article>

        <article className="contributionStat contributionStatCoral">
          <span>Confirmed transactions</span>
          <strong>01</strong>
          <small>Verified on Solana Devnet</small>
        </article>
      </section>

      <section className="contributionSection">
        <div className="contributionHeading">
          <div>
            <h2>Contribution history</h2>
            <p>A record of the support you've given to projects.</p>
          </div>

          <span className="projectCount">01 CONTRIBUTION</span>
        </div>

        <div className="contributionList">
          {contributions.map((item) => (
            <article className="contributionCard" key={item.id}>
              <div className="contributionCardTop">
                <div className="contributionProjectIcon">↗</div>

                <div className="contributionProjectInfo">
                  <span>{item.category}</span>
                  <h3>{item.project}</h3>
                  <small>{item.date}</small>
                </div>

                <div className="contributionAmount">
                  <strong>{item.amount}</strong>
                  <span className={item.statusClass}>
                    <i /> {item.status}
                  </span>
                </div>
              </div>

              <div className="contributionTransaction">
                <div>
                  <span>TRANSACTION STATUS</span>
                  <strong>{item.transaction}</strong>
                  <a
                    href={item.transactionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-block",
                      marginTop: "6px",
                      color: "inherit",
                      textDecoration: "underline",
                      fontSize: "13px",
                    }}
                  >
                    View on Solana Explorer ↗
                  </a>
                </div>

                <span className="verifiedLabel">✓ Verified</span>
              </div>

              <div className="contributionCardFooter">
                <Link href={`/projects/${item.id}`}>
                  View supported project →
                </Link>

                <span>Project #{item.id}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="contributionNote">
        <span>✦</span>
        <div>
          <h3>Your contributions deserve transparency.</h3>
          <p>
            Verita uses Solana to record contributions publicly and
            milestone-based escrow to help ensure funds are released
            according to approved project progress.
          </p>
        </div>
      </section>

      <footer className="dashboardFooter">
        <span>© 2026 Verita. Funding with purpose.</span>
        <Link href="/about">About Verita</Link>
      </footer>
    </div>
  );
}
