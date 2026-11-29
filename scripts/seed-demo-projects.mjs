import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) throw new Error("Supabase server credentials are required.");

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const existingProjectId = "9488cdf0-1006-46ae-a9a9-38a5f269f565";
const { data: existingProject, error: existingProjectError } = await supabase
  .from("projects")
  .select("creator_id,recipient_wallet")
  .eq("id", existingProjectId)
  .single();
if (existingProjectError || !existingProject) {
  throw new Error("The existing Verita demo project was not found; refusing to seed another database.");
}

const plans = [
  {
    id: "62f7b4f1-45b6-4a16-90cc-09d74c0b83a1",
    title: "Solar Learning Kits for Rural Classrooms",
    category: "Education",
    short_description: "Equip rural classrooms with reliable solar power and digital learning materials.",
    description: "This project will install small solar charging systems in rural classrooms and provide shared tablets, offline learning resources, and teacher training. The work is planned in stages so reviewers can follow equipment delivery and classroom setup.",
    location: "Enugu State, Nigeria",
    image_url: "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=85",
    funding_goal_lamports: "4000000000",
    status: "approved",
    milestones: [
      { title: "Purchase classroom solar equipment", description: "Procure solar panels, charge controllers, batteries, and classroom wiring materials.", amount_lamports: "1000000000", status: "approved" },
      { title: "Install solar systems", description: "Install and test the solar power systems in participating classrooms.", amount_lamports: "1000000000", status: "planned" },
      { title: "Deliver learning kits and train teachers", description: "Provide tablets and offline learning content, then train classroom teachers.", amount_lamports: "2000000000", status: "planned" },
    ],
  },
  {
    id: "d4207225-8eb3-4582-90f4-885fd4ba7f69",
    title: "Mobile Maternal Health Outreach",
    category: "Healthcare",
    short_description: "Bring maternal health checks and referrals closer to underserved communities.",
    description: "A mobile outreach team will provide antenatal checks, health education, and referral support in communities with limited access to clinics. Reviewers can assess the proposed schedule, supplies, and partner clinic arrangements before approval.",
    location: "Kogi State, Nigeria",
    image_url: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=85",
    funding_goal_lamports: "7000000000",
    status: "under_review",
    milestones: [
      { title: "Confirm clinic and community partners", description: "Submit partner clinic details and the outreach calendar for review.", amount_lamports: "2000000000", status: "submitted" },
      { title: "Prepare mobile outreach supplies", description: "Assemble approved screening supplies and community information materials.", amount_lamports: "5000000000", status: "submitted" },
    ],
  },
  {
    id: "a6a947a1-aedc-4d52-b11b-0cc19d3cae30",
    title: "Women-Led Market Gardens",
    category: "Food Security",
    short_description: "Help local women growers establish shared market gardens and improve harvest storage.",
    description: "This proposal supports a cooperative of local growers with shared garden inputs, water-saving irrigation, and basic produce storage. The creator is preparing the final site plan and participant list before submitting the project for review.",
    location: "Nasarawa State, Nigeria",
    image_url: "https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=85",
    funding_goal_lamports: "3000000000",
    status: "draft",
    milestones: [
      { title: "Confirm garden sites and participants", description: "Finalize the garden locations and cooperative member list.", amount_lamports: "1000000000", status: "planned" },
      { title: "Prepare irrigation and planting materials", description: "Source water-efficient irrigation supplies, seeds, and tools.", amount_lamports: "1000000000", status: "planned" },
      { title: "Set up harvest storage", description: "Install shared storage and document the handover to the cooperative.", amount_lamports: "1000000000", status: "planned" },
    ],
  },
  {
    id: "70fb72a8-3bce-4aa6-8a23-50142be2a341",
    title: "Youth Digital Skills Hub",
    category: "Youth Development",
    short_description: "Create a community learning space for practical digital and vocational skills.",
    description: "The project will equip a shared community room with refurbished computers, internet access, and a structured beginner training programme. The proposal has passed initial review and is awaiting escrow setup before contributions can begin.",
    location: "Ilorin, Kwara State",
    image_url: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=85",
    funding_goal_lamports: "5000000000",
    status: "approved",
    milestones: [
      { title: "Prepare the learning space", description: "Complete basic repairs, electrical work, and furniture setup.", amount_lamports: "2000000000", status: "approved" },
      { title: "Install equipment and begin training", description: "Set up computers and deliver the first training cohort.", amount_lamports: "3000000000", status: "planned" },
    ],
  },
  {
    id: "8e792166-f1c7-45c7-9e57-1a91e8c83567",
    title: "Flood-Safe Homes and Clean-Up Kits",
    category: "Community Development",
    short_description: "Prepare families in flood-prone areas with drainage clean-up and emergency supplies.",
    description: "Community volunteers will clear blocked drainage points, map high-risk streets, and distribute household emergency kits. The plan is under review while local partners confirm the safety checklist and distribution process.",
    location: "Bayelsa State, Nigeria",
    image_url: "https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=900&q=85",
    funding_goal_lamports: "2500000000",
    status: "under_review",
    milestones: [
      { title: "Complete community risk mapping", description: "Submit the flood-risk map and volunteer safety plan.", amount_lamports: "1000000000", status: "submitted" },
      { title: "Prepare and distribute household kits", description: "Procure the approved kit items and document distribution.", amount_lamports: "1500000000", status: "planned" },
    ],
  },
];

const projectRows = plans.map(({ milestones: _milestones, ...project }) => ({
  ...project,
  creator_id: existingProject.creator_id,
  recipient_wallet: existingProject.recipient_wallet,
}));

const { data: existingRows, error: lookupError } = await supabase
  .from("projects")
  .select("id,title")
  .in("id", projectRows.map((project) => project.id));
if (lookupError) throw new Error("Could not check existing demo projects.");
for (const row of existingRows || []) {
  const plan = plans.find((item) => item.id === row.id);
  if (plan && row.title !== plan.title) throw new Error(`Seed ID ${row.id} is already used by a different project.`);
}

const existingIds = new Set((existingRows || []).map((project) => project.id));
const newProjects = projectRows.filter((project) => !existingIds.has(project.id));
if (newProjects.length) {
  const { error } = await supabase.from("projects").insert(newProjects);
  if (error) throw new Error("Could not add the demo projects.");
}

const projectIds = projectRows.map((project) => project.id);
const { data: existingMilestones, error: milestoneLookupError } = await supabase
  .from("milestones")
  .select("project_id,sequence")
  .in("project_id", projectIds);
if (milestoneLookupError) throw new Error("Could not check existing project milestones.");
const existingMilestoneKeys = new Set((existingMilestones || []).map((item) => `${item.project_id}:${item.sequence}`));
const milestoneRows = plans.flatMap((project) => project.milestones.map((milestone, index) => ({
  project_id: project.id,
  sequence: index + 1,
  ...milestone,
}))).filter((milestone) => !existingMilestoneKeys.has(`${milestone.project_id}:${milestone.sequence}`));
if (milestoneRows.length) {
  const { error } = await supabase.from("milestones").insert(milestoneRows);
  if (error) throw new Error("Could not add the demo milestones.");
}

console.log(JSON.stringify({ projectsAdded: newProjects.length, milestonesAdded: milestoneRows.length, projectStatuses: plans.map((project) => project.status) }));
