/**
 * aws.js — lazily created AWS SDK clients (S3, SES, Bedrock).
 *
 * Why lazy: the app must boot and work locally with no AWS account at all.
 * A client is only built the first time a feature asks for it.
 *
 * Credentials: on Elastic Beanstalk the SDK picks up the instance profile role
 * automatically, so there are no access keys in code or env vars.
 *
 * Bedrock: the client exists, but AI stays OFF unless ai_settings.ai_enabled is
 * true (checked by services/ai). This file never decides to call AI by itself.
 */
const env = require('./env');

const cache = {};

/** Require an optional SDK package; return null (not crash) if it isn't installed. */
function optionalRequire(name) {
  try {
    return require(name);
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND') return null;
    throw err;
  }
}

function getS3() {
  if (!cache.s3) {
    const sdk = optionalRequire('@aws-sdk/client-s3');
    if (!sdk) throw new Error('@aws-sdk/client-s3 is not installed');
    cache.s3 = new sdk.S3Client({ region: env.AWS_REGION });
  }
  return cache.s3;
}

function getSES() {
  if (!cache.ses) {
    const sdk = optionalRequire('@aws-sdk/client-ses');
    if (!sdk) throw new Error('@aws-sdk/client-ses is not installed');
    cache.ses = new sdk.SESClient({ region: env.AWS_REGION });
  }
  return cache.ses;
}

function getBedrock() {
  if (!cache.bedrock) {
    const sdk = optionalRequire('@aws-sdk/client-bedrock-runtime');
    if (!sdk) throw new Error('@aws-sdk/client-bedrock-runtime is not installed');
    cache.bedrock = new sdk.BedrockRuntimeClient({ region: env.AWS_REGION });
  }
  return cache.bedrock;
}

module.exports = {
  region: env.AWS_REGION,
  s3Bucket: env.S3_BUCKET,
  sesFromEmail: env.SES_FROM_EMAIL,
  bedrockModelId: env.BEDROCK_MODEL_ID,
  getS3,
  getSES,
  getBedrock,
};
