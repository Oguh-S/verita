"use client";

import Link from "next/link";
import { useDashboardRole } from "./role-context";

const dashboardData = {
  creator: {
    eyebrow: "YOUR IMPACT STARTS HERE",
    title: "Welcome, Project Creator!",
    description:
      "Track your projects, funding progress, milestones and AI assessment reports.",
    button: "Create a project",
    buttonLink: "/dashboard/projects/new",
    stats: [
      { label: "My Projects", value: "01", note: "Projects you're managing", color: "statLime", icon: "▣" },
      { label: "Funding Raised", value: "0.01 SOL", note: "Recorded contributions", color: "statGold", icon: "↗" },
      { label: "Active Milestones", value: "02", note: "Awaiting future progress", color: "statCoral", icon: "◷" },
      { label: "Completed Milestones", value: "01", note: "Successfully released", color: "statNavy", icon: "✓" },
    ],
    activityTitle: "Project activity",
    activities: [
      { title: "Contribution received", description: "Clean Water for Every Community", amount: "+0.01 SOL", icon: "↗", color: "activityGreen" },
      { title: "Milestone successfully released", description: "Community assessment and planning", amount: "Completed", icon: "✓", color: "activityGold" },
    ],
    panelTitle: "Keep your project moving forward.",
    panelDescription:
      "Monitor your milestones, submit evidence and keep your supporters informed.",
    panelButton: "Manage projects",
    panelLink: "/dashboard/projects",
    featuredTitle: "Your featured project",
  },

  donor: {
    eyebrow: "YOUR CONTRIBUTIONS CREATE CHANGE",
    title: "Welcome, Community Donor!",
    description:
      "Follow the projects you support and keep track of your contributions.",
    button: "Explore projects",
    buttonLink: "/projects",
    stats: [
      { label: "Projects Supported", value: "01", note: "Projects you've supported", color: "statLime", icon: "▣" },
      { label: "Total Contributions", value: "0.01 SOL", note: "Recorded contributions", color: "statGold", icon: "↗" },
      { label: "Verified Receipts", value: "01", note: "On-chain transactions", color: "statCoral", icon: "✓" },
      { label: "Milestones Released", value: "01", note: "Successfully completed", color: "statNavy", icon: "◷" },
    ],
    activityTitle: "Your contribution history",
    activities: [
      { title: "Contribution recorded", description: "Clean Water for Every Community", amount: "0.01 SOL", icon: "↗", color: "activityGreen" },
      { title: "Milestone successfully released", description: "Community assessment and planning", amount: "Completed", icon: "✓", color: "activityGold" },
    ],
    panelTitle: "Your support can change a community.",
    panelDescription:
      "Discover meaningful initiatives and follow how your contributions make an impact.",
    panelButton: "Discover projects",
    panelLink: "/projects",
    featuredTitle: "Project you supported",
  },

  reviewer: {
    eyebrow: "REVIEW WORKSPACE",
    title: "Welcome, Project Reviewer!",
    description:
      "Evaluate project proposals, verify milestone evidence and support accountable funding.",
    button: "Review projects",
    buttonLink: "/dashboard/reviews",
    stats: [
      { label: "Assigned Projects", value: "03", note: "Projects in your queue", color: "statLime", icon: "▣" },
      { label: "Pending Reviews", value: "02", note: "Awaiting your assessment", color: "statGold", icon: "◷" },
      { label: "Milestone Approvals", value: "01", note: "Awaiting verification", color: "statCoral", icon: "✓" },
      { label: "Completed Reviews", value: "04", note: "Reviews submitted", color: "statNavy", icon: "↗" },
    ],
    activityTitle: "Review activity",
    activities: [
      { title: "Project submitted for review", description: "Community development initiative", amount: "Pending", icon: "◷", color: "activityGold" },
      { title: "Milestone verification completed", description: "Community assessment and planning", amount: "Approved", icon: "✓", color: "activityGreen" },
    ],
    panelTitle: "Every review strengthens accountability.",
    panelDescription:
      "Examine submitted evidence and make informed decisions on project milestones.",
    panelButton: "Open review queue",
    panelLink: "/dashboard/reviews",
    featuredTitle: "Project awaiting attention",
  },

  admin: {
    eyebrow: "PLATFORM MANAGEMENT",
    title: "Welcome, Administrator!",
    description:
      "Monitor platform activity, oversee projects and maintain accountability.",
    button: "Manage projects",
    buttonLink: "/dashboard/admin/projects",
    stats: [
      { label: "Registered Users", value: "04", note: "Sample account records", color: "statLime", icon: "♙" },
      { label: "Total Projects", value: "06", note: "Projects in this preview", color: "statGold", icon: "▣" },
      { label: "Pending Reviews", value: "05", note: "Projects awaiting review", color: "statCoral", icon: "◷" },
      { label: "Funds Tracked", value: "0.01 SOL", note: "Recorded on-chain demo contribution", color: "statNavy", icon: "↗" },
    ],
    activityTitle: "Platform activity",
    activities: [
      { title: "Public project directory updated", description: "Six projects available on Verita", amount: "06", icon: "▣", color: "activityGold" },
      { title: "Milestone funds successfully released", description: "Clean Water for Every Community", amount: "0.01 SOL", icon: "✓", color: "activityGreen" },
    ],
    panelTitle: "Maintain trust across the platform.",
    panelDescription:
      "Oversee project activity and review operations to keep community funding transparent.",
    panelButton: "Monitor projects",
    panelLink: "/dashboard/admin/projects",
    featuredTitle: "Platform project spotlight",
  },
};

