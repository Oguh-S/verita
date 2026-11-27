use {
    anchor_lang::{
        prelude::Pubkey, solana_program::system_program, AccountDeserialize, InstructionData,
        ToAccountMetas,
    },
    litesvm::LiteSVM,
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
};

fn submit(
    svm: &mut LiteSVM,
    instruction: anchor_lang::solana_program::instruction::Instruction,
    payer: &Keypair,
) -> bool {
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
            println!("Transaction failed: {:?}", error);
            false
        }
    }
}

#[test]
fn test_refund() {
    let program_id = verita::id();

    let admin = Keypair::new();
    let creator = Keypair::new();
    let recipient = Keypair::new();
    let donor = Keypair::new();

    let reviewer1 = Keypair::new();
    let reviewer2 = Keypair::new();
    let reviewer3 = Keypair::new();

    let reviewers = [reviewer1.pubkey(), reviewer2.pubkey(), reviewer3.pubkey()];

    let project_id = 1u64;
    let target_amount = 5_000_000_000u64;

    let first_contribution = 1_000_000_000u64;
    let second_contribution = 500_000_000u64;
    let total_contribution = first_contribution + second_contribution;

    let (config, _) = Pubkey::find_program_address(&[verita::constants::CONFIG_SEED], &program_id);

    let (project, _) = Pubkey::find_program_address(
        &[
            verita::constants::PROJECT_SEED,
            creator.pubkey().as_ref(),
            &project_id.to_le_bytes(),
        ],
        &program_id,
    );

    let (vault, _) = Pubkey::find_program_address(
        &[verita::constants::VAULT_SEED, project.as_ref()],
        &program_id,
    );

    let (receipt, _) = Pubkey::find_program_address(
        &[
            verita::constants::CONTRIBUTION_SEED,
            project.as_ref(),
            donor.pubkey().as_ref(),
        ],
        &program_id,
    );

    // Start LiteSVM and load the Verita program.
    let mut svm = LiteSVM::new();

    let bytes = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/verita.so"));

    svm.add_program(program_id, bytes).unwrap();

    // Fund the wallets.
    svm.airdrop(&admin.pubkey(), 2_000_000_000).unwrap();
    svm.airdrop(&creator.pubkey(), 2_000_000_000).unwrap();
    svm.airdrop(&donor.pubkey(), 3_000_000_000).unwrap();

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
    let initialize_instruction =
        anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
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
        submit(&mut svm, initialize_instruction, &creator),
        "Project initialization failed"
    );

    println!("Project initialized!");

    // STEP 3: Donor contributes 1 SOL.
    let first_contribution_instruction =
        anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
            program_id,
            &verita::instruction::Contribute {
                amount: first_contribution,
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
        submit(&mut svm, first_contribution_instruction, &donor),
        "First contribution failed"
    );

    println!("First contribution successful!");

    // STEP 4: The same donor contributes another 0.5 SOL.
    let second_contribution_instruction =
        anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
            program_id,
            &verita::instruction::Contribute {
                amount: second_contribution,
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
        submit(&mut svm, second_contribution_instruction, &donor),
        "Second contribution failed"
    );

    println!("Second contribution successful!");

    // STEP 5: Verify the accumulated contribution receipt.
    let receipt_account = svm.get_account(&receipt).unwrap();
    let mut receipt_data: &[u8] = &receipt_account.data;

    let receipt_state =
        verita::state::ContributionReceipt::try_deserialize(&mut receipt_data).unwrap();

    assert_eq!(receipt_state.amount, total_contribution);
    assert!(!receipt_state.refunded);

    println!("Accumulated contribution receipt verified!");

    // STEP 6: Attempt a refund before cancellation.
    let early_refund_instruction =
        anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
            program_id,
            &verita::instruction::Refund {}.data(),
            verita::accounts::Refund {
                donor: donor.pubkey(),
                project,
                receipt,
                vault,
                system_program: system_program::ID,
            }
            .to_account_metas(None),
        );

    assert!(
        !submit(&mut svm, early_refund_instruction, &donor),
        "Refund before cancellation must be rejected"
    );

    println!("Refund before cancellation correctly rejected!");

    // STEP 7: Creator cancels the project.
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
        submit(&mut svm, cancel_instruction, &creator),
        "Project cancellation failed"
    );

    println!("Project cancelled successfully!");

    // STEP 8: Record balances immediately before the refund.
    let vault_before = svm.get_account(&vault).unwrap().lamports;
    let donor_before = svm.get_account(&donor.pubkey()).unwrap().lamports;

    assert_eq!(vault_before, total_contribution);

    // STEP 9: Donor claims the full accumulated contribution.
    let refund_instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
        program_id,
        &verita::instruction::Refund {}.data(),
        verita::accounts::Refund {
            donor: donor.pubkey(),
            project,
            receipt,
            vault,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );

    assert!(
        submit(&mut svm, refund_instruction, &donor),
        "Valid donor refund failed"
    );

    println!("Donor refund successful!");

    // STEP 10: Verify the vault balance.
    let vault_after = svm
        .get_account(&vault)
        .map_or(0, |account| account.lamports);

    assert_eq!(
        vault_before - vault_after,
        total_contribution,
        "Vault must decrease by the exact refund amount"
    );

    println!("Vault balance updated correctly!");

    // STEP 11: Verify the donor received the refund.
    let donor_after = svm.get_account(&donor.pubkey()).unwrap().lamports;

    let donor_increase = donor_after - donor_before;

    assert!(
        donor_increase <= total_contribution,
        "Donor balance increase cannot exceed the refund amount"
    );

    assert!(
        donor_increase >= total_contribution - 10_000,
        "Donor should receive the refund less the transaction fee"
    );

    println!("Donor received the correct refund amount!");

    // STEP 12: Verify project refund accounting.
    let project_account = svm.get_account(&project).unwrap();
    let mut project_data: &[u8] = &project_account.data;

    let project_state = verita::state::Project::try_deserialize(&mut project_data).unwrap();

    assert_eq!(project_state.refunded_amount, total_contribution);
    assert_eq!(project_state.total_raised, total_contribution);
    assert_eq!(project_state.released_amount, 0);

    println!("Project refund accounting verified!");

    // STEP 13: Verify the receipt is marked as refunded.
    let receipt_account = svm.get_account(&receipt).unwrap();
    let mut receipt_data: &[u8] = &receipt_account.data;

    let final_receipt =
        verita::state::ContributionReceipt::try_deserialize(&mut receipt_data).unwrap();

    assert!(final_receipt.refunded);
    assert_eq!(final_receipt.amount, total_contribution);

    println!("Contribution receipt marked as refunded!");

    // STEP 14: Attempt to claim the same refund again.
    let duplicate_refund_instruction =
        anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
            program_id,
            &verita::instruction::Refund {}.data(),
            verita::accounts::Refund {
                donor: donor.pubkey(),
                project,
                receipt,
                vault,
                system_program: system_program::ID,
            }
            .to_account_metas(None),
        );

    assert!(
        !submit(&mut svm, duplicate_refund_instruction, &donor),
        "A donor must not receive the same refund twice"
    );

    println!("Duplicate refund correctly rejected!");
    println!("All donor refund tests passed!");

    println!("Original contribution: {} lamports", total_contribution);
    println!("Total refunded: {} lamports", project_state.refunded_amount);
}
