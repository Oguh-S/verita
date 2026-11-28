import Link from "next/link";

const transactions = [
  {
    type: "Project contribution",
    project: "Clean Water for Every Community",
    amount: "+0.01 SOL",
    status: "Confirmed",
    signature:
      "Contribution recorded on Solana Devnet",
  },
  {
    type: "Milestone fund release",
    project: "Clean Water for Every Community",
    amount: "-0.01 SOL",
    status: "Released",
    signature:
      "jvTAK2J6ciRQRMncP8Z2zVyBaA7hNr2fxeo3oSReT9ST8ZiVhLn8CazYwYKqipRjX6MfpFohDXiFzT9FeNWnd4K",
  },
];

export default function TransparencyPage() {
  return (
    <main className="transparencyPage">
      <nav className="transparencyNav">
        <Link href="/" className="dashboardLogo">
          verita<span>.</span>
        </Link>

        <div className="transparencyNavLinks">
          <Link href="/">Home</Link>
          <Link href="/projects">Explore projects</Link>
          <Link href="/about">About</Link>
          <Link href="/how-it-works">How it works</Link>
        </div>

        <Link href="/projects" className="transparencyNavButton">
          Explore projects →
        </Link>
      </nav>

      <section className="transparencyHero">
        <div className="transparencyHeroContent">
          <span className="transparencyEyebrow">
            OPEN BOOK. REAL IMPACT.
          </span>
          <h1>
            Every contribution.
            <br />
            <span>Accounted for.</span>
          </h1>
          <p>
            See how funds enter projects, remain protected in Solana
            escrow, and are released when milestone requirements
            receive the necessary approvals.
          </p>
          <span className="transparencyNetwork">
            <span />
            SOLANA DEVNET · DEMONSTRATION DATA
          </span>
        </div>

        <div className="transparencyHeroVisual">
          <div className="transparencyVisualTop">
            <span>VERITA FUND FLOW</span>
            <span>01 / 03</span>
          </div>

          <div className="fundFlowStep">
            <span className="fundFlowIcon">↗</span>
            <div>
              <strong>Contribution</strong>
              <small>Funds enter the project vault</small>
            </div>
            <span className="fundFlowCheck">✓</span>
          </div>

          <div className="fundFlowLine" />

          <div className="fundFlowStep">
            <span className="fundFlowIcon goldFlow">▣</span>
            <div>
              <strong>Secure escrow</strong>
              <small>Funds remain protected on-chain</small>
            </div>
            <span className="fundFlowCheck">✓</span>
          </div>

          <div className="fundFlowLine" />

          <div className="fundFlowStep">
            <span className="fundFlowIcon coralFlow">✓</span>
            <div>
              <strong>Milestone approval</strong>
              <small>Authorised reviewers assess progress</small>
            </div>
            <span className="fundFlowCheck">✓</span>
          </div>

          <div className="fundFlowLine" />

          <div className="fundFlowStep">
            <span className="fundFlowIcon">↑</span>
            <div>
              <strong>Fund release</strong>
              <small>Approved funds reach the recipient</small>
            </div>
            <span className="fundFlowCheck">✓</span>
          </div>
        </div>
      </section>

      <section className="transparencyContent">
        <div className="transparencySectionHeading">
          <div>
            <span className="transparencyEyebrow">THE NUMBERS</span>
            <h2>Follow the funds.</h2>
            <p>
              A demonstration snapshot of Verita's tested project
              funding lifecycle on Solana Devnet.
            </p>
          </div>
          <span className="demoSnapshot">DEVNET SNAPSHOT</span>
        </div>

        <div className="transparencyStats">
          <article className="transparencyStat statLime">
            <span>Total contributed</span>
            <strong>0.01 SOL</strong>
            <small>Recorded contributions</small>
          </article>

          <article className="transparencyStat statGold">
            <span>Total released</span>
            <strong>0.01 SOL</strong>
            <small>Approved milestone release</small>
          </article>

          <article className="transparencyStat statNavy">
            <span>Escrow balance</span>
            <strong>0.00 SOL</strong>
            <small>Remaining in project vault</small>
          </article>

          <article className="transparencyStat statCoral">
            <span>Reviewer approvals</span>
            <strong>2 of 3</strong>
            <small>Required approval threshold met</small>
          </article>
        </div>

        <section className="transparencyProject">
          <div className="transparencyProjectHeading">
            <div>
              <span className="transparencyEyebrow">PROJECT SPOTLIGHT</span>
              <h2>Clean Water for Every Community</h2>
              <p>Community Development · Project #1</p>
            </div>
            <span className="transparencyProjectStatus">
              Fundraising
            </span>
          </div>

          <div className="transparencyProjectBody">
            <div>
              <span>Funding goal</span>
              <strong>5 SOL</strong>
            </div>
            <div>
              <span>Total raised</span>
              <strong>0.01 SOL</strong>
            </div>
            <div>
              <span>Released</span>
              <strong>0.01 SOL</strong>
            </div>
            <div>
              <span>Current escrow</span>
              <strong>0.00 SOL</strong>
            </div>
          </div>

          <div className="transparencyProjectLink">
            <Link href="/projects/1">
              View project details →
            </Link>
          </div>
        </section>

        <section className="transparencyTransactions">
          <div className="transparencySectionHeading">
            <div>
              <span className="transparencyEyebrow">
                TRANSACTION HISTORY
              </span>
              <h2>Movement of funds.</h2>
              <p>
                Key transactions from the tested project lifecycle.
              </p>
            </div>
          </div>

          <div className="transparencyTableWrapper">
            <table className="transparencyTable">
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Project</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction, index) => (
                  <tr key={index}>
                    <td>
                      <strong>{transaction.type}</strong>
                      <small>{transaction.signature}</small>
                    </td>
                    <td>{transaction.project}</td>
                    <td className="transparencyAmount">
                      {transaction.amount}
                    </td>
                    <td>
                      <span className="transparencyTransactionStatus">
                        {transaction.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="transparencyPromise">
          <div>
            <span className="transparencyEyebrow">
              OUR COMMITMENT
            </span>
            <h2>Trust should be visible, not just promised.</h2>
            <p>
              Verita combines on-chain transaction records,
              milestone-based fund releases and human review to
              make community funding more accountable.
            </p>
          </div>
          <Link href="/how-it-works">
            Understand how it works →
          </Link>
        </section>
      </section>

      <footer className="transparencyFooter">
        <Link href="/" className="dashboardLogo">
          verita<span>.</span>
        </Link>
        <span>© 2026 Verita. Funding with purpose.</span>
        <Link href="/about">About Verita</Link>
      </footer>
    </main>
  );
}
