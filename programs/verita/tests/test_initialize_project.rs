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
fn test_initialize_project() {
    let program_id = verita::id();

    // Create the administrator, creator, recipient and reviewers.
    let admin = Keypair::new();
    let creator = Keypair::new();
    let recipient = Keypair::new();

    let reviewer1 = Keypair::new();
    let reviewer2 = Keypair::new();
    let reviewer3 = Keypair::new();

    let reviewers = [reviewer1.pubkey(), reviewer2.pubkey(), reviewer3.pubkey()];

    let project_id = 1u64;
    let target_amount = 5_000_000_000u64;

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

    // Derive the project's SOL vault PDA.
    let (vault, _) = Pubkey::find_program_address(
        &[verita::constants::VAULT_SEED, project.as_ref()],
        &program_id,
    );

    // Start LiteSVM.
    let mut svm = LiteSVM::new();

    let bytes = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/verita.so"));

    svm.add_program(program_id, bytes).unwrap();

    // Fund the administrator and project creator.
    svm.airdrop(&admin.pubkey(), 2_000_000_000).unwrap();

    svm.airdrop(&creator.pubkey(), 2_000_000_000).unwrap();

    // STEP 1: Initialise platform configuration.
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

    let config_result = svm.send_transaction(config_transaction);

    assert!(
        config_result.is_ok(),
        "Platform configuration initialization failed: {:?}",
        config_result.err()
    );

    println!("Platform configuration initialized successfully!");

    // STEP 2: Initialise the project using the platform configuration.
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

    let project_message = Message::new_with_blockhash(
        &[project_instruction],
        Some(&creator.pubkey()),
        &svm.latest_blockhash(),
    );

    let project_transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(project_message), &[&creator])
            .unwrap();

    let result = svm.send_transaction(project_transaction);

    assert!(
        result.is_ok(),
        "Project initialization failed: {:?}",
        result.err()
    );

    println!("Project initialized successfully!");

    // STEP 3: Read and verify the project account.
    let project_account = svm.get_account(&project).unwrap();

    let mut data: &[u8] = &project_account.data;

    let project_state = verita::state::Project::try_deserialize(&mut data).unwrap();

    assert_eq!(project_state.project_id, project_id);
    assert_eq!(project_state.creator, creator.pubkey());
    assert_eq!(project_state.recipient, recipient.pubkey());
    assert_eq!(project_state.target_amount, target_amount);
    assert_eq!(project_state.total_raised, 0);
    assert_eq!(project_state.released_amount, 0);

    assert_eq!(project_state.status, verita::constants::STATUS_FUNDRAISING);

    // Verify that the project inherited all three authorised reviewers.
    assert_eq!(project_state.reviewers, reviewers);

    println!("All three reviewers correctly copied into the project!");
}
