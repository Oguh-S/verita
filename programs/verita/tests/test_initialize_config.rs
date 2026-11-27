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
fn test_initialize_config() {
    let program_id = verita::id();

    let admin = Keypair::new();

    // Create three independent reviewer wallets.
    let reviewer1 = Keypair::new();
    let reviewer2 = Keypair::new();
    let reviewer3 = Keypair::new();

    let reviewers = [reviewer1.pubkey(), reviewer2.pubkey(), reviewer3.pubkey()];

    // Derive the platform configuration PDA.
    let (config, _) = Pubkey::find_program_address(&[verita::constants::CONFIG_SEED], &program_id);

    let mut svm = LiteSVM::new();

    // Load the compiled Verita program.
    let bytes = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/verita.so"));

    svm.add_program(program_id, bytes).unwrap();

    // Fund the administrator.
    svm.airdrop(&admin.pubkey(), 2_000_000_000).unwrap();

    // Create the initialization instruction.
    let instruction = anchor_lang::solana_program::instruction::Instruction::new_with_bytes(
        program_id,
        &verita::instruction::InitializeConfig { reviewers }.data(),
        verita::accounts::InitializeConfig {
            admin: admin.pubkey(),
            config,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );

    let blockhash = svm.latest_blockhash();

    let message = Message::new_with_blockhash(&[instruction], Some(&admin.pubkey()), &blockhash);

    let transaction =
        VersionedTransaction::try_new(VersionedMessage::Legacy(message), &[&admin]).unwrap();

    // Execute the instruction.
    let result = svm.send_transaction(transaction);

    assert!(
        result.is_ok(),
        "Configuration initialization failed: {:?}",
        result.err()
    );

    // Retrieve and deserialize the configuration account.
    let config_account = svm.get_account(&config).unwrap();

    let mut data: &[u8] = &config_account.data;

    let config_state = verita::state::PlatformConfig::try_deserialize(&mut data).unwrap();

    // Verify the stored administrator and reviewers.
    assert_eq!(config_state.admin, admin.pubkey());
    assert_eq!(config_state.reviewers, reviewers);

    println!("Platform configuration initialized successfully!");
    println!("Administrator: {}", config_state.admin);
    println!("Reviewer 1: {}", config_state.reviewers[0]);
    println!("Reviewer 2: {}", config_state.reviewers[1]);
    println!("Reviewer 3: {}", config_state.reviewers[2]);
}
