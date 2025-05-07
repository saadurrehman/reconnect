import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { Buffer } from "buffer";

// Create an S3 Client
const s3Client = new S3Client({
  region: import.meta.env.VITE_AWS_REGION,
  credentials: {
    accessKeyId: import.meta.env.VITE_AWS_ACCESS_KEY_ID,
    secretAccessKey: import.meta.env.VITE_AWS_SECRET_ACCESS_KEY,
  },
});

/**
 * Upload a file to S3
 * @param bucketName - Your S3 bucket name
 * @param fileName - The file name (key) to store in S3
 * @param fileContent - The content to upload (string or Buffer)
 * @returns The public URL or the upload response
 */
export async function uploadToS3(
  bucketName: string,
  fileName: string,
  fileContent: string
): Promise<string> {
  const base64 = fileContent.replace(/^data:image\/\w+;base64,/, "");
  const buffer = Buffer.from(base64, "base64");

  const params = {
    Bucket: bucketName,
    Key: fileName,
    Body: buffer,
    ContentEncoding: "base64",
    ContentType: "image/jpeg",
  };

  try {
    const command = new PutObjectCommand(params);
    await s3Client.send(command);
    const resolvedRegion = await s3Client.config.region();
    //s3Client.config.region
    // Return the file URL manually because S3 v3 SDK doesn't automatically return Location
    const fileUrl = `https://${bucketName}.s3.${resolvedRegion}.amazonaws.com/${fileName}`;
    console.log("File uploaded successfully:", fileUrl);
    return fileUrl;
  } catch (error) {
    console.error("Error uploading file:", error);
    throw error;
  }
}

/**
 * Read a file from S3
 * @param bucketName - Your S3 bucket name
 * @param fileName - The key (file name) in S3
 * @returns The file content as string
 */
export async function readFromS3(
  bucketName: string,
  fileName: string
): Promise<string> {
  const getParams = {
    Bucket: bucketName,
    Key: fileName,
  };

  try {
    const command = new GetObjectCommand(getParams);
    const response = await s3Client.send(command);

    if (response.Body) {
      const streamToString = (stream: any): Promise<string> =>
        new Promise((resolve, reject) => {
          const chunks: any[] = [];
          stream.on("data", (chunk: any) => chunks.push(chunk));
          stream.on("error", reject);
          stream.on("end", () =>
            resolve(Buffer.concat(chunks).toString("utf-8"))
          );
        });

      const content = await streamToString(response.Body);
      console.log("File read successfully");
      return content;
    } else {
      throw new Error("Empty file body");
    }
  } catch (error) {
    console.error("Error reading file:", error);
    throw error;
  }
}