export default function DashboardPage() {
  const { role } = useDashboardRole();
  const data = dashboardData[role];

  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome">
        <div>
          <span className="dashboardEyebrow">{data.eyebrow}</span>
          <h1>{data.title}</h1>
          <p>{data.description}</p>
          <small>Development preview · Sample dashboard data</small>
        </div>

        <Link href={data.buttonLink} className="dashboardPrimaryButton">
          {data.button} <span>→</span>
        </Link>
      </section>

      <section className="dashboardStats">
        {data.stats.map((stat) => (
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
              <span className="dashboardEyebrow">LATEST UPDATES</span>
              <h2>{data.activityTitle}</h2>
            </div>

            <Link
              href={
                role === "donor"
                  ? "/dashboard/contributions"
                  : role === "reviewer"
                    ? "/dashboard/reviews"
                    : role === "admin"
                      ? "/dashboard/admin/projects"
                      : "/dashboard/projects"
              }
            >
              View all →
            </Link>
          </div>

          <div className="activityList">
            {data.activities.map((activity, index) => (
              <div className="activityItem" key={index}>
                <div className={`activityIcon ${activity.color}`}>
                  {activity.icon}
                </div>

                <div className="activityDetails">
                  <strong>{activity.title}</strong>
                  <p>{activity.description}</p>
                  <small>Recent activity</small>
                </div>

                <span className="activityAmount">{activity.amount}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="dashboardPanel impactPanel">
          <span className="dashboardEyebrow">VERITA COMMUNITY</span>
          <h2>{data.panelTitle}</h2>
          <p>{data.panelDescription}</p>

          <Link href={data.panelLink} className="impactButton">
            {data.panelButton} <span>→</span>
          </Link>

          <div className="impactDecoration">V.</div>
        </div>
      </section>

      <section className="dashboardPanel featuredProject">
        <div className="dashboardPanelHeading">
          <div>
            <span className="dashboardEyebrow">PROJECT SPOTLIGHT</span>
            <h2>{data.featuredTitle}</h2>
          </div>

          <Link href="/projects">Explore projects →</Link>
        </div>

        <div className="featuredProjectContent">
          <div
            className="featuredProjectImage"
            role="img"
            aria-label="Clean water project"
          />

          <div className="featuredProjectInfo">
            <span className="projectTag">COMMUNITY DEVELOPMENT</span>

            <h3>Clean Water for Every Community</h3>

            <p>
              Improving access to safe and reliable drinking water for
              underserved communities.
            </p>

            <div className="featuredProgress">
              <div className="featuredProgressBar">
                <span style={{ width: "0.2%" }} />
              </div>

              <div>
                <strong>0.01 SOL raised</strong>
                <span>5 SOL goal</span>
              </div>
            </div>

            <Link href="/projects/1" className="featuredProjectLink">
              View project details →
            </Link>
          </div>
        </div>
      </section>

      <footer className="dashboardFooter">
        <span>© 2026 Verita. Funding with purpose.</span>
        <Link href="/about">About Verita</Link>
      </footer>
    </div>
  );
}
