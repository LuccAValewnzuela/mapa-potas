import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
  type S3ServiceException,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  mkdir,
  readFile as readFileFromDisk,
  stat as statOnDisk,
  unlink,
  writeFile,
} from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const defaultUploadRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../uploads");

type ObjectStorageConfig = {
  endpoint: string;
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
};

export type StorageStat = {
  size: number;
  contentType: string | null;
};

let objectStorage: { client: S3Client; bucket: string } | undefined;

export function getUploadRoot() {
  const configured = process.env.UPLOAD_DIR?.trim();
  return configured ? resolve(configured) : defaultUploadRoot;
}

export function usesObjectStorage() {
  return Boolean(process.env.S3_ENDPOINT?.trim());
}

function requireEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required when S3_ENDPOINT is set`);
  return value;
}

function objectStorageConfig(): ObjectStorageConfig | null {
  const endpoint = process.env.S3_ENDPOINT?.trim();
  if (!endpoint) return null;

  return {
    endpoint,
    bucket: requireEnv("S3_BUCKET"),
    region: requireEnv("S3_REGION"),
    accessKeyId: requireEnv("S3_ACCESS_KEY_ID"),
    secretAccessKey: requireEnv("S3_SECRET_ACCESS_KEY"),
  };
}

function requireObjectStorage() {
  const storage = getObjectStorage();
  if (!storage) throw new Error("Object storage is not configured");
  return storage;
}

function getObjectStorage() {
  const config = objectStorageConfig();
  if (!config) return null;

  objectStorage ??= {
    bucket: config.bucket,
    client: new S3Client({
      region: config.region,
      endpoint: config.endpoint,
      forcePathStyle: true,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    }),
  };

  return objectStorage;
}

function assertStorageKey(key: string) {
  if (!key || key.startsWith("/") || key.includes("\\") || key.split("/").includes("..")) {
    throw new Error("Invalid storage key");
  }
}

function resolveStoragePath(key: string) {
  assertStorageKey(key);

  const root = getUploadRoot();
  const absolutePath = resolve(root, key);
  if (absolutePath === root || !absolutePath.startsWith(`${root}${sep}`)) {
    throw new Error("Invalid storage key");
  }

  return absolutePath;
}

function missingObject(): never {
  const error = new Error("Storage object not found") as NodeJS.ErrnoException;
  error.code = "ENOENT";
  throw error;
}

function isMissingObject(error: unknown) {
  return (
    error instanceof NoSuchKey ||
    (typeof error === "object" &&
      error !== null &&
      "name" in error &&
      (error.name === "NoSuchKey" || error.name === "NotFound")) ||
    (typeof error === "object" &&
      error !== null &&
      "$metadata" in error &&
      (error as S3ServiceException).$metadata?.httpStatusCode === 404)
  );
}

async function saveObject(key: string, data: Uint8Array) {
  const storage = requireObjectStorage();
  await storage.client.send(
    new PutObjectCommand({
      Bucket: storage.bucket,
      Key: key,
      Body: data,
    }),
  );
}

async function readObject(key: string) {
  const storage = requireObjectStorage();

  try {
    const response = await storage.client.send(
      new GetObjectCommand({
        Bucket: storage.bucket,
        Key: key,
      }),
    );
    if (!response.Body) missingObject();
    return Buffer.from(await response.Body.transformToByteArray());
  } catch (error) {
    if (isMissingObject(error)) missingObject();
    throw error;
  }
}

async function statObject(key: string): Promise<StorageStat> {
  const storage = requireObjectStorage();

  try {
    const response = await storage.client.send(
      new HeadObjectCommand({
        Bucket: storage.bucket,
        Key: key,
      }),
    );
    return {
      size: response.ContentLength ?? 0,
      contentType: response.ContentType ?? null,
    };
  } catch (error) {
    if (isMissingObject(error)) missingObject();
    throw error;
  }
}

async function deleteObject(key: string) {
  const storage = requireObjectStorage();

  try {
    await storage.client.send(
      new DeleteObjectCommand({
        Bucket: storage.bucket,
        Key: key,
      }),
    );
  } catch (error) {
    if (!isMissingObject(error)) throw error;
  }
}

export async function getSignedUploadUrl(key: string, contentType: string) {
  assertStorageKey(key);
  const storage = requireObjectStorage();

  return getSignedUrl(
    storage.client,
    new PutObjectCommand({
      Bucket: storage.bucket,
      Key: key,
      ContentType: contentType,
    }),
    { expiresIn: 300 },
  );
}

export async function getSignedReadUrl(key: string) {
  assertStorageKey(key);
  const storage = requireObjectStorage();

  return getSignedUrl(
    storage.client,
    new GetObjectCommand({
      Bucket: storage.bucket,
      Key: key,
    }),
    { expiresIn: 3600 },
  );
}

export async function saveFile(key: string, data: Uint8Array) {
  assertStorageKey(key);
  if (usesObjectStorage()) {
    await saveObject(key, data);
    return;
  }

  const absolutePath = resolveStoragePath(key);
  await mkdir(dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, data, { flag: "wx" });
}

export async function readFile(key: string) {
  assertStorageKey(key);
  if (usesObjectStorage()) return readObject(key);
  return readFileFromDisk(resolveStoragePath(key));
}

export async function statFile(key: string): Promise<StorageStat> {
  assertStorageKey(key);
  if (usesObjectStorage()) return statObject(key);

  const stats = await statOnDisk(resolveStoragePath(key));
  return { size: stats.size, contentType: null };
}

export async function deleteFile(key: string) {
  assertStorageKey(key);
  if (usesObjectStorage()) {
    await deleteObject(key);
    return;
  }

  try {
    await unlink(resolveStoragePath(key));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}
