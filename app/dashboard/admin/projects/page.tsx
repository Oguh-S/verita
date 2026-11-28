
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

const projects = [
  {
    id: 1,
    title: "Clean Water for Every Community",
    creator: "Community Impact Initiative",
    category: "Community Development",
    raised: "0.01 SOL",
    target: "5 SOL",
    status: "Fundraising",
    statusClass: "contributionConfirmed",
  },
  {
    id: 2,
    title: "Creating Opportunities Through Education",
    creator: "Future Leaders Foundation",
    category: "Education",
    raised: "0 SOL",
    target: "3 SOL",
    status: "Under review",
    statusClass: "reviewPending",
  },
  {
    id: 3,
    title: "A Greener Future Starts Today",
    creator: "Green Future Initiative",
    category: "Environment",
    raised: "0 SOL",
    target: "4 SOL",
    status: "Under review",
    statusClass: "reviewPending",
  },
  {
    id: 4,
    title: "Community Health Outreach",
    creator: "Health Access Network",
    category: "Healthcare",
    raised: "0 SOL",
    target: "20 SOL",
    status: "Under review",
    statusClass: "reviewPending",
  },
  {
    id: 5,
    title: "Youth Skills Development",
    creator: "Next Generation Initiative",
    category: "Youth Development",
    raised: "0 SOL",
    target: "10 SOL",
    status: "Under review",
    statusClass: "reviewPending",
  },
  {
    id: 6,
    title: "Food Support for Vulnerable Families",
    creator: "Community Care Initiative",
    category: "Food Security",
    raised: "0 SOL",
    target: "8 SOL",
    status: "Under review",
    statusClass: "reviewPending",
  },
];

export default function AdminProjectsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesSearch =
        project.title.toLowerCase().includes(search.toLowerCase()) ||
        project.creator.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || project.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [search, statusFilter]);

  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome">
        <div>
          <span className="dashboardEyebrow">
            PLATFORM MANAGEMENT
          </span>
          <h1>Platform Projects</h1>
          <p>
            Oversee submitted projects, monitor fundraising activity
            and track project approval status across Verita.
          </p>
          <small>Development preview · Sample project records</small>
        </div>
      </section>

      <section className="dashboardStats">
        <article className="dashboardStatCard statLime">
          <div className="statIcon">▣</div>
          <span>Total Projects</span>
          <strong>06</strong>
          <small>Projects in this preview</small>
        </article>

        <article className="dashboardStatCard statGold">
          <div className="statIcon">↗</div>
          <span>Active Projects</span>
          <strong>01</strong>
          <small>Currently fundraising</small>
        </article>

        <article className="dashboardStatCard statCoral">
          <div className="statIcon">◷</div>
          <span>Pending Review</span>
          <strong>05</strong>
          <small>Awaiting review</small>
        </article>

        <article className="dashboardStatCard statNavy">
          <div className="statIcon">✓</div>
          <span>Completed Projects</span>
          <strong>00</strong>
          <small>No completed demos</small>
        </article>
      </section>

      <section className="dashboardPanel adminManagementPanel">
        <div className="dashboardPanelHeading">
          <div>
            <span className="dashboardEyebrow">
              PROJECT DIRECTORY
            </span>
            <h2>All platform projects</h2>
          </div>

          <span className="adminUserCount">
            {filteredProjects.length} of {projects.length} projects
          </span>
        </div>

        <div className="adminProjectFilters">
          <input
            type="search"
            placeholder="Search by project or creator..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search projects"
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter projects by status"
          >
            <option value="All">All statuses</option>
            <option value="Fundraising">Fundraising</option>
            <option value="Active">Active</option>
            <option value="Under review">Under review</option>
            <option value="Pending approval">Pending approval</option>
          </select>
        </div>

        <div className="adminTableWrapper">
          <table className="adminManagementTable">
            <thead>
              <tr>
                <th>Project</th>
                <th>Category</th>
                <th>Funding</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredProjects.length > 0 ? (
                filteredProjects.map((project) => (
                  <tr key={project.id}>
                    <td>
                      <div className="adminUserIdentity">
                        <strong>{project.title}</strong>
                        <small>{project.creator}</small>
                      </div>
                    </td>

                    <td>{project.category}</td>

                    <td>
                      <strong>{project.raised}</strong>
                      <small> / {project.target}</small>
                    </td>

                    <td>
                      <span className={`adminStatus ${project.statusClass}`}>
                        {project.status}
                      </span>
                    </td>

                    <td>
                      <Link href={`/projects/${project.id}`}>
                        View
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="adminEmptyState">
                    No projects match your search or selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="dashboardPanel adminReviewerNotice">
        <span className="dashboardEyebrow">
          ADMINISTRATOR RESPONSIBILITY
        </span>

        <h2>Oversight without compromising transparency.</h2>

        <p>
          Administrators monitor project activity and platform
          compliance. Milestone fund releases remain governed by
          the authorised reviewer approval process and Solana
          smart contract rules.
        </p>

        <Link href="/transparency">
          Explore public transparency records →
        </Link>
      </section>
    </div>
  );
}
