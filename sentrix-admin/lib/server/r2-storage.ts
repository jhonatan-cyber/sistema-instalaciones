import {
  DeleteObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"

type R2Configuration = {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  bucketName: string
  publicUrl: string
}

let client: S3Client | undefined
let clientConfiguration: R2Configuration | undefined

export function isR2StorageEnabled() {
  const provider = process.env.UPLOAD_STORAGE_PROVIDER?.trim().toLowerCase()
  if (!provider || provider === "local") return false
  if (provider === "r2") return true
  throw new Error(`Unsupported UPLOAD_STORAGE_PROVIDER: ${provider}`)
}

function getR2Configuration(): R2Configuration {
  const requiredValues = {
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
    R2_BUCKET_NAME: process.env.R2_BUCKET_NAME,
    R2_PUBLIC_URL: process.env.R2_PUBLIC_URL,
  }
  const missingValues = Object.entries(requiredValues)
    .filter(([, value]) => !value?.trim())
    .map(([name]) => name)

  if (missingValues.length > 0) {
    throw new Error(`Cloudflare R2 is enabled but missing configuration: ${missingValues.join(", ")}`)
  }

  return {
    accountId: requiredValues.R2_ACCOUNT_ID!.trim(),
    accessKeyId: requiredValues.R2_ACCESS_KEY_ID!.trim(),
    secretAccessKey: requiredValues.R2_SECRET_ACCESS_KEY!.trim(),
    bucketName: requiredValues.R2_BUCKET_NAME!.trim(),
    publicUrl: requiredValues.R2_PUBLIC_URL!.replace(/\/+$/, ""),
  }
}

function getR2Client(configuration: R2Configuration) {
  if (
    !client ||
    !clientConfiguration ||
    clientConfiguration.accountId !== configuration.accountId ||
    clientConfiguration.accessKeyId !== configuration.accessKeyId ||
    clientConfiguration.secretAccessKey !== configuration.secretAccessKey ||
    clientConfiguration.bucketName !== configuration.bucketName
  ) {
    client = new S3Client({
      endpoint: `https://${configuration.accountId}.r2.cloudflarestorage.com`,
      region: "auto",
      credentials: {
        accessKeyId: configuration.accessKeyId,
        secretAccessKey: configuration.secretAccessKey,
      },
    })
    clientConfiguration = configuration
  }

  return client
}

export function getR2PublicUrl(key: string) {
  const configuration = getR2Configuration()
  const encodedKey = key.split("/").map(encodeURIComponent).join("/")
  return `${configuration.publicUrl}/${encodedKey}`
}

export async function uploadR2Object(input: {
  key: string
  body: Buffer
  contentType: string
}) {
  const configuration = getR2Configuration()
  await getR2Client(configuration).send(
    new PutObjectCommand({
      Bucket: configuration.bucketName,
      Key: input.key,
      Body: input.body,
      ContentType: input.contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  )
}

export async function listR2Objects(prefix: string) {
  const configuration = getR2Configuration()
  const storageClient = getR2Client(configuration)
  const keys: string[] = []
  let continuationToken: string | undefined

  do {
    const response = await storageClient.send(
      new ListObjectsV2Command({
        Bucket: configuration.bucketName,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      }),
    )
    keys.push(...(response.Contents ?? []).flatMap((object) => (object.Key ? [object.Key] : [])))
    continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined
  } while (continuationToken)

  return keys
}

export async function deleteR2Object(key: string) {
  const configuration = getR2Configuration()
  const storageClient = getR2Client(configuration)

  try {
    await storageClient.send(
      new HeadObjectCommand({
        Bucket: configuration.bucketName,
        Key: key,
      }),
    )
  } catch (error) {
    const statusCode = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode
    const errorName = (error as { name?: string }).name
    if (statusCode === 404 || errorName === "NotFound" || errorName === "NoSuchKey") {
      return false
    }
    throw error
  }

  await storageClient.send(
    new DeleteObjectCommand({
      Bucket: configuration.bucketName,
      Key: key,
    }),
  )
  return true
}
