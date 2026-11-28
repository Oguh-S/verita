
import Link from "next/link";

const platformStats = [
  {
    label: "Registered Users",
    value: "04",
    note: "Sample account records",
    color: "statLime",
    icon: "♙",
  },
  {
    label: "Total Projects",
    value: "06",
    note: "Projects in this preview",
    color: "statGold",
    icon: "▣",
  },
  {
    label: "Pending Reviews",
    value: "05",
    note: "Projects awaiting review",
    color: "statCoral",
    icon: "◷",
  },
  {
    label: "Funds Tracked",
    value: "0.01 SOL",
    note: "Recorded on-chain demo contribution",
    color: "statNavy",
    icon: "↗",
  },
];

const recentProjects = [
  {
    id: 1,
    name: "Clean Water for Every Community",
    creator: "Community Impact Initiative",
    funding: "0.01 / 5 SOL",
    status: "Fundraising",
    statusClass: "contributionConfirmed",
  },
  {
    id: 2,
    name: "Creating Opportunities Through Education",
    creator: "Future Leaders Foundation",
    funding: "0 / 3 SOL",
    status: "Under review",
    statusClass: "reviewPending",
  },
  {
    id: 3,
    name: "A Greener Future Starts Today",
    creator: "Green Future Initiative",
    funding: "0 / 4 SOL",
    status: "Under review",
    statusClass: "reviewPending",
  },
  {
    id: 4,
    name: "Community Health Outreach",
    creator: "Health Access Network",
    funding: "0 / 20 SOL",
    status: "Under review",
    statusClass: "reviewPending",
  },
  {
    id: 5,
    name: "Youth Skills Development",
    creator: "Next Generation Initiative",
    funding: "0 / 10 SOL",
    status: "Under review",
    statusClass: "reviewPending",
  },
  {
    id: 6,
    name: "Food Support for Vulnerable Families",
    creator: "Community Care Initiative",
    funding: "0 / 8 SOL",
    status: "Under review",
    statusClass: "reviewPending",
  },
];

const reviewers = [
  {
    name: "Reviewer One",
    wallet: "6JNJ...jxRA",
    assignments: "03 projects",
    status: "Active",
  },
  {
    name: "Reviewer Two",
    wallet: "AWiB...5ctHB",
    assignments: "02 projects",
    status: "Active",
  },
  {
    name: "Reviewer Three",
    wallet: "3SML...biDm",
    assignments: "01 project",
    status: "Active",
  },
];

export default function AdminDashboardPage() {
  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome">
        <div>
          <span className="dashboardEyebrow">
            PLATFORM CONTROL CENTRE
          </span>
          <h1>Administrator Workspace</h1>
          <p>
            Monitor platform activity, oversee projects and maintain
            accountability across Verita.
          </p>
          <small>
            Development preview · Sample platform records
          </small>
        </div>

        <Link
          href="/dashboard/reviews"
          className="dashboardPrimaryButton"
        >
          View pending reviews <span>→</span>
        </Link>
      </section>

      <section className="dashboardStats">
        {platformStats.map((stat) => (
          <article
            className={`dashboardStatCard ${stat.color}`}
            key={stat.label}
          >
            <div className="statIcon">{stat.icon}</div>
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
            <small>{stat.note}</small>
          </article>
        ))}
      </section>

      <section className="dashboardGrid">
        <div className="dashboardPanel activityPanel">
          <div className="dashboardPanelHeading">
            <div>
              <span className="dashboardEyebrow">
                PLATFORM MONITORING
              </span>
              <h2>Recent platform activity</h2>
            </div>
          </div>

          <div className="activityList">
            <div className="activityItem">
              <div className="activityIcon activityGreen">▣</div>
              <div className="activityDetails">
                <strong>Public project directory updated</strong>
                <p>Six projects available on Verita</p>
                <small>Development preview</small>
              </div>
              <span className="activityAmount">06</span>
            </div>

            <div className="activityItem">
              <div className="activityIcon activityGold">✓</div>
              <div className="activityDetails">
                <strong>Milestone funds successfully released</strong>
                <p>Clean Water for Every Community</p>
                <small>Verified demo transaction · Solana</small>
              </div>
              <span className="activityAmount">0.01 SOL</span>
            </div>

            <div className="activityItem">
              <div className="activityIcon activityGreen">♙</div>
              <div className="activityDetails">
                <strong>Reviewer management</strong>
                <p>Three reviewer positions configured</p>
                <small>Development preview</small>
              </div>
              <span className="activityAmount">03</span>
            </div>
          </div>
        </div>

        <div className="dashboardPanel impactPanel">
          <span className="dashboardEyebrow">
            PLATFORM INTEGRITY
          </span>

          <h2>Transparency builds lasting trust.</h2>

          <p>
            Keep track of project submissions, reviewer activity and
            funding operations across the platform.
          </p>

          <Link href="/transparency" className="impactButton">
            View transparency <span>→</span>
          </Link>

          <div className="impactDecoration">V.</div>
        </div>
      </section>

      <section className="dashboardPanel adminManagementPanel">
        <div className="dashboardPanelHeading">
          <div>
            <span className="dashboardEyebrow">
              PROJECT OVERSIGHT
            </span>
            <h2>All platform projects</h2>
          </div>

          <Link href="/dashboard/admin/projects">
            View project directory →
          </Link>
        </div>

        <div className="adminTableWrapper">
          <table className="adminManagementTable">
            <thead>
              <tr>
                <th>Project</th>
                <th>Creator</th>
                <th>Funding</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {recentProjects.map((project) => (
                <tr key={project.id}>
                  <td>
                    <strong>{project.name}</strong>
                  </td>
                  <td>{project.creator}</td>
                  <td>{project.funding}</td>
                  <td>
                    <span
                      className={`adminStatus ${project.statusClass}`}
                    >
                      {project.status}
                    </span>
                  </td>
                  <td>
                    <Link href={`/projects/${project.id}`}>
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="dashboardPanel adminManagementPanel">
        <div className="dashboardPanelHeading">
          <div>
            <span className="dashboardEyebrow">
              REVIEWER OVERSIGHT
            </span>
            <h2>Assigned reviewers</h2>
          </div>

          <Link href="/dashboard/admin/reviewers">
            Manage reviewers →
          </Link>
        </div>

        <div className="adminReviewerList">
          {reviewers.map((reviewer) => (
            <div
              className="adminReviewerItem"
              key={reviewer.wallet}
            >
              <div className="adminReviewerAvatar">
                {reviewer.name.charAt(0)}
              </div>

              <div className="adminReviewerInfo">
                <strong>{reviewer.name}</strong>
                <small>{reviewer.wallet}</small>
              </div>

              <span>{reviewer.assignments}</span>

              <span className="adminStatus contributionConfirmed">
                {reviewer.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      <footer className="dashboardFooter">
        <span>© 2026 Verita. Funding with purpose.</span>
        <Link href="/about">About Verita</Link>
      </footer>
    </div>
  );
}
