# Simulate Move Transactions with Fake Objects

Demonstrates how to fully simulate a Sui Move transaction by crafting fake objects via BCS serialization — no on-chain state needed.

## The Trick

The gRPC `simulateTransaction` API with `checks: DISABLED` accepts raw BCS bytes as object arguments. This means you can:

1. **Redefine any public struct's layout** in BCS
2. **Serialize fake objects** with arbitrary field values (including `UID`)
3. **Pass them directly** into the Move runtime as if they were real on-chain objects

This works for any object type — even system objects like `Clock`.

## Project Structure

```
defi_package/          # Move smart contract
  sources/
    defi_package.move  # StakingPool struct + calculate_reward function

typescript/            # Simulation script
  src/
    simulate.ts        # Crafts fake StakingPool & Clock, calls simulateTransaction
    generated/         # BCS types from @mysten/codegen
  .env                 # PACKAGE_ID for the published contract
```

## Move Contract

A simple staking reward calculator that takes **objects** (not pure values):

```move
public struct StakingPool has key {
    id: UID,
    staked_amount: u64,
    rate_bps: u64,
    last_claim_ms: u64,
}

public fun calculate_reward(pool: &StakingPool, clock: &Clock): u64 { ... }
```

## How the Simulation Works

The TypeScript script:

1. **Serializes a fake `StakingPool`** using codegen-generated BCS types
2. **Serializes a fake `Clock`** with a custom timestamp (manual BCS)
3. **Constructs a sparse gRPC transaction** — no gas coin, no real sender (`0xb0b`)
4. **Calls `simulateTransaction`** with `checks: DISABLED` to bypass object existence checks
5. **Parses the return value** (reward in MIST) from the simulation response

Key insight: the sparse gRPC proto format lets you skip gas/sender resolution entirely. The high-level `Transaction` builder won't work here because it tries to resolve object types with checks enabled.

## Run It

```bash
cd typescript
pnpm install
npx tsx --env-file=.env src/simulate.ts
```

Output:
```
=== Fake Object Simulation Results ===
Staked amount: 1000 SUI
Rate: 1000 bps (10%)
Time elapsed: 30 days
Reward from chain: 8219178082 MIST (8.219178082 SUI)
Expected reward:   8219178082 MIST (8.219178082 SUI)
Match: true
```

## Dependencies

- `@mysten/sui` ^2.6.0 — gRPC client and BCS primitives
- `@mysten/codegen` ^0.8.2 — generates TypeScript BCS types from Move packages
