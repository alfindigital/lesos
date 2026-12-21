import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { cloudflareEnv } from "./cf";
import { db } from "./db";
import { uploads } from "@/modules/db/schema";

// Batas aman satu baris D1 (maks 2 MB per baris).
const MAX_D1_UPLOAD_BYTES = 1_500_000;

export interface UploadResult {
  url: string;
  fileName: string;
  storageProvider: "r2" | "s3" | "d1" | "local";
}

// AWS SigV4 helper for Cloudflare R2 / S3 without heavy external dependencies
function hmacSha256(key: string | Buffer, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function sha256Hex(data: string | Buffer): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function getSignatureKey(key: string, dateStamp: string, regionName: string, serviceName: string): Buffer {
  const kDate = hmacSha256(`AWS4${key}`, dateStamp);
  const kRegion = hmacSha256(kDate, regionName);
  const kService = hmacSha256(kRegion, serviceName);
  const kSigning = hmacSha256(kService, "aws4_request");
  return kSigning;
}

async function uploadToR2OrS3(
  buffer: Buffer,
  fileName: string,
  mimeType: string,
  config: {
    endpoint: string;
    accessKeyId: string;
    secretAccessKey: string;
    bucketName: string;
    publicUrl: string;
    region?: string;
  }
): Promise<string> {
  const region = config.region || "auto";
  const service = "s3";
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.substring(0, 8);

  const cleanEndpoint = config.endpoint.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const host = `${config.bucketName}.${cleanEndpoint}`;
  const canonicalUri = `/${encodeURIComponent(fileName)}`;
  const payloadHash = sha256Hex(buffer);

  const canonicalHeaders =
    `content-type:${mimeType}\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;

  const signedHeaders = "content-type;host;x-amz-content-sha256;x-amz-date";

  const canonicalRequest = [
    "PUT",
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    `${dateStamp}/${region}/${service}/aws4_request`,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = getSignatureKey(config.secretAccessKey, dateStamp, region, service);
  const signature = crypto.createHmac("sha256", signingKey).update(stringToSign).digest("hex");

  const authorizationHeader =
    `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${dateStamp}/${region}/${service}/aws4_request, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const targetUrl = `https://${host}${canonicalUri}`;

  const response = await fetch(targetUrl, {
    method: "PUT",
    headers: {
      "Content-Type": mimeType,
      Host: host,
      "x-amz-date": amzDate,
      "x-amz-content-sha256": payloadHash,
      Authorization: authorizationHeader,
    },
    body: new Uint8Array(buffer),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`R2/S3 upload failed [${response.status}]: ${errorText}`);
  }

  const cleanPublicUrl = config.publicUrl.replace(/\/$/, "");
  return `${cleanPublicUrl}/${fileName}`;
}

export async function uploadFile(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<UploadResult> {
  // Cloudflare Workers (demo): simpan ke tabel D1 `uploads`, disajikan lewat /api/files/[name]
  if (cloudflareEnv()) {
    if (buffer.byteLength > MAX_D1_UPLOAD_BYTES) {
      throw new Error("Foto terlalu besar (maks 1,5 MB)");
    }
    await db.insert(uploads).values({ name: fileName, contentType: mimeType, data: buffer });
    return { url: `/api/files/${fileName}`, fileName, storageProvider: "d1" };
  }

  // Check for Cloudflare R2 / S3 environment variables
  const r2AccountId = process.env.R2_ACCOUNT_ID;
  const r2AccessKeyId = process.env.R2_ACCESS_KEY_ID || process.env.S3_ACCESS_KEY_ID;
  const r2SecretAccessKey = process.env.R2_SECRET_ACCESS_KEY || process.env.S3_SECRET_ACCESS_KEY;
  const r2BucketName = process.env.R2_BUCKET_NAME || process.env.S3_BUCKET_NAME;
  const r2PublicUrl = process.env.R2_PUBLIC_URL || process.env.S3_PUBLIC_URL;
  const s3Endpoint = process.env.S3_ENDPOINT || (r2AccountId ? `https://${r2AccountId}.r2.cloudflarestorage.com` : undefined);

  if (s3Endpoint && r2AccessKeyId && r2SecretAccessKey && r2BucketName && r2PublicUrl) {
    try {
      const publicUrl = await uploadToR2OrS3(buffer, fileName, mimeType, {
        endpoint: s3Endpoint,
        accessKeyId: r2AccessKeyId,
        secretAccessKey: r2SecretAccessKey,
        bucketName: r2BucketName,
        publicUrl: r2PublicUrl,
        region: process.env.S3_REGION || "auto",
      });
      return { url: publicUrl, fileName, storageProvider: "r2" };
    } catch (err) {
      console.warn("R2 upload failed, falling back to local disk:", err);
    }
  }

  // Local filesystem fallback (with auto-mkdir)
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });
  const filePath = path.join(uploadDir, fileName);
  await writeFile(filePath, buffer);

  return {
    url: `/uploads/${fileName}`,
    fileName,
    storageProvider: "local",
  };
}
