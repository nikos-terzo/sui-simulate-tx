/**************************************************************
 * THIS FILE IS GENERATED AND SHOULD NOT BE MANUALLY MODIFIED *
 **************************************************************/
import { MoveStruct, normalizeMoveArguments, type RawTransactionArgument } from '../utils/index.js';
import { bcs } from '@mysten/sui/bcs';
import { type Transaction } from '@mysten/sui/transactions';
const $moduleName = '@local-pkg/defi_package::defi_package';
export const StakingPool = new MoveStruct({ name: `${$moduleName}::StakingPool`, fields: {
        id: bcs.Address,
        staked_amount: bcs.u64(),
        rate_bps: bcs.u64(),
        last_claim_ms: bcs.u64()
    } });
export interface CalculateRewardArguments {
    pool: RawTransactionArgument<string>;
}
export interface CalculateRewardOptions {
    package?: string;
    arguments: CalculateRewardArguments | [
        pool: RawTransactionArgument<string>
    ];
}
/**
 * Calculates pending reward based on elapsed time since last claim. reward =
 * staked_amount _ rate_bps _ elapsed_ms / (10_000 \* MS_PER_YEAR)
 */
export function calculateReward(options: CalculateRewardOptions) {
    const packageAddress = options.package ?? '@local-pkg/defi_package';
    const argumentsTypes = [
        null,
        '0x2::clock::Clock'
    ] satisfies (string | null)[];
    const parameterNames = ["pool"];
    return (tx: Transaction) => tx.moveCall({
        package: packageAddress,
        module: 'defi_package',
        function: 'calculate_reward',
        arguments: normalizeMoveArguments(options.arguments, argumentsTypes, parameterNames),
    });
}