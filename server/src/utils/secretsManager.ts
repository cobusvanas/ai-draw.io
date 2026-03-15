import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

const client = new SecretsManagerClient({ region: process.env.AWS_REGION || 'af-south-1' });
let loaded = false;

export async function loadSecrets(): Promise<void> {
  if (loaded) return;

  const useLocally = process.env.USE_SECRETS_MANAGER_LOCAL === 'true';
  const isLocal = process.env.STAGE === 'local';

  if (isLocal && !useLocally) {
    loaded = true;
    return;
  }

  const secretName = process.env.SECRETS_MANAGER_NAME;
  if (!secretName) return;

  try {
    const { SecretString } = await client.send(
      new GetSecretValueCommand({ SecretId: secretName }),
    );
    if (SecretString) {
      const secrets = JSON.parse(SecretString) as Record<string, string>;
      Object.entries(secrets).forEach(([k, v]) => {
        if (!process.env[k]) process.env[k] = String(v);
      });
    }
    loaded = true;
  } catch (err) {
    console.error('Secrets Manager load failed, falling back to env:', err);
    loaded = true;
  }
}
