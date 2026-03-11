import type { SuiCodegenConfig } from '@mysten/codegen/config';

const config: SuiCodegenConfig = {
	output: './src/generated',
	generateSummaries: true,
	prune: true,
	packages: [
		{
			package: '@local-pkg/defi_package',
			path: '../defi_package',
		},
	],
};

export default config;
