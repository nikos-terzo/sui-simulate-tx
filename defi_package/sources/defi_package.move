module defi_package::defi_package;

use sui::clock::Clock;

public struct StakingPool has key {
    id: UID,
    staked_amount: u64,
    rate_bps: u64,
    last_claim_ms: u64,
}

/// Calculates pending reward based on elapsed time since last claim.
/// reward = staked_amount * rate_bps * elapsed_ms / (10_000 * MS_PER_YEAR)
public fun calculate_reward(pool: &StakingPool, clock: &Clock): u64 {
    let now = clock.timestamp_ms();
    let elapsed_ms = now - pool.last_claim_ms;
    let ms_per_year: u64 = 365 * 24 * 60 * 60 * 1000;
    // Use u128 intermediate to avoid overflow
    let result = (pool.staked_amount as u128)
        * (pool.rate_bps as u128)
        * (elapsed_ms as u128)
        / (10_000u128 * (ms_per_year as u128));
    result as u64
}
