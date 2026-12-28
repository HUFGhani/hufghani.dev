# Temporary pull request previews

Run the **Temporary PR preview environment** workflow manually from Actions. Supply an open pull request targeting `master`, then choose a lifetime of 30, 60, 90, or 120 minutes (90 by default).

Each run creates its own CDK stack and CloudFront distribution with a generated `cloudfront.net` hostname. It does not attach the production domain or certificate, and preview requests bypass the production canonical-host redirect function. The workflow comments with the URL and expiry.

A one-time EventBridge Scheduler schedule invokes a small Lambda at expiry. The Lambda requests deletion of the preview CloudFormation stack. The S3 bucket is configured for automatic object deletion. CloudFront deletion can take longer than the selected lifetime: expiry is when deletion is requested, not a guarantee that every resource has disappeared by that exact minute.

Configure a GitHub Actions environment named `preview` and protect it with required reviewers before enabling this workflow. Use AWS credentials scoped to preview stack/resource lifecycle wherever possible; do not use administrator credentials. The workflow builds and synthesizes PR code before AWS credentials are configured, then deploys the synthesized cloud assembly. Review environment protection and IAM scope before allowing previews from untrusted contributors.

The existing required pull-request checks are unchanged. Previews are opt-in and are not created for every PR. If deployment fails after stack creation, the workflow attempts immediate deletion. Manual cleanup is also available through the **Destroy temporary preview environment** workflow by supplying the exact stack name. Alternatively, delete `hufghani-preview-pr-<PR>-<run-id>` in CloudFormation in `us-east-1`.
