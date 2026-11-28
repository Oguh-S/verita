
import Link from "next/link";

const milestones = [
  {
    id: 1,
    project: "Clean Water for Every Community",
    title: "Community assessment and planning",
    description:
      "Initial community assessment, project planning and identification of suitable water sources.",
    amount: "0.01 SOL",
    approvals: "2 of 3 reviewers",
    status: "Released",
    statusClass: "milestoneReleased",
    progress: 100,
  },
  {
    id: 2,
    project: "Clean Water for Every Community",
    title: "Water source development",
    description:
      "Development and preparation of the selected water source for the community.",
    amount: "Pending allocation",
    approvals: "Awaiting funding",
    status: "Upcoming",
    statusClass: "milestoneUpcoming",
    progress: 0,
  },
  {
    id: 3,
    project: "Clean Water for Every Community",
    title: "Installation and final delivery",
    description:
      "Installation, final inspection and delivery of the completed water project.",
    amount: "Pending allocation",
    approvals: "Awaiting funding",
    status: "Upcoming",
    statusClass: "milestoneUpcoming",
    progress: 0,
  },
];

export default function MilestonesPage() {
  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome">
        <div>
          <span className="dashboardEyebrow">
            PROJECT ACCOUNTABILITY
          </span>
          <h1>Milestones</h1>
          <p>
            Track project progress, reviewer approvals and milestone
            fund releases.
          </p>
        </div>

        <Link href="/projects" className="dashboardPrimaryButton">
          Explore projects <span>→</span>
        </Link>
      </section>

      <section className="milestoneSummary">
        <article className="milestoneStat">
          <span>Total milestones</span>
          <strong>03</strong>
          <small>Across your recorded projects</small>
        </article>

        <article className="milestoneStat milestoneStatGold">
          <span>Released</span>
          <strong>01</strong>
          <small>Successfully approved and released</small>
        </article>

        <article className="milestoneStat milestoneStatCoral">
          <span>Upcoming</span>
          <strong>02</strong>
          <small>Awaiting project funding</small>
        </article>
      </section>

      <section className="milestonesSection">
        <div className="milestonesHeading">
          <div>
            <h2>Milestone activity</h2>
            <p>
              Follow the progress and funding status of project milestones.
            </p>
          </div>

          <span className="projectCount">03 MILESTONES</span>
        </div>

        <div className="milestoneList">
          {milestones.map((milestone) => (
            <article className="milestoneCard" key={milestone.id}>
              <div className="milestoneCardTop">
                <div className="milestoneNumber">
                  {String(milestone.id).padStart(2, "0")}
                </div>

                <div className="milestoneDetails">
                  <span>{milestone.project}</span>
                  <h3>{milestone.title}</h3>
                  <p>{milestone.description}</p>
                </div>

                <span className={milestone.statusClass}>
                  {milestone.status}
                </span>
              </div>

              <div className="milestoneProgress">
                <div className="milestoneProgressHeading">
                  <span>Milestone completion</span>
                  <strong>{milestone.progress}%</strong>
                </div>

                <div className="milestoneProgressTrack">
                  <div
                    className="milestoneProgressFill"
                    style={{ width: `${milestone.progress}%` }}
                  />
                </div>
              </div>

              <div className="milestoneMeta">
                <div>
                  <span>FUNDING</span>
                  <strong>{milestone.amount}</strong>
                </div>

                <div>
                  <span>REVIEW APPROVAL</span>
                  <strong>{milestone.approvals}</strong>
                </div>
              </div>

              <div className="milestoneFooter">
                <div className="milestoneFooterLinks">
                  <Link href="/projects/1">
                    View project details →
                  </Link>

                  {milestone.id === 1 && (
                    <Link href="/dashboard/milestones/review">
                      Review milestone →
                    </Link>
                  )}
                </div>

                <span>Milestone #{milestone.id}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="milestoneNote">
        <span>✦</span>
        <div>
          <h3>How milestone releases work</h3>
          <p>
            Project funds are held in Solana escrow. Authorised reviewers
            assess milestone progress, and funds are released when the
            required approval threshold is reached.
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
