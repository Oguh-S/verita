"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

const reviewProjects = [
  {
    id: 2,
    title: "Creating Opportunities Through Education",
    category: "Education",
    creator: "Future Leaders Foundation",
    status: "Awaiting review",
    statusClass: "reviewPending",
    priority: "High priority",
    priorityClass: "reviewHigh",
    description:
      "Every child deserves access to quality education. This initiative aims to support underserved students with learning materials, educational resources and better learning opportunities.",
    aiResult: "Assessment pending",
  },
  {
    id: 3,
    title: "A Greener Future Starts Today",
    category: "Environment",
    creator: "Green Future Initiative",
    status: "Awaiting review",
    statusClass: "reviewPending",
    priority: "Standard",
    priorityClass: "reviewStandard",
    description:
      "A healthier planet begins with action. This initiative aims to encourage environmental restoration through tree planting, community participation and sustainable practices.",
    aiResult: "Assessment pending",
  },
  {
    id: 4,
    title: "Community Health Outreach",
    category: "Healthcare",
    creator: "Health Access Network",
    status: "Awaiting review",
    statusClass: "reviewPending",
    priority: "Standard",
    priorityClass: "reviewStandard",
    description:
      "Expanding access to basic healthcare services, health education and preventive care in underserved communities.",
    aiResult: "Assessment pending",
  },
  {
    id: 5,
    title: "Youth Skills Development",
    category: "Youth Development",
    creator: "Next Generation Initiative",
    status: "Awaiting review",
    statusClass: "reviewPending",
    priority: "Standard",
    priorityClass: "reviewStandard",
    description:
      "Equipping young people with practical digital and vocational skills for future employment.",
    aiResult: "Assessment pending",
  },
  {
    id: 6,
    title: "Food Support for Vulnerable Families",
    category: "Food Security",
    creator: "Community Care Initiative",
    status: "Awaiting review",
    statusClass: "reviewPending",
    priority: "Standard",
    priorityClass: "reviewStandard",
    description:
      "Helping vulnerable households access essential food supplies and community support.",
    aiResult: "Assessment pending",
  },
];

export default function ReviewProjectsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const filteredProjects = useMemo(() => {
    return reviewProjects.filter((project) => {
      const searchTerm = search.toLowerCase();

      const matchesSearch =
        project.title.toLowerCase().includes(searchTerm) ||
        project.creator.toLowerCase().includes(searchTerm) ||
        project.category.toLowerCase().includes(searchTerm);

      const matchesStatus =
        statusFilter === "All" || project.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [search, statusFilter]);

  const awaitingCount = reviewProjects.filter(
    (project) => project.status === "Awaiting review"
  ).length;

  const queuedCount = reviewProjects.filter(
    (project) => project.status === "Queued for review"
  ).length;

  const reviewedCount = reviewProjects.filter(
    (project) => project.status === "Reviewed"
  ).length;

  return (
    <div className="dashboardContent">
      <section className="reviewWelcome">
        <div className="reviewWelcomeContent">
          <p className="eyebrow">HUMAN REVIEW WORKSPACE</p>

          <h1>Review Projects</h1>

          <p className="reviewWelcomeDescription">
            Examine project submissions, evaluate supporting evidence
            and make informed decisions that protect community
            contributions.
          </p>
        </div>
      </section>

      <section className="reviewStats">
        <article className="reviewStat reviewStatLime">
          <span>Awaiting review</span>
          <strong>{String(awaitingCount).padStart(2, "0")}</strong>
          <small>Requires reviewer attention</small>
        </article>

        <article className="reviewStat reviewStatGold">
          <span>Queued projects</span>
          <strong>{String(queuedCount).padStart(2, "0")}</strong>
          <small>Waiting for assessment</small>
        </article>

        <article className="reviewStat reviewStatNavy">
          <span>Reviewed projects</span>
          <strong>{String(reviewedCount).padStart(2, "0")}</strong>
          <small>Decisions recorded</small>
        </article>
      </section>

      <section className="reviewSection">
        <div className="reviewSectionHeading">
          <div>
            <h2>Project submissions</h2>
            <p>
              Review submitted projects and their assessment reports.
            </p>
          </div>

          <span className="reviewDemoLabel">DEMO DATA</span>
        </div>

        <div className="adminProjectFilters">
          <input
            type="search"
            placeholder="Search by project or creator..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search review projects"
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter projects by review status"
          >
            <option value="All">All statuses</option>
            <option value="Awaiting review">Awaiting review</option>
            <option value="Queued for review">Queued for review</option>
            <option value="Reviewed">Reviewed</option>
          </select>
        </div>

        <div className="reviewProjectList">
          {filteredProjects.length > 0 ? (
            filteredProjects.map((project) => (
              <article className="reviewProjectCard" key={project.id}>
                <div className="reviewProjectTop">
                  <span className="reviewCategory">
                    {project.category}
                  </span>

                  <span className={`reviewStatus ${project.statusClass}`}>
                    {project.status}
                  </span>
                </div>

                <h3>{project.title}</h3>

                <p className="reviewDescription">
                  {project.description}
                </p>

                <div className="reviewProjectMeta">
                  <span>Submitted by: {project.creator}</span>
                  <span>Project #{project.id}</span>
                </div>

                <div className="reviewProjectBottom">
                  <div className="reviewAIResult">
                    <span>AI assessment</span>
                    <strong>{project.aiResult}</strong>
                  </div>

                  <span
                    className={`reviewPriority ${project.priorityClass}`}
                  >
                    {project.priority}
                  </span>
                </div>

                <div className="reviewProjectActions">
                  <Link
                    href={`/projects/${project.id}`}
                    className="reviewActionPrimary"
                  >
                    View project
                  </Link>

                  <Link
                    href={`/dashboard/reviews/${project.id}?from=reviews`}
                    className="reviewActionSecondary"
                  >
                    Review submission
                  </Link>
                </div>
              </article>
            ))
          ) : (
            <div className="adminEmptyState">
              No projects match your search or selected status.
            </div>
          )}
        </div>
      </section>

      <section className="reviewPrinciple">
        <div>
          <span>OUR REVIEW PRINCIPLE</span>

          <h2>
            AI supports the process. Humans make the decision.
          </h2>
        </div>

        <p>
          AI-generated reports provide useful insights, but every
          project review requires human judgement and evidence-based
          verification.
        </p>
      </section>

      <footer className="dashboardFooter">
        © 2026 Verita. Building trust through transparency.
      </footer>
    </div>
  );
}
