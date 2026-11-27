use anchor_lang::prelude::*;

use crate::{constants::CONFIG_SEED, state::PlatformConfig};

#[derive(Accounts)]
pub struct InitializeConfig<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        init,
        payer = admin,
        space = 8 + PlatformConfig::INIT_SPACE,
        seeds = [CONFIG_SEED],
        bump
    )]
    pub config: Account<'info, PlatformConfig>,

    pub system_program: Program<'info, System>,
}

pub fn handle_initialize_config(
    ctx: Context<InitializeConfig>,
    reviewers: [Pubkey; 3],
) -> Result<()> {
    // Ensure that all three reviewers are different.
    require!(
        reviewers[0] != reviewers[1]
            && reviewers[0] != reviewers[2]
            && reviewers[1] != reviewers[2],
        crate::error::ErrorCode::DuplicateReviewer
    );

    // The administrator cannot also be a reviewer.
    for reviewer in reviewers.iter() {
        require_keys_neq!(
            *reviewer,
            ctx.accounts.admin.key(),
            crate::error::ErrorCode::AdminCannotBeReviewer
        );
    }

    let config = &mut ctx.accounts.config;

    config.admin = ctx.accounts.admin.key();
    config.reviewers = reviewers;
    config.pending_admin = None;
    config.bump = ctx.bumps.config;

    msg!("Verita platform configuration initialized");
    msg!("Administrator: {}", config.admin);
    msg!("Three reviewers registered successfully");

    Ok(())
}
