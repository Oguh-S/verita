use {
    anchor_lang::{
        prelude::Pubkey, solana_program::system_program, AccountDeserialize, AccountSerialize,
        InstructionData, ToAccountMetas,
    },
    litesvm::LiteSVM,
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
};

// Submit a transaction and return whether it succeeded.
fn submit(
    svm: &mut LiteSVM,
    instruction: anchor_lang::solana_program::instruction::Instruction,
    payer: &Keypair,
) -> bool {
    // Advance the blockhash so repeated attempts have unique signatures.
    svm.expire_blockhash();

    let message = Message::new_with_blockhash(
        &[instruction],
        Some(&payer.pubkey()),
        &svm.latest_blockhash(),
    );

    let transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(message), &[payer]).unwrap();

    match svm.send_transaction(transaction) {
        Ok(_) => true,
        Err(error) => {
            eprintln!("Transaction failed: {error:#?}");
            false
        }
    }
}

// Record a milestone approval.
fn approve(
    svm: &mut LiteSVM,
    program_id: Pubkey,
    reviewer: &Keypair,
    project: Pubkey,
    milestone: Pubkey,
) -> bool {
    let instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
        program_id,
        &verita::instruction::ApproveMilestone {}.data(),
        verita::accounts::ApproveMilestone {
            reviewer: reviewer.pubkey(),
            project,
            milestone,
        }
        .to_account_metas(None),
    );

    submit(svm, instruction, reviewer)
}

// Attempt to release a milestone to a supplied recipient.
fn release(
    svm: &mut LiteSVM,
    program_id: Pubkey,
    caller: &Keypair,
    project: Pubkey,
    milestone: Pubkey,
    vault: Pubkey,
    recipient: Pubkey,
) -> bool {
    let instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
        program_id,
        &verita::instruction::ReleaseFunds {}.data(),
        verita::accounts::ReleaseFunds {
            caller: caller.pubkey(),
            project,
            milestone,
            vault,
            recipient,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );

    submit(svm, instruction, caller)
}

