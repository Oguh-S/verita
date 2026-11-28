"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Milestone = {
  title: string;
  description: string;
  amount: string;
};

export default function NewProjectPage() {
  const [milestones, setMilestones] = useState<Milestone[]>([
    { title: "", description: "", amount: "" },
    { title: "", description: "", amount: "" },
    { title: "", description: "", amount: "" },
  ]);

  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  function updateMilestone(
    index: number,
    field: keyof Milestone,
    value: string
  ) {
    setMilestones((current) =>
      current.map((milestone, i) =>
        i === index ? { ...milestone, [field]: value } : milestone
      )
    );
  }

  function addMilestone() {
    setMilestones((current) => [
      ...current,
      { title: "", description: "", amount: "" },
    ]);
  }

  function removeMilestone(index: number) {
    setMilestones((current) =>
      current.filter((_, i) => i !== index)
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return setMessage("Supabase is not configured yet. Add the public keys to .env.local.");
    const form = new FormData(event.currentTarget);
    const goal = Number(form.get("goal"));
    const milestoneTotal = milestones.reduce((total, milestone) => total + Number(milestone.amount), 0);
    if (Math.abs(milestoneTotal - goal) > 0.000000001) return setMessage("Milestone allocations must add up exactly to the funding goal.");
    setSubmitting(true);
    setMessage("");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSubmitting(false);
      return setMessage("Please log in before submitting a project.");
    }
    const { data: project, error } = await supabase.from("projects").insert({
      creator_id: user.id,
      title: String(form.get("title")), category: String(form.get("category")),
      short_description: String(form.get("shortDescription")), description: String(form.get("description")),
      location: String(form.get("location")), image_url: String(form.get("image")) || null,
      funding_goal_lamports: Math.round(goal * 1_000_000_000), recipient_wallet: String(form.get("recipient")),
    }).select("id").single();
    if (error || !project) {
      setSubmitting(false);
      return setMessage(error?.message || "Unable to create the project.");
    }
    const { error: milestoneError } = await supabase.from("milestones").insert(milestones.map((milestone, index) => ({
      project_id: project.id, sequence: index + 1, title: milestone.title, description: milestone.description,
      amount_lamports: Math.round(Number(milestone.amount) * 1_000_000_000),
    })));
    const evidenceUrl = String(form.get("evidence"));
    const additionalInfo = String(form.get("additionalInfo")).trim();
    const evidenceRecords: Array<{ project_id: string; submitted_by: string; kind: "url" | "note"; source_url?: string; title?: string; content?: string }> = evidenceUrl ? [{
      project_id: project.id, submitted_by: user.id, kind: "url", source_url: evidenceUrl,
    }] : [];
    if (additionalInfo) evidenceRecords.push({
      project_id: project.id, submitted_by: user.id, kind: "note", title: "Creator notes", content: additionalInfo,
    });
    const { error: evidenceError } = evidenceRecords.length
      ? await supabase.from("evidence").insert(evidenceRecords)
      : { error: null };
    const file = form.get("evidenceFile");
    let uploadError: string | null = null;
    if (file instanceof File && file.size > 0) {
      if (file.size > 10 * 1024 * 1024) {
        uploadError = "Evidence files must be 10 MB or smaller.";
      } else if (!/^(application\/pdf|image\/(png|jpeg|webp))$/.test(file.type)) {
        uploadError = "Upload a PDF, PNG, JPEG, or WebP file.";
      } else {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
        const path = `${user.id}/${project.id}/${crypto.randomUUID()}-${safeName}`;
        const { error: storageError } = await supabase.storage.from("evidence").upload(path, file, {
          contentType: file.type,
          upsert: false,
        });
        if (storageError) {
          uploadError = storageError.message;
        } else {
          const { error: rowError } = await supabase.from("evidence").insert({
            project_id: project.id,
            submitted_by: user.id,
            kind: file.type.startsWith("image/") ? "image" : "document",
            title: file.name,
            storage_path: path,
          });
          if (rowError) {
            await supabase.storage.from("evidence").remove([path]);
            uploadError = rowError.message;
          }
        }
      }
    }
    setSubmitting(false);
    if (milestoneError || evidenceError || uploadError) return setMessage(milestoneError?.message || evidenceError?.message || uploadError || "Some project details could not be saved.");
    router.push("/dashboard/projects");
  }

  return (
    <div className="dashboardContent">
      <section className="dashboardWelcome">
        <div>
          <span className="dashboardEyebrow">MAKE AN IMPACT</span>
          <h1>Submit a project</h1>
          <p>
            Tell us about your initiative and how you plan to create
            meaningful change in your community.
          </p>
        </div>
        <Link
          href="/dashboard/projects"
          className="dashboardSecondaryButton"
        >
          ← Back to projects
        </Link>
      </section>

      <form className="newProjectForm" onSubmit={handleSubmit}>
        <section className="newProjectSection">
          <div className="newProjectSectionHeading">
            <span>01</span>
            <div>
              <h2>Project overview</h2>
              <p>Start with the essential details of your initiative.</p>
            </div>
          </div>

          <div className="newProjectFields">
            <label className="newProjectField">
              Project title
              <input
                type="text"
                name="title"
                placeholder="e.g. Clean Water for Every Community"
                required
              />
            </label>

            <label className="newProjectField">
              Project category
              <select name="category" required defaultValue="">
                <option value="" disabled>Select a category</option>
                <option>Community Development</option>
                <option>Education</option>
                <option>Environment</option>
                <option>Healthcare</option>
                <option>Technology</option>
                <option>Other</option>
              </select>
            </label>

            <label className="newProjectField fullField">
              Short description
              <textarea
                name="shortDescription"
                rows={3}
                placeholder="Briefly explain what your project aims to achieve."
                required
              />
            </label>

            <label className="newProjectField fullField">
              Full project description
              <textarea
                name="description"
                rows={6}
                placeholder="Describe the problem, your proposed solution, the people who will benefit, and the expected impact."
                required
              />
            </label>

            <label className="newProjectField">
              Community / Location
              <input
                type="text"
                name="location"
                placeholder="e.g. Enugu, Nigeria"
                required
              />
            </label>

            <label className="newProjectField">
              Project image URL
              <input
                type="url"
                name="image"
                placeholder="https://example.com/image.jpg"
              />
            </label>
          </div>
        </section>

        <section className="newProjectSection">
          <div className="newProjectSectionHeading">
            <span>02</span>
            <div>
              <h2>Funding & delivery</h2>
              <p>Explain your funding target and where contributions should go.</p>
            </div>
          </div>

          <div className="newProjectFields">
            <label className="newProjectField">
              Funding goal (SOL)
              <input
                type="number"
                name="goal"
                min="0.01"
                step="0.01"
                placeholder="e.g. 5"
                required
              />
            </label>

            <label className="newProjectField">
              Recipient wallet address
              <input
                type="text"
                name="recipient"
                placeholder="Enter Solana wallet address"
                required
              />
            </label>
          </div>

          <div className="newProjectNotice">
            <strong>How funding works</strong>
            <p>
              Contributions will be held in Verita's Solana escrow
              system. Funds are released according to approved project
              milestones, not sent directly to the recipient at the
              point of contribution.
            </p>
          </div>
        </section>

        <section className="newProjectSection">
          <div className="newProjectSectionHeading">
            <span>03</span>
            <div>
              <h2>Project milestones</h2>
              <p>Break your project into clear, measurable stages.</p>
            </div>
          </div>

          <div className="newMilestoneList">
            {milestones.map((milestone, index) => (
              <div className="newMilestoneCard" key={index}>
                <div className="newMilestoneHeading">
                  <strong>Milestone {index + 1}</strong>
                  {milestones.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMilestone(index)}
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="newProjectFields">
                  <label className="newProjectField fullField">
                    Milestone title
                    <input
                      type="text"
                      value={milestone.title}
                      onChange={(event) =>
                        updateMilestone(index, "title", event.target.value)
                      }
                      placeholder="e.g. Community assessment and planning"
                      required
                    />
                  </label>

                  <label className="newProjectField fullField">
                    What will be achieved?
                    <textarea
                      rows={3}
                      value={milestone.description}
                      onChange={(event) =>
                        updateMilestone(index, "description", event.target.value)
                      }
                      placeholder="Describe the expected outcome of this stage."
                      required
                    />
                  </label>

                  <label className="newProjectField">
                    Funds allocated (SOL)
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={milestone.amount}
                      onChange={(event) =>
                        updateMilestone(index, "amount", event.target.value)
                      }
                      placeholder="e.g. 1.5"
                      required
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="addMilestoneButton"
            onClick={addMilestone}
          >
            + Add another milestone
          </button>
        </section>

        <section className="newProjectSection">
          <div className="newProjectSectionHeading">
            <span>04</span>
            <div>
              <h2>Supporting evidence</h2>
              <p>Give reviewers material they can use to assess your proposal.</p>
            </div>
          </div>

          <div className="newProjectFields">
            <label className="newProjectField fullField">
              Evidence or supporting document URL
              <input
                type="url"
                name="evidence"
                placeholder="Link to a proposal, report, or supporting document"
              />
            </label>

            <label className="newProjectField fullField">
              Upload a supporting file (PDF, PNG, JPEG, or WebP; up to 10 MB)
              <input
                type="file"
                name="evidenceFile"
                accept="application/pdf,image/png,image/jpeg,image/webp"
              />
            </label>

            <label className="newProjectField fullField">
              Additional information
              <textarea
                name="additionalInfo"
                rows={4}
                placeholder="Add any other information reviewers should know."
              />
            </label>
          </div>

          <div className="newProjectNotice evidenceNotice">
            <strong>What happens next?</strong>
            <p>
              Verita's AI-assisted assessment will help review your
              proposal and supporting evidence. Human reviewers will
              make the final assessment decisions.
            </p>
          </div>
        </section>

        {message && <p className="newProjectMessage">{message}</p>}

        <div className="newProjectFormActions">
          <Link
            href="/dashboard/projects"
            className="dashboardSecondaryButton"
          >
            Cancel
          </Link>
          <button type="submit" className="dashboardPrimaryButton" disabled={submitting}>
            {submitting ? "Submitting…" : "Submit project for review →"}
          </button>
        </div>
      </form>

      <footer className="dashboardFooter">
        <span>© 2026 Verita. Funding with purpose.</span>
        <Link href="/about">About Verita</Link>
      </footer>
    </div>
  );
}
