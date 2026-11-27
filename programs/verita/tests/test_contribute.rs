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

#[test]
fn test_contribute() {
    let program_id = verita::id();

    // Create the platform administrator and three authorised reviewers.
    let admin = Keypair::new();
    let reviewer1 = Keypair::new();
    let reviewer2 = Keypair::new();
    let reviewer3 = Keypair::new();

    let reviewers = [reviewer1.pubkey(), reviewer2.pubkey(), reviewer3.pubkey()];

    let creator = Keypair::new();
    let donor = Keypair::new();
    let recipient = Keypair::new();

    let project_id = 1u64;
    let target_amount = 5_000_000_000u64;
    let contribution_amount = 1_000_000_000u64;

    // Derive the global platform configuration PDA.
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

    // Derive the escrow vault PDA.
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

    let mut svm = LiteSVM::new();

    // Load the compiled Verita program.
    let bytes = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/verita.so"));

    svm.add_program(program_id, bytes).unwrap();

    // Fund administrator, creator and donor with test SOL.
    svm.airdrop(&admin.pubkey(), 2_000_000_000).unwrap();

    svm.airdrop(&creator.pubkey(), 2_000_000_000).unwrap();

    svm.airdrop(&donor.pubkey(), 2_000_000_000).unwrap();

    // STEP 1: Initialize the platform configuration.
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

    let config_message = Message::new_with_blockhash(
        &[config_instruction],
        Some(&admin.pubkey()),
        &svm.latest_blockhash(),
    );

    let config_transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(config_message), &[&admin]).unwrap();

    svm.send_transaction(config_transaction)
        .expect("Platform configuration initialization failed");

    println!("Platform configuration initialized successfully!");

    // STEP 2: Initialize the project using the platform configuration.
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

    let blockhash = svm.latest_blockhash();

    let initialize_message = Message::new_with_blockhash(
        &[initialize_instruction],
        Some(&creator.pubkey()),
        &blockhash,
    );

    let initialize_transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(initialize_message), &[&creator])
            .unwrap();

    svm.send_transaction(initialize_transaction)
        .expect("Project initialization failed");

    // Create the contribution instruction.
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

    // Sign and submit the contribution transaction.
    let blockhash = svm.latest_blockhash();

    let contribute_message =
        Message::new_with_blockhash(&[contribute_instruction], Some(&donor.pubkey()), &blockhash);

    let contribute_transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(contribute_message), &[&donor])
            .unwrap();

    let result = svm.send_transaction(contribute_transaction);

    assert!(result.is_ok(), "Contribution failed: {:?}", result.err());

    // Verify the project's updated state.
    let project_account = svm.get_account(&project).unwrap();

    let mut data: &[u8] = &project_account.data;

    let project_state = verita::state::Project::try_deserialize(&mut data).unwrap();

    assert_eq!(project_state.total_raised, contribution_amount);

    // Verify the donor's contribution receipt.
    let receipt_account = svm.get_account(&receipt).unwrap();

    let mut receipt_data: &[u8] = &receipt_account.data;

    let receipt_state =
        verita::state::ContributionReceipt::try_deserialize(&mut receipt_data).unwrap();

    assert_eq!(receipt_state.project, project);
    assert_eq!(receipt_state.donor, donor.pubkey());
    assert_eq!(receipt_state.amount, contribution_amount);
    assert!(!receipt_state.refunded);

    println!("Contribution receipt verified successfully!");

    // Verify that the escrow vault received the SOL.
    let vault_account = svm.get_account(&vault).unwrap();

    assert_eq!(vault_account.lamports, contribution_amount);

    // TEST 1: Allow the same donor to contribute again.
    let second_contribution = 500_000_000u64;

    let second_instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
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

    let second_message = Message::new_with_blockhash(
        &[second_instruction],
        Some(&donor.pubkey()),
        &svm.latest_blockhash(),
    );

    let second_transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(second_message), &[&donor]).unwrap();

    svm.send_transaction(second_transaction)
        .expect("Second contribution failed");

    let expected_total = contribution_amount + second_contribution;

    // Verify that the project total was updated.
    let updated_project_account = svm.get_account(&project).unwrap();
    let mut updated_project_data: &[u8] = &updated_project_account.data;
    let updated_project_state =
        verita::state::Project::try_deserialize(&mut updated_project_data).unwrap();

    assert_eq!(updated_project_state.total_raised, expected_total);

    // Verify that the existing receipt accumulated both contributions.
    let updated_receipt_account = svm.get_account(&receipt).unwrap();
    let mut updated_receipt_data: &[u8] = &updated_receipt_account.data;
    let updated_receipt_state =
        verita::state::ContributionReceipt::try_deserialize(&mut updated_receipt_data).unwrap();

    assert_eq!(updated_receipt_state.amount, expected_total);
    assert!(!updated_receipt_state.refunded);

    // Verify that the vault received both contributions.
    let updated_vault_account = svm.get_account(&vault).unwrap();
    assert_eq!(updated_vault_account.lamports, expected_total);

    println!("Second contribution successful!");
    println!("Donor receipt correctly accumulated both contributions!");

    // TEST 1: Reject a zero contribution.
    let zero_instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
        program_id,
        &verita::instruction::Contribute { amount: 0 }.data(),
        verita::accounts::Contribute {
            donor: donor.pubkey(),
            project,
            receipt,
            vault,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );

    let blockhash = svm.latest_blockhash();

    let zero_message =
        Message::new_with_blockhash(&[zero_instruction], Some(&donor.pubkey()), &blockhash);

    let zero_transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(zero_message), &[&donor]).unwrap();

    let zero_result = svm.send_transaction(zero_transaction);

    assert!(
        zero_result.is_err(),
        "Zero contribution should have been rejected"
    );

    println!("Zero contribution correctly rejected!");

    // TEST 2: Reject a contribution exceeding the funding target.
    let excessive_instruction =
        anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
            program_id,
            &verita::instruction::Contribute {
                amount: 4_000_000_001,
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

    let blockhash = svm.latest_blockhash();

    let excessive_message =
        Message::new_with_blockhash(&[excessive_instruction], Some(&donor.pubkey()), &blockhash);

    let excessive_transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(excessive_message), &[&donor])
            .unwrap();

    let excessive_result = svm.send_transaction(excessive_transaction);

    assert!(
        excessive_result.is_err(),
        "Contribution exceeding the funding target should have been rejected"
    );

    println!("Excessive contribution correctly rejected!");

    // Verify failed transactions did not change escrow accounting.
    let final_project_account = svm.get_account(&project).unwrap();

    let mut final_data: &[u8] = &final_project_account.data;

    let final_project_state = verita::state::Project::try_deserialize(&mut final_data).unwrap();

    let final_vault_account = svm.get_account(&vault).unwrap();

    assert_eq!(final_project_state.total_raised, expected_total);

    assert_eq!(final_vault_account.lamports, expected_total);

    println!("Escrow balance remained unchanged after rejected contributions!");

    println!("Contribution test passed!");
    println!("First contribution: {} lamports", contribution_amount);
    println!("Second contribution: {} lamports", second_contribution);
    println!(
        "Total raised: {} lamports",
        final_project_state.total_raised
    );
    println!("Vault balance: {} lamports", final_vault_account.lamports);
}
