use anchor_lang::prelude::*;

use crate::{
    constants::*,
    error::ErrorCode,
    state::{ContributionReceipt, Project},
};

#[derive(Accounts)]
pub struct Refund<'info> {
    #[account(mut)]
    pub donor: Signer<'info>,

    #[account(
        mut,
        seeds = [
            PROJECT_SEED,
            project.creator.as_ref(),
            &project.project_id.to_le_bytes()
        ],
        bump = project.bump
    )]
    pub project: Account<'info, Project>,

    #[account(
        mut,
        seeds = [
            CONTRIBUTION_SEED,
            project.key().as_ref(),
            donor.key().as_ref()
        ],
        bump = receipt.bump,
        has_one = project @ ErrorCode::InvalidContributionReceipt,
        has_one = donor @ ErrorCode::InvalidContributionReceipt
    )]
    pub receipt: Account<'info, ContributionReceipt>,

    /// CHECK: Validated using the project's vault PDA seeds and System Program ownership.
    #[account(
        mut,
        seeds = [VAULT_SEED, project.key().as_ref()],
        bump = project.vault_bump,
        owner = system_program::ID
    )]
    pub vault: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handle_refund(ctx: Context<Refund>) -> Result<()> {
    let project = &mut ctx.accounts.project;
    let receipt = &mut ctx.accounts.receipt;

    // Refunds are only available after the creator cancels the project.
    require!(
        project.status == STATUS_CANCELLED,
        ErrorCode::ProjectNotCancelled
    );

    // A contribution receipt can only be refunded once.
    require!(!receipt.refunded, ErrorCode::AlreadyRefunded);

    // The donor must have made a valid contribution.
    let amount = receipt.amount;
    require!(amount > 0, ErrorCode::NoContributionToRefund);

    // Calculate the updated refund total safely.
    let new_refunded_amount = project
        .refunded_amount
        .checked_add(amount)
        .ok_or(ErrorCode::RefundAmountExceeded)?;

    // Ensure released funds plus refunds never exceed total contributions.
    let total_outflow = project
        .released_amount
        .checked_add(new_refunded_amount)
        .ok_or(ErrorCode::RefundAmountExceeded)?;

    require!(
        total_outflow <= project.total_raised,
        ErrorCode::RefundAmountExceeded
    );

    // Ensure the vault contains enough SOL for this refund.
    require!(
        ctx.accounts.vault.lamports() >= amount,
        ErrorCode::InsufficientEscrowBalance
    );

    // Sign for the vault PDA using its stored bump.
    let project_key = project.key();
    let bump = [project.vault_bump];

    let signer_seeds: &[&[u8]] = &[VAULT_SEED, project_key.as_ref(), &bump];

    // Transfer the exact recorded contribution back to the donor.
    let cpi_accounts = anchor_lang::system_program::Transfer {
        from: ctx.accounts.vault.to_account_info(),
        to: ctx.accounts.donor.to_account_info(),
    };

    let signer_seeds_array = [signer_seeds];

    let cpi_ctx = CpiContext::new_with_signer(
        ctx.accounts.system_program.key(),
        cpi_accounts,
        &signer_seeds_array,
    );

    anchor_lang::system_program::transfer(cpi_ctx, amount)?;

    // Update the project and donor receipt after the successful transfer.
    project.refunded_amount = new_refunded_amount;
    receipt.refunded = true;

    msg!("Verita donor refund successful");
    msg!("Donor: {}", ctx.accounts.donor.key());
    msg!("Refund amount: {} lamports", amount);
    msg!("Total project refunds: {} lamports", new_refunded_amount);

    Ok(())
}
