use anchor_lang::prelude::*;

use crate::{constants::CONFIG_SEED, error::ErrorCode, state::PlatformConfig};

#[derive(Accounts)]
pub struct ProposeAdmin<'info> {
    pub admin: Signer<'info>,

    #[account(
        mut,
        seeds = [CONFIG_SEED],
        bump = config.bump,
        has_one = admin @ ErrorCode::UnauthorizedAdmin
    )]
    pub config: Account<'info, PlatformConfig>,
}

pub fn handle_propose_admin(ctx: Context<ProposeAdmin>, new_admin: Pubkey) -> Result<()> {
    require_keys_neq!(
        new_admin,
        ctx.accounts.admin.key(),
        ErrorCode::InvalidAdminTransfer
    );

    for reviewer in ctx.accounts.config.reviewers.iter() {
        require_keys_neq!(new_admin, *reviewer, ErrorCode::AdminCannotBeReviewer);
    }

    ctx.accounts.config.pending_admin = Some(new_admin);

    msg!("Administrator transfer proposed");
    msg!("Proposed administrator: {}", new_admin);

    Ok(())
}
