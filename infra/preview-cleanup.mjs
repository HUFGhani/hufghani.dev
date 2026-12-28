import { CloudFormationClient, DeleteStackCommand } from '@aws-sdk/client-cloudformation';

const cloudformation = new CloudFormationClient({});

export const handler = async () => {
	const stackName = process.env.PREVIEW_STACK_NAME;
	if (!stackName) throw new Error('PREVIEW_STACK_NAME is required.');
	await cloudformation.send(new DeleteStackCommand({ StackName: stackName }));
	return { statusCode: 202, body: `Deletion requested for ${stackName}` };
};
