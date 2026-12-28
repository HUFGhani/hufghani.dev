import { App } from 'aws-cdk-lib';
import { WebsiteStack } from './website-stack.mjs';

const app = new App();
const account = process.env.CDK_DEFAULT_ACCOUNT;
const region = 'us-east-1';
const preview = process.env.PREVIEW_MODE === 'true';

if (preview) {
	const pullRequest = process.env.PREVIEW_PR_NUMBER;
	const runId = process.env.PREVIEW_RUN_ID;
	const expiresAt = process.env.PREVIEW_EXPIRES_AT;
	if (!/^\d+$/.test(pullRequest ?? '') || !/^\d+$/.test(runId ?? '') || !expiresAt) {
		throw new Error('Preview deployments require PREVIEW_PR_NUMBER, PREVIEW_RUN_ID and PREVIEW_EXPIRES_AT.');
	}
	const stackName = `hufghani-preview-pr-${pullRequest}-${runId}`;
	new WebsiteStack(app, stackName, { stackName, env: { account, region }, preview: true, previewExpiresAt: expiresAt, previewPullRequest: pullRequest });
} else {
	new WebsiteStack(app, 'hufghani-personal-website', { env: { account, region } });
}
