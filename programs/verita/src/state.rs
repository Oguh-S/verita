use anchor_lang::prelude::*;

// Platform-wide administrator and reviewer configuration.
#[account]
#[derive(InitSpace)]
pub struct PlatformConfig {
    pub admin: Pubkey,
    pub reviewers: [Pubkey; 3],
    pub pending_admin: Option<Pubkey>,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Project {
    pub project_id: u64,
    pub creator: Pubkey,
    pub recipient: Pubkey,

    // Three authorised reviewers copied from PlatformConfig.
    pub reviewers: [Pubkey; 3],

    pub target_amount: u64,
    pub total_raised: u64,
    pub released_amount: u64,
    pub refunded_amount: u64,
    pub allocated_amount: u64,
    pub status: u8,
    pub bump: u8,
    pub vault_bump: u8,
}

// On-chain milestone information and reviewer approvals.
#[account]
#[derive(InitSpace)]
pub struct Milestone {
    pub project: Pubkey,
    pub milestone_id: u64,
    pub amount: u64,
    pub approvals: [bool; 3],
    pub released: bool,
    pub bump: u8,
}

// Records the total contribution made by one donor to one project.
#[account]
#[derive(InitSpace)]
pub struct ContributionReceipt {
    pub project: Pubkey,
    pub donor: Pubkey,
    pub amount: u64,
    pub refunded: bool,
    pub bump: u8,
}
