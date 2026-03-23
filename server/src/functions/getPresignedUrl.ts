import type { APIGatewayProxyHandler } from 'aws-lambda';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';
import { loadSecrets } from '../utils/secretsManager';
import { getAuthUser } from '../middleware/auth';
import { ok, err } from '../utils/response';

const getS3Client = () => {
  const isLocal = process.env.STAGE === 'local' && process.env.S3_ENDPOINT;
  return new S3Client({
    region: process.env.AWS_REGION || 'af-south-1',
    ...(isLocal && {
      endpoint: process.env.S3_ENDPOINT,
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'test',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
      },
    }),
  });
};

export const handler: APIGatewayProxyHandler = async (event) => {
  await loadSecrets();

  try {
    getAuthUser(event);
  } catch {
    return err('Unauthorized', 401);
  }

  const { fileType, folder = 'uploads' } = JSON.parse(event.body || '{}') as {
    fileType?: string;
    folder?: string;
  };

  if (!fileType) return err('fileType is required');

  const ext = fileType.split('/')[1];
  const key = `${folder}/${uuidv4()}-${Date.now()}.${ext}`;

  const command = new PutObjectCommand({
    Bucket: process.env.S3_UPLOADS_BUCKET!,
    Key: key,
    ContentType: fileType,
  });

  const presignedUrl = await getSignedUrl(getS3Client(), command, { expiresIn: 300 });

  const publicUrl =
    process.env.STAGE === 'local'
      ? `http://localhost:4566/${process.env.S3_UPLOADS_BUCKET}/${key}`
      : `https://${process.env.S3_UPLOADS_BUCKET}.s3.${process.env.AWS_REGION || 'af-south-1'}.amazonaws.com/${key}`;

  return ok({ presignedUrl, key, publicUrl });
};
