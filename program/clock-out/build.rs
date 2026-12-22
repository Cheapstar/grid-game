use std::{env, fs, path::PathBuf};
fn main() {
    let mut output = String::new();
    for (name, template) in [
        ("CLOCK_PROGRAM_ID", "declare_id!(\"@\");"),
        ("CLOCK_ADMIN", "pub const ADMIN: Pubkey = pubkey!(\"@\");"),
    ] {
        println!("cargo:rerun-if-env-changed={name}");
        let key = env::var(name)
            .unwrap_or_else(|_| "8TuPodLHwcZtwhGCHBHenHyQhSQdEve9aEpDAwLBemNm".to_owned());
        assert!(key.chars().all(|c| c.is_ascii_alphanumeric()));
        output.push_str(&template.replace('@', &key));
    }
    fs::write(
        PathBuf::from(env::var("OUT_DIR").unwrap()).join("identity.rs"),
        output,
    )
    .unwrap();
}
