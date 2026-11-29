"use client";

import { use } from "react";
import LiveProjectReview from "./live-review";

export default function IndividualReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <LiveProjectReview projectId={id} />;
}
