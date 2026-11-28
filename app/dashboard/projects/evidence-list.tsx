"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Evidence = { id: string; title: string | null; kind: string; content: string | null; source_url: string | null; storage_path: string | null; created_at: string };

export default function EvidenceList({ projectId }: { projectId: string }) {
  const [items, setItems] = useState<Evidence[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) return;
      const { data, error } = await supabase.from("evidence")
        .select("id,title,kind,content,source_url,storage_path,created_at")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false });
      if (!active) return;
      if (error) setMessage(error.message);
      else setItems((data || []) as Evidence[]);
    }
    void load();
    return () => { active = false; };
  }, [projectId]);

  async function openEvidence(item: Evidence) {
    if (item.source_url) {
      window.open(item.source_url, "_blank", "noopener,noreferrer");
      return;
    }
    if (!item.storage_path || !supabase) return;
    setBusy(item.id);
    const { data, error } = await supabase.storage.from("evidence").createSignedUrl(item.storage_path, 60);
    setBusy(null);
    if (error || !data?.signedUrl) {
      setMessage(error?.message || "This evidence file could not be opened.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <section className="dashboardPanel" aria-label="Project evidence">
      <div className="dashboardPanelHeading"><div><span className="dashboardEyebrow">PRIVATE PROJECT MATERIAL</span><h2>Supporting evidence</h2></div></div>
      {message && <p role="status">{message}</p>}
      {!items.length && !message ? <p>No evidence has been submitted for this project yet.</p> : (
        <ul>{items.map((item) => <li key={item.id}>
          <strong>{item.title || item.kind}</strong>{item.content && <p>{item.content}</p>}
          {item.source_url || item.storage_path ? <button className="dashboardSecondaryButton" type="button" disabled={busy === item.id} onClick={() => void openEvidence(item)}>{busy === item.id ? "Preparing secure link…" : item.source_url ? "Open source" : "Open private file"}</button> : null}
        </li>)}</ul>
      )}
      <small>Private file links expire after one minute.</small>
    </section>
  );
}