#[test]
fn test_release_funds() {
    let program_id = verita::id();

    let admin = Keypair::new();
    let creator = Keypair::new();
    let donor = Keypair::new();
    let caller = Keypair::new();

    let recipient = Keypair::new();
    let wrong_recipient = Keypair::new();

    let reviewer1 = Keypair::new();
    let reviewer2 = Keypair::new();
    let reviewer3 = Keypair::new();

    let reviewers = [reviewer1.pubkey(), reviewer2.pubkey(), reviewer3.pubkey()];

    let project_id = 1u64;
    let milestone_id = 1u64;

    let target_amount = 5_000_000_000u64;
    let contribution_amount = 3_000_000_000u64;
    let milestone_amount = 2_000_000_000u64;

    // Derive the platform configuration PDA.
    let (config, _) = Pubkey::find_program_address(&[verita::constants::CONFIG_SEED], &program_id);

    // Derive the project PDA.
    let (project, _) = Pubkey::find_program_address(
        &[
            verita::constants::PROJECT_SEED,
            creator.pubkey().as_ref(),
            &project_id.to_le_bytes(),
        ],
        &program_id,
    );

    // Derive the vault PDA.
    let (vault, _) = Pubkey::find_program_address(
        &[verita::constants::VAULT_SEED, project.as_ref()],
        &program_id,
    );

    // Derive the donor's contribution receipt PDA.
    let (receipt, _) = Pubkey::find_program_address(
        &[
            verita::constants::CONTRIBUTION_SEED,
            project.as_ref(),
            donor.pubkey().as_ref(),
        ],
        &program_id,
    );

    // Derive the milestone PDA.
    let (milestone, _) = Pubkey::find_program_address(
        &[
            verita::constants::MILESTONE_SEED,
            project.as_ref(),
            &milestone_id.to_le_bytes(),
        ],
        &program_id,
    );

    // Start LiteSVM and load the Verita program.
    let mut svm = LiteSVM::new();

    let bytes = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/verita.so"));

    svm.add_program(program_id, bytes).unwrap();

    // Fund all transaction signers.
    for wallet in [
        &admin, &creator, &donor, &caller, &reviewer1, &reviewer2, &reviewer3,
    ] {
        svm.airdrop(&wallet.pubkey(), 5_000_000_000).unwrap();
    }

    // STEP 1: Initialize platform configuration.
    let config_instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
        program_id,
        &verita::instruction::InitializeConfig { reviewers }.data(),
        verita::accounts::InitializeConfig {
            admin: admin.pubkey(),
            config,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );

    assert!(
        submit(&mut svm, config_instruction, &admin),
        "Platform configuration initialization failed"
    );

    println!("Platform configuration initialized!");

    // STEP 2: Initialize the project.
    let project_instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
        program_id,
        &verita::instruction::InitializeProject {
            project_id,
            target_amount,
        }
        .data(),
        verita::accounts::InitializeProject {
            creator: creator.pubkey(),
            config,
            recipient: recipient.pubkey(),
            project,
            vault,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );

    assert!(
        submit(&mut svm, project_instruction, &creator),
        "Project initialization failed"
    );

    println!("Project initialized!");

    // STEP 3: Create the milestone.
    let create_instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
        program_id,
        &verita::instruction::CreateMilestone {
            milestone_id,
            amount: milestone_amount,
        }
        .data(),
        verita::accounts::CreateMilestone {
            creator: creator.pubkey(),
            project,
            milestone,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );

    assert!(
        submit(&mut svm, create_instruction, &creator),
        "Milestone creation failed"
    );

    println!("Milestone created!");

    // STEP 4: Contribute SOL to the project vault.
    let contribute_instruction =
        anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
            program_id,
            &verita::instruction::Contribute {
                amount: contribution_amount,
            }
            .data(),
            verita::accounts::Contribute {
                donor: donor.pubkey(),
                project,
                receipt,
                vault,
                system_program: system_program::ID,
            }
            .to_account_metas(None),
        );

    assert!(
        submit(&mut svm, contribute_instruction, &donor),
        "Contribution failed"
    );

    let vault_before = svm.get_balance(&vault).unwrap_or(0);
    let recipient_before = svm.get_balance(&recipient.pubkey()).unwrap_or(0);

    assert_eq!(vault_before, contribution_amount);

    println!("Contribution successfully deposited into escrow!");

    // STEP 5: Reject release without reviewer approvals.
    assert!(
        !release(
            &mut svm,
            program_id,
            &caller,
            project,
            milestone,
            vault,
            recipient.pubkey(),
        ),
        "Release succeeded without reviewer approvals"
    );

    println!("Release without approvals correctly rejected!");

    // STEP 6: First reviewer approves.
    assert!(
        approve(&mut svm, program_id, &reviewer1, project, milestone,),
        "First reviewer approval failed"
    );

    // One approval must not be sufficient.
    assert!(
        !release(
            &mut svm,
            program_id,
            &caller,
            project,
            milestone,
            vault,
            recipient.pubkey(),
        ),
        "Release succeeded with only one approval"
    );

    println!("Release with one approval correctly rejected!");

    // STEP 7: Second reviewer approves.
    assert!(
        approve(&mut svm, program_id, &reviewer2, project, milestone,),
        "Second reviewer approval failed"
    );

    println!("Two authorised reviewers have approved!");

    // STEP 8: Reject an attempt to redirect the payment.
    assert!(
        !release(
            &mut svm,
            program_id,
            &caller,
            project,
            milestone,
            vault,
            wrong_recipient.pubkey(),
        ),
        "Release to an unauthorised recipient was accepted"
    );

    println!("Incorrect recipient correctly rejected!");

    // STEP 9: Reject a release that exceeds the project's allocated amount.
    // This deliberately creates an inconsistent state for regression testing.
    let mut project_account = svm.get_account(&project).unwrap();
    let original_project_data = project_account.data.clone();

    let mut project_data: &[u8] = &project_account.data;
    let mut project_state = verita::state::Project::try_deserialize(&mut project_data).unwrap();

    project_state.allocated_amount = milestone_amount - 1;

    let mut modified_data = Vec::new();
    project_state.try_serialize(&mut modified_data).unwrap();

    project_account.data = modified_data;
    svm.set_account(project, project_account).unwrap();

    let vault_before_allocation_test = svm.get_balance(&vault).unwrap_or(0);
    let recipient_before_allocation_test = svm.get_balance(&recipient.pubkey()).unwrap_or(0);

    assert!(
        !release(
            &mut svm,
            program_id,
            &caller,
            project,
            milestone,
            vault,
            recipient.pubkey(),
        ),
        "Release exceeding the allocated milestone funds was accepted"
    );

    assert_eq!(
        svm.get_balance(&vault).unwrap_or(0),
        vault_before_allocation_test,
        "Vault balance changed after rejected over-allocation release"
    );

    assert_eq!(
        svm.get_balance(&recipient.pubkey()).unwrap_or(0),
        recipient_before_allocation_test,
        "Recipient balance changed after rejected over-allocation release"
    );

    // Restore the original project account before the valid release test.
    let mut project_account = svm.get_account(&project).unwrap();
    project_account.data = original_project_data;
    svm.set_account(project, project_account).unwrap();

    println!("Over-allocation release correctly rejected!");

    // STEP 10: Release to the registered recipient.
    assert!(
        release(
            &mut svm,
            program_id,
            &caller,
            project,
            milestone,
            vault,
            recipient.pubkey(),
        ),
        "Valid milestone release failed"
    );

    println!("Milestone funds successfully released!");

    // STEP 10: Verify the actual SOL balances.
    let vault_after = svm.get_balance(&vault).unwrap_or(0);
    let recipient_after = svm.get_balance(&recipient.pubkey()).unwrap_or(0);

    assert_eq!(
        vault_before - vault_after,
        milestone_amount,
        "Incorrect amount deducted from vault"
    );

    assert_eq!(
        recipient_after - recipient_before,
        milestone_amount,
        "Recipient did not receive the correct amount"
    );

    println!("Vault balance updated correctly!");
    println!("Recipient received the correct SOL amount!");

    // STEP 11: Verify project accounting.
    let project_account = svm.get_account(&project).unwrap();
    let mut project_data: &[u8] = &project_account.data;

    let project_state = verita::state::Project::try_deserialize(&mut project_data).unwrap();

    assert_eq!(project_state.total_raised, contribution_amount);
    assert_eq!(project_state.released_amount, milestone_amount);

    // STEP 12: Verify milestone release status.
    let milestone_account = svm.get_account(&milestone).unwrap();
    let mut milestone_data: &[u8] = &milestone_account.data;

    let milestone_state = verita::state::Milestone::try_deserialize(&mut milestone_data).unwrap();

    assert!(milestone_state.released);
    assert_eq!(milestone_state.approvals, [true, true, false]);

    println!("Project accounting verified!");
    println!("Milestone marked as released!");

    // STEP 13: Reject duplicate release.
    assert!(
        !release(
            &mut svm,
            program_id,
            &caller,
            project,
            milestone,
            vault,
            recipient.pubkey(),
        ),
        "Duplicate milestone release was accepted"
    );

    println!("Duplicate release correctly rejected!");

    // STEP 14: Reject cancellation after milestone funds have been released.
    let cancel_instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
        program_id,
        &verita::instruction::CancelProject {}.data(),
        verita::accounts::CancelProject {
            creator: creator.pubkey(),
            project,
        }
        .to_account_metas(None),
    );

    assert!(
        !submit(&mut svm, cancel_instruction, &creator),
        "Project cancellation must be rejected after milestone funds have been released"
    );

    println!("Cancellation after milestone release correctly rejected!");

    // Verify that the project remains active.
    let final_project_account = svm.get_account(&project).unwrap();
    let mut final_project_data: &[u8] = &final_project_account.data;

    let final_project_state =
        verita::state::Project::try_deserialize(&mut final_project_data).unwrap();

    assert_eq!(
        final_project_state.status,
        verita::constants::STATUS_FUNDRAISING
    );

    assert_eq!(final_project_state.released_amount, milestone_amount);

    println!("Project status and released amount remain correct!");
    println!("All milestone release tests passed!");
}
