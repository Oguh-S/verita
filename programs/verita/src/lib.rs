pub mod constants;
pub mod error;
pub mod instructions;
pub mod state;

use anchor_lang::prelude::*;

pub use constants::*;
pub use instructions::*;
pub use state::*;

declare_id!("5N9TjU88VXTxh8X2pDjunnkpjSqcDzQvqQnhnCBm8pMP");

#[program]
pub mod verita {
    use super::*;

    pub fn initialize_project(
        ctx: Context<InitializeProject>,
        project_id: u64,
        target_amount: u64,
    ) -> Result<()> {
        crate::instructions::initialize_project::handle_initialize_project(
            ctx,
            project_id,
            target_amount,
        )
    }

    pub fn contribute(ctx: Context<Contribute>, amount: u64) -> Result<()> {
        crate::instructions::contribute::handle_contribute(ctx, amount)
    }

    pub fn initialize_config(ctx: Context<InitializeConfig>, reviewers: [Pubkey; 3]) -> Result<()> {
        crate::instructions::initialize_config::handle_initialize_config(ctx, reviewers)
    }

    pub fn create_milestone(
        ctx: Context<CreateMilestone>,
        milestone_id: u64,
        amount: u64,
    ) -> Result<()> {
        crate::instructions::create_milestone::handle_create_milestone(ctx, milestone_id, amount)
    }

    pub fn release_funds(ctx: Context<ReleaseFunds>) -> Result<()> {
        crate::instructions::release_funds::handle_release_funds(ctx)
    }

    pub fn approve_milestone(ctx: Context<ApproveMilestone>) -> Result<()> {
        crate::instructions::approve_milestone::handle_approve_milestone(ctx)
    }

    pub fn cancel_project(ctx: Context<CancelProject>) -> Result<()> {
        crate::instructions::cancel_project::handle_cancel_project(ctx)
    }

    pub fn refund(ctx: Context<Refund>) -> Result<()> {
        crate::instructions::refund::handle_refund(ctx)
    }

    pub fn update_reviewers(ctx: Context<UpdateReviewers>, reviewers: [Pubkey; 3]) -> Result<()> {
        crate::instructions::update_reviewers::handle_update_reviewers(ctx, reviewers)
    }

    pub fn propose_admin(ctx: Context<ProposeAdmin>, new_admin: Pubkey) -> Result<()> {
        crate::instructions::propose_admin::handle_propose_admin(ctx, new_admin)
    }

    pub fn accept_admin(ctx: Context<AcceptAdmin>) -> Result<()> {
        crate::instructions::accept_admin::handle_accept_admin(ctx)
    }
}
