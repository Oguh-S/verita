"use client";

import { useMemo, useState } from "react";

const users = [
  {
    name: "Community Impact Initiative",
    email: "creator@example.com",
    role: "Project Creator",
    wallet: "2v1P...ank3K",
    status: "Active",
  },
  {
    name: "David Community",
    email: "donor@example.com",
    role: "Community Donor",
    wallet: "BGh6...8Fdzk",
    status: "Active",
  },
  {
    name: "Reviewer One",
    email: "reviewer1@verita.demo",
    role: "Project Reviewer",
    wallet: "6JNJ...jxRA",
    status: "Active",
  },
  {
    name: "Reviewer Two",
    email: "reviewer2@verita.demo",
    role: "Project Reviewer",
    wallet: "AWiB...5ctHB",
    status: "Active",
  },
];

export default function AdminUsersPage() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const searchTerm = search.toLowerCase();

      const matchesSearch =
        user.name.toLowerCase().includes(searchTerm) ||
        user.email.toLowerCase().includes(searchTerm) ||
        user.wallet.toLowerCase().includes(searchTerm);

      const matchesRole =
        roleFilter === "All" || user.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [search, roleFilter]);

  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome">
        <div>
          <span className="dashboardEyebrow">
            PLATFORM MANAGEMENT
          </span>
          <h1>Manage Users</h1>
          <p>
            Monitor platform accounts and keep track of assigned
            roles across the Verita community.
          </p>
          <small>Development preview · Sample user records</small>
        </div>
      </section>

      <section className="dashboardStats">
        <article className="dashboardStatCard statLime">
          <div className="statIcon">♙</div>
          <span>Total Users</span>
          <strong>128</strong>
          <small>Registered accounts</small>
        </article>

        <article className="dashboardStatCard statGold">
          <div className="statIcon">▣</div>
          <span>Project Creators</span>
          <strong>32</strong>
          <small>Project owners</small>
        </article>

        <article className="dashboardStatCard statNavy">
          <div className="statIcon">↗</div>
          <span>Donors</span>
          <strong>91</strong>
          <small>Community supporters</small>
        </article>

        <article className="dashboardStatCard statCoral">
          <div className="statIcon">✓</div>
          <span>Reviewers</span>
          <strong>05</strong>
          <small>Assigned reviewers</small>
        </article>
      </section>

      <section className="dashboardPanel adminManagementPanel">
        <div className="dashboardPanelHeading">
          <div>
            <span className="dashboardEyebrow">
              ACCOUNT DIRECTORY
            </span>
            <h2>Registered accounts</h2>
          </div>

          <span className="adminUserCount">
            {filteredUsers.length} of {users.length} accounts
          </span>
        </div>

        <div className="adminProjectFilters">
          <input
            type="search"
            placeholder="Search by name, email or wallet..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search users"
          />

          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            aria-label="Filter users by role"
          >
            <option value="All">All roles</option>
            <option value="Project Creator">Creators</option>
            <option value="Community Donor">Donors</option>
            <option value="Project Reviewer">Reviewers</option>
          </select>
        </div>

        <div className="adminTableWrapper">
          <table className="adminManagementTable">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Wallet Address</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user) => (
                  <tr key={user.email}>
                    <td>
                      <div className="adminUserIdentity">
                        <strong>{user.name}</strong>
                        <small>{user.email}</small>
                      </div>
                    </td>

                    <td>{user.role}</td>

                    <td className="adminWalletAddress">
                      {user.wallet}
                    </td>

                    <td>
                      <span className="adminStatus contributionConfirmed">
                        {user.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="adminEmptyState">
                    No accounts match your search or selected role.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
