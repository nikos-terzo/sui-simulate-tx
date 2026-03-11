import { SuiGrpcClient, GrpcTypes } from "@mysten/sui/grpc";
import { bcs } from "@mysten/sui/bcs";
import { SUI_CLOCK_OBJECT_ID } from "@mysten/sui/utils";
import { StakingPool } from "./generated/defi_package/defi_package.js";

const PACKAGE_ID = process.env.PACKAGE_ID!;

// --- Fake Clock construction (manual BCS) ---

const ClockStruct = bcs.struct("Clock", {
    id: bcs.Address,
    timestamp_ms: bcs.u64(),
});

function serializeFakeClock(timestamp_ms: bigint): Uint8Array {
    return ClockStruct.serialize({
        id: SUI_CLOCK_OBJECT_ID,
        timestamp_ms,
    }).toBytes();
}

// --- Fake StakingPool construction (using codegen-generated BCS type) ---

function serializeFakePool(
    staked_amount: bigint,
    rate_bps: bigint,
    last_claim_ms: bigint,
): Uint8Array {
    const FAKE_POOL_ID =
        "0xabc";

    return StakingPool.serialize({
        id: FAKE_POOL_ID,
        staked_amount,
        rate_bps,
        last_claim_ms,
    }).toBytes();
}

// --- Main ---

async function main() {
    const client = new SuiGrpcClient({
        network: "testnet",
        baseUrl: "https://fullnode.testnet.sui.io:443",
    });

    // Scenario: 1000 SUI staked at 10% APY (1000 bps), 30 days elapsed
    const stakedAmount = 1_000_000_000_000n; // 1000 SUI in MIST
    const rateBps = 1000n; // 10%
    const lastClaimMs = 0n; // epoch start
    const nowMs = 30n * 24n * 60n * 60n * 1000n; // 30 days later

    // Construct a sparse gRPC transaction directly — no gas, no sender.
    // With checks DISABLED, the server accepts pure bytes as object args.
    const { response } = await client.transactionExecutionService.simulateTransaction({
        transaction: {
            version: 1,
            sender: "0xb0b",
            kind: {
                data: {
                    oneofKind: "programmableTransaction",
                    programmableTransaction: {
                        inputs: [
                            {
                                kind: GrpcTypes.Input_InputKind.PURE,
                                pure: serializeFakePool(stakedAmount, rateBps, lastClaimMs),
                            },
                            {
                                kind: GrpcTypes.Input_InputKind.PURE,
                                pure: serializeFakeClock(nowMs),
                            },
                        ],
                        commands: [
                            {
                                command: {
                                    oneofKind: "moveCall",
                                    moveCall: {
                                        package: PACKAGE_ID,
                                        module: "defi_package",
                                        function: "calculate_reward",
                                        typeArguments: [],
                                        arguments: [
                                            { kind: GrpcTypes.Argument_ArgumentKind.INPUT, input: 0 },
                                            { kind: GrpcTypes.Argument_ArgumentKind.INPUT, input: 1 },
                                        ],
                                    },
                                },
                            },
                        ],
                    },
                },
            },
        },
        checks: GrpcTypes.SimulateTransactionRequest_TransactionChecks.DISABLED,
        readMask: { paths: ["command_outputs", "transaction.effects.status"] },
    });

    const status = response.transaction?.effects?.status;
    if (status && !status.success) {
        console.error("Simulation failed:", status.error);
        return;
    }

    const returnValue = response.commandOutputs?.[0]?.returnValues?.[0]?.value?.value;
    if (!returnValue) {
        console.error("No return value found");
        return;
    }

    const reward = bcs.u64().parse(Uint8Array.from(returnValue));

    // Match the Move contract's calculation:
    // staked_amount * rate_bps * elapsed_ms / (10_000 * ms_per_year)
    const msPerYear = 365n * 24n * 60n * 60n * 1000n;
    const expectedReward =
        stakedAmount * rateBps * nowMs / (10_000n * msPerYear);

    console.log("=== Fake Object Simulation Results ===");
    console.log(`Staked amount: ${stakedAmount / 1_000_000_000n} SUI`);
    console.log(`Rate: ${rateBps} bps (${Number(rateBps) / 100}%)`);
    console.log(`Time elapsed: 30 days`);
    console.log(`Reward from chain: ${reward} MIST (${Number(reward) / 1e9} SUI)`);
    console.log(`Expected reward:   ${expectedReward} MIST (${Number(expectedReward) / 1e9} SUI)`);
    console.log(`Match: ${BigInt(reward) === expectedReward}`);
}

main().catch(console.error);
