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
fn test_cancel_project() {
    let program_id = verita::id();

    let admin = Keypair::new();
    let creator = Keypair::new();
    let attacker = Keypair::new();
    let recipient = Keypair::new();
    let donor = Keypair::new();

    let reviewer1 = Keypair::new();
    let reviewer2 = Keypair::new();
    let reviewer3 = Keypair::new();

    let reviewers = [reviewer1.pubkey(), reviewer2.pubkey(), reviewer3.pubkey()];

    let project_id = 1u64;
    let target_amount = 5_000_000_000u64;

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

    // Fund all wallets needed by the test.
    svm.airdrop(&admin.pubkey(), 2_000_000_000).unwrap();
    svm.airdrop(&creator.pubkey(), 2_000_000_000).unwrap();
    svm.airdrop(&attacker.pubkey(), 2_000_000_000).unwrap();
    svm.airdrop(&donor.pubkey(), 2_000_000_000).unwrap();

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

    let config_message = Message::new_with_blockhash(
        &[config_instruction],
        Some(&admin.pubkey()),
        &svm.latest_blockhash(),
    );

    let config_transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(config_message), &[&admin]).unwrap();

    svm.send_transaction(config_transaction)
        .expect("Platform configuration initialization failed");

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

    let initialize_message = Message::new_with_blockhash(
        &[initialize_instruction],
        Some(&creator.pubkey()),
        &svm.latest_blockhash(),
    );

    let initialize_transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(initialize_message), &[&creator])
            .unwrap();

    svm.send_transaction(initialize_transaction)
        .expect("Project initialization failed");

    println!("Project initialized successfully!");

    // STEP 3: An unauthorised wallet attempts cancellation.
    let unauthorized_instruction =
        anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
            program_id,
            &verita::instruction::CancelProject {}.data(),
            verita::accounts::CancelProject {
                creator: attacker.pubkey(),
                project,
            }
            .to_account_metas(None),
        );

    let unauthorized_message = Message::new_with_blockhash(
        &[unauthorized_instruction],
        Some(&attacker.pubkey()),
        &svm.latest_blockhash(),
    );

    let unauthorized_transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(unauthorized_message), &[&attacker])
            .unwrap();

    let unauthorized_result = svm.send_transaction(unauthorized_transaction);

    assert!(
        unauthorized_result.is_err(),
        "An unauthorised wallet must not cancel another creator's project"
    );

    println!("Unauthorised cancellation correctly rejected!");

    // STEP 4: The actual project creator cancels the project.
    let cancel_instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
        program_id,
        &verita::instruction::CancelProject {}.data(),
        verita::accounts::CancelProject {
            creator: creator.pubkey(),
            project,
        }
        .to_account_metas(None),
    );

    let cancel_message = Message::new_with_blockhash(
        &[cancel_instruction],
        Some(&creator.pubkey()),
        &svm.latest_blockhash(),
    );

    let cancel_transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(cancel_message), &[&creator])
            .unwrap();

    svm.send_transaction(cancel_transaction)
        .expect("Project creator should be able to cancel the project");

    println!("Project creator successfully cancelled the project!");

    // STEP 5: Verify the on-chain project status.
    let project_account = svm.get_account(&project).unwrap();
    let mut project_data: &[u8] = &project_account.data;

    let project_state = verita::state::Project::try_deserialize(&mut project_data).unwrap();

    assert_eq!(project_state.status, verita::constants::STATUS_CANCELLED);

    println!("Project cancellation status verified!");

    // STEP 6: Attempt a contribution after cancellation.
    let contribution_instruction =
        anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
            program_id,
            &verita::instruction::Contribute {
                amount: 500_000_000,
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

    let contribution_message = Message::new_with_blockhash(
        &[contribution_instruction],
        Some(&donor.pubkey()),
        &svm.latest_blockhash(),
    );

    let contribution_transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(contribution_message), &[&donor])
            .unwrap();

    let contribution_result = svm.send_transaction(contribution_transaction);

    assert!(
        contribution_result.is_err(),
        "Contributions must be rejected after project cancellation"
    );

    println!("Contribution after cancellation correctly rejected!");
    println!("Project cancellation test passed!");
}
