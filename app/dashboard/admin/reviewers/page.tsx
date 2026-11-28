"use client";

import { useState } from "react";

interface Reviewer {
  id: number;
  name: string;
  email: string;
  wallet: string;
  assigned: number;
  completed: number;
  pending: number;
}

const initialReviewers: Reviewer[] = [
  {
    id: 1,
    name: "Reviewer One",
    email: "reviewer1@verita.demo",
    wallet: "6JNJAP...jxRA",
    assigned: 3,
    completed: 4,
    pending: 2,
  },
  {
    id: 2,
    name: "Reviewer Two",
    email: "reviewer2@verita.demo",
    wallet: "AWiB3Q...5ctHB",
    assigned: 2,
    completed: 3,
    pending: 1,
  },
  {
    id: 3,
    name: "Reviewer Three",
    email: "reviewer3@verita.demo",
    wallet: "3SMLVH...biDm",
    assigned: 1,
    completed: 2,
    pending: 0,
  },
];

export default function AdminReviewersPage() {
  const [reviewers, setReviewers] =
    useState<Reviewer[]>(initialReviewers);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [wallet, setWallet] = useState("");
  const [message, setMessage] = useState("");

  const totalAssigned = reviewers.reduce(
    (total, reviewer) => total + reviewer.assigned,
    0
  );

  const totalCompleted = reviewers.reduce(
    (total, reviewer) => total + reviewer.completed,
    0
  );

  const totalPending = reviewers.reduce(
    (total, reviewer) => total + reviewer.pending,
    0
  );

  function handleAddReviewer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (reviewers.length >= 3) {
      setMessage("Verita allows a maximum of 3 active reviewers.");
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedWallet = wallet.trim();

    const duplicate = reviewers.some(
      (reviewer) =>
        reviewer.email.toLowerCase() === normalizedEmail ||
        reviewer.wallet.toLowerCase() === normalizedWallet.toLowerCase()
    );

    if (duplicate) {
      setMessage("This email or wallet address is already registered.");
      return;
    }

    const newReviewer: Reviewer = {
      id: Date.now(),
      name: name.trim(),
      email: normalizedEmail,
      wallet: normalizedWallet,
      assigned: 0,
      completed: 0,
      pending: 0,
    };

    setReviewers((previous) => [...previous, newReviewer]);

    setName("");
    setEmail("");
    setWallet("");
    setMessage("Reviewer added successfully.");
    setShowForm(false);
  }

  function handleRemoveReviewer(reviewer: Reviewer) {
    const confirmed = window.confirm(
      `Are you sure you want to remove ${reviewer.name} from the reviewer directory?`
    );

    if (!confirmed) return;

    setReviewers((previous) =>
      previous.filter((item) => item.id !== reviewer.id)
    );

    setMessage(`${reviewer.name} has been removed from the directory.`);
  }

  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome">
        <div>
          <span className="dashboardEyebrow">
            PLATFORM MANAGEMENT
          </span>
          <h1>Manage Reviewers</h1>
          <p>
            Add authorised reviewers, monitor assignments and
            oversee milestone verification activity.
          </p>
          <small>Development preview · Changes are temporary</small>
        </div>

        <button
          type="button"
          className="adminAddReviewerButton"
          onClick={() => {
            setShowForm(!showForm);
            setMessage("");
          }}
          disabled={reviewers.length >= 3 && !showForm}
        >
          {showForm ? "Close form" : "+ Add Reviewer"}
        </button>
      </section>

      {message && (
        <div className="adminFeedbackMessage" role="status">
          {message}
        </div>
      )}

      {showForm && (
        <section className="dashboardPanel adminManagementPanel">
          <div className="dashboardPanelHeading">
            <div>
              <span className="dashboardEyebrow">
                REVIEWER REGISTRATION
              </span>
              <h2>Add a new reviewer</h2>
            </div>
          </div>

          <form
            className="adminReviewerForm"
            onSubmit={handleAddReviewer}
          >
            <div className="adminFormGrid">
              <label>
                Full name
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter reviewer's name"
                  required
                />
              </label>

              <label>
                Email address
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="reviewer@example.com"
                  required
                />
              </label>

              <label className="adminWalletField">
                Solana wallet address
                <input
                  type="text"
                  value={wallet}
                  onChange={(event) => setWallet(event.target.value)}
                  placeholder="Enter Solana public wallet address"
                  minLength={32}
                  maxLength={44}
                  pattern="[1-9A-HJ-NP-Za-km-z]{32,44}"
                  title="Enter a valid Solana wallet address."
                  required
                />
              </label>
            </div>

            <div className="adminFormActions">
              <button type="button" onClick={() => setShowForm(false)}>
                Cancel
              </button>

              <button type="submit" className="adminSubmitButton">
                Add Reviewer
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="dashboardStats">
        <article className="dashboardStatCard statLime">
          <div className="statIcon">✓</div>
          <span>Active Reviewers</span>
          <strong>{reviewers.length.toString().padStart(2, "0")}</strong>
          <small>Currently in directory</small>
        </article>

        <article className="dashboardStatCard statGold">
          <div className="statIcon">▣</div>
          <span>Assigned Projects</span>
          <strong>{totalAssigned.toString().padStart(2, "0")}</strong>
          <small>Across the reviewer team</small>
        </article>

        <article className="dashboardStatCard statNavy">
          <div className="statIcon">◷</div>
          <span>Pending Reviews</span>
          <strong>{totalPending.toString().padStart(2, "0")}</strong>
          <small>Awaiting reviewer action</small>
        </article>

        <article className="dashboardStatCard statCoral">
          <div className="statIcon">✓</div>
          <span>Completed Reviews</span>
          <strong>{totalCompleted.toString().padStart(2, "0")}</strong>
          <small>Recorded assessments</small>
        </article>
      </section>

      <section className="dashboardPanel adminManagementPanel">
        <div className="dashboardPanelHeading">
          <div>
            <span className="dashboardEyebrow">
              REVIEWER DIRECTORY
            </span>
            <h2>Authorised reviewers</h2>
          </div>

          <span className="adminUserCount">
            {reviewers.length} reviewers
          </span>
        </div>

        <div className="adminTableWrapper">
          <table className="adminManagementTable">
            <thead>
              <tr>
                <th>Reviewer</th>
                <th>Assigned</th>
                <th>Completed</th>
                <th>Pending</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {reviewers.map((reviewer) => (
                <tr key={reviewer.id}>
                  <td>
                    <div className="adminUserIdentity">
                      <strong>{reviewer.name}</strong>
                      <small>{reviewer.email}</small>
                      <small>{reviewer.wallet}</small>
                    </div>
                  </td>

                  <td>{reviewer.assigned}</td>
                  <td>{reviewer.completed}</td>
                  <td>{reviewer.pending}</td>

                  <td>
                    <span className="adminStatus contributionConfirmed">
                      Active
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="adminRemoveButton"
                      onClick={() => handleRemoveReviewer(reviewer)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}

              {reviewers.length === 0 && (
                <tr>
                  <td colSpan={6} className="adminEmptyState">
                    No reviewers have been added yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="dashboardPanel adminReviewerNotice">
        <span className="dashboardEyebrow">
          REVIEW GOVERNANCE
        </span>

        <h2>Independent reviews. Accountable releases.</h2>

        <p>
          Verita uses a two-out-of-three reviewer approval threshold
          for milestone fund releases. Reviewer decisions help ensure
          that project funds are released responsibly.
        </p>
      </section>
    </div>
  );
}
