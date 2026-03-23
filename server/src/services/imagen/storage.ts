import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';

// ─── Singleton S3 Client ──────────────────────────────────────────────────────

/**
 * Single S3Client instance reused across warm Lambda invocations.
 * LocalStack is auto-detected via STAGE + S3_ENDPOINT environment variables.
 */
let _s3: S3Client | null = null;

function getS3Client(): S3Client {
  if (!_s3) {
    const isLocal = process.env.STAGE === 'local' && !!process.env.S3_ENDPOINT;
    _s3 = new S3Client({
      region: process.env.AWS_REGION ?? 'af-south-1',
      ...(isLocal && {
        // LocalStack requires path-style addressing and fixed test credentials
        endpoint:      process.env.S3_ENDPOINT,
        forcePathStyle: true,
        credentials: {
          accessKeyId:     process.env.AWS_ACCESS_KEY_ID     ?? 'test',
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? 'test',
        },
      }),
    });
  }
  return _s3;
}

// ─── Key + URL Construction ───────────────────────────────────────────────────

/**
 * Generate a unique, collision-resistant S3 key for a generated image.
 *
 * Format: `{prefix}/{uuid}.png`
 * UUIDs are already unique — a timestamp suffix is unnecessary.
 *
 * @example
 * buildImageKey()            → 'generated/550e8400-e29b-41d4-a716-446655440000.png'
 * buildImageKey('previews')  → 'previews/550e8400-e29b-41d4-a716-446655440000.png'
 */
export function buildImageKey(prefix = 'generated'): string {
  return `${prefix}/${uuidv4()}.png`;
}

/**
 * Resolve the public URL for an S3 object.
 *
 * - **Local (LocalStack)**: `http://localhost:4566/{bucket}/{key}`
 * - **AWS**: `https://{bucket}.s3.{region}.amazonaws.com/{key}`
 *
 * The bucket is publicly readable (via the `s3:GetObject` bucket policy in
 * `serverless.yml`), so these URLs are directly usable in `<img>` tags.
 */
export function buildImageUrl(key: string): string {
  const bucket = process.env.S3_GENERATED_BUCKET!;
  const region = process.env.AWS_REGION ?? 'af-south-1';

  if (process.env.STAGE === 'local') {
    return `http://localhost:4566/${bucket}/${key}`;
  }
  return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
}

// ─── Upload ───────────────────────────────────────────────────────────────────

export interface StorageUploadOptions {
  /**
   * S3 key prefix (folder). Defaults to 'generated'.
   * Useful for organising outputs by type or date.
   */
  prefix?: string;
  /**
   * Arbitrary key-value metadata stored alongside the S3 object.
   * Use for traceability: profile ID, aspect ratio, generation timestamp, etc.
   * Keys are lowercased; the SDK prepends `x-amz-meta-` automatically.
   */
  metadata?: Record<string, string>;
}

export interface StorageUploadResult {
  /** Publicly accessible URL to the stored image. */
  imageUrl: string;
  /** S3 object key (used for deletion, re-signing, etc.). */
  imageKey: string;
}

/**
 * Upload a raw PNG buffer to S3 and return the public URL and object key.
 *
 * Objects are stored with:
 * - `Content-Type: image/png`
 * - `generated-at` metadata (ISO 8601 timestamp)
 * - Any additional caller-provided metadata
 *
 * @throws if `S3_BUCKET_NAME` is not set, or if the S3 `PutObject` call fails.
 *
 * @example
 * ```ts
 * const { imageUrl, imageKey } = await uploadImageBuffer(buffer, {
 *   metadata: {
 *     'profile-id':   '550e8400-...',
 *     'aspect-ratio': '16:9',
 *     'model':        'imagen-3.0-generate-002',
 *   },
 * });
 * ```
 */
export async function uploadImageBuffer(
  buffer: Buffer,
  options: StorageUploadOptions = {},
): Promise<StorageUploadResult> {
  const { prefix = 'generated', metadata = {} } = options;

  const bucket = process.env.S3_GENERATED_BUCKET;
  if (!bucket) {
    throw new Error(
      'S3_GENERATED_BUCKET environment variable is not set. ' +
      'Check server/.env (local) or serverless.yml (production).',
    );
  }

  const key = buildImageKey(prefix);

  await getS3Client().send(
    new PutObjectCommand({
      Bucket:      bucket,
      Key:         key,
      Body:        buffer,
      ContentType: 'image/png',
      Metadata: {
        'generated-at': new Date().toISOString(),
        ...metadata,
      },
    }),
  );

  return {
    imageUrl: buildImageUrl(key),
    imageKey: key,
  };
}

// ─── Internal Reset (test helper) ────────────────────────────────────────────

/** @internal Only call in tests to reset the singleton between suites. */
export function _resetS3Client(): void {
  _s3 = null;
}
