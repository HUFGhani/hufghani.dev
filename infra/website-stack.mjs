import path from 'node:path';
import {
	CfnOutput, Duration, RemovalPolicy, Stack, aws_certificatemanager,
	aws_cloudfront, aws_cloudfront_origins, aws_iam, aws_lambda,
	aws_scheduler, aws_scheduler_targets, aws_s3, aws_s3_deployment
} from 'aws-cdk-lib';
import { appDir, certificateArn, domainName, lambdaMemorySize } from './config.mjs';

export class WebsiteStack extends Stack {
	constructor(scope, id, props = {}) {
		super(scope, id, props);
		const preview = props.preview === true;
		const edge = new aws_cloudfront.experimental.EdgeFunction(this, 'Edge', {
			code: aws_lambda.Code.fromAsset(path.resolve('build/edge')), handler: 'server.handler',
			runtime: aws_lambda.Runtime.NODEJS_LATEST, timeout: Duration.seconds(30), memorySize: lambdaMemorySize
		});
		const routingFunction = preview ? undefined : new aws_cloudfront.Function(this, 'CF2', {
			code: aws_cloudfront.FunctionCode.fromFile({ filePath: path.resolve('infra/cloudfront-function.js') })
		});
		const bucket = new aws_s3.Bucket(this, 'Bucket', preview
			? { autoDeleteObjects: true, removalPolicy: RemovalPolicy.DESTROY } : {});
		const staticBehavior = {
			viewerProtocolPolicy: aws_cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
			originRequestPolicy: aws_cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
			origin: new aws_cloudfront_origins.S3Origin(bucket),
			...(routingFunction ? { functionAssociations: [{
				function: routingFunction, eventType: aws_cloudfront.FunctionEventType.VIEWER_REQUEST
			}] } : {})
		};
		const distribution = new aws_cloudfront.Distribution(this, 'CloudFront', {
			...(preview ? {} : {
				domainNames: [domainName],
				certificate: aws_certificatemanager.Certificate.fromCertificateArn(this, 'CertificateManagerCertificate', certificateArn)
			}),
			defaultBehavior: {
				...staticBehavior, cachePolicy: aws_cloudfront.CachePolicy.CACHING_DISABLED,
				allowedMethods: aws_cloudfront.AllowedMethods.ALLOW_ALL,
				edgeLambdas: [{ functionVersion: edge, eventType: aws_cloudfront.LambdaEdgeEventType.ORIGIN_REQUEST, includeBody: true }]
			},
			httpVersion: aws_cloudfront.HttpVersion.HTTP2_AND_3,
			additionalBehaviors: { [`/${appDir}/*`]: staticBehavior }
		});
		new aws_s3_deployment.BucketDeployment(this, 'S3Deploy', {
			sources: [aws_s3_deployment.Source.asset(path.resolve('build/s3'))],
			destinationBucket: bucket, distribution, memoryLimit: 1024
		});
		if (preview) {
			const expiresAt = new Date(props.previewExpiresAt);
			if (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date()) {
				throw new Error('PREVIEW_EXPIRES_AT must be a valid future ISO-8601 timestamp.');
			}
			const cleanup = new aws_lambda.Function(this, 'PreviewExpiryCleanup', {
				runtime: aws_lambda.Runtime.NODEJS_22_X, handler: 'preview-cleanup.handler',
				code: aws_lambda.Code.fromAsset(path.resolve('infra')), timeout: Duration.seconds(30),
				environment: { PREVIEW_STACK_NAME: this.stackName }
			});
			cleanup.addToRolePolicy(new aws_iam.PolicyStatement({
				actions: ['cloudformation:DeleteStack'],
				resources: [this.formatArn({ service: 'cloudformation', resource: 'stack', resourceName: `${this.stackName}/*` })]
			}));
			new aws_scheduler.Schedule(this, 'PreviewExpirySchedule', {
				schedule: aws_scheduler.ScheduleExpression.at(expiresAt), timeZone: aws_scheduler.TimeZone.UTC,
				flexibleTimeWindow: aws_scheduler.TimeWindow.off(),
				actionAfterCompletion: aws_scheduler.ActionAfterCompletion.DELETE,
				target: new aws_scheduler_targets.LambdaInvoke(cleanup),
				description: `Delete preview environment for PR #${props.previewPullRequest}`
			});
		}
		new CfnOutput(this, 'Deployed URL', {
			description: 'Deployed URL', value: preview ? `https://${distribution.distributionDomainName}` : `https://${domainName}`
		});
		new CfnOutput(this, 'CloudFront URL', { description: 'CloudFront URL', value: `https://${distribution.distributionDomainName}` });
	}
}
