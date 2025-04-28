import AWS from "aws-sdk";

// Configure AWS
AWS.config.update({
  //https://avatarimages-123455.s3.eu-north-1.amazonaws.com/pexels-photo-614810.jpg?X-Amz-Algorithm=AWS4[…]ders=host&response-content-disposition=inline
  region: process.env.AWS_REGION,
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
});

// Create an S3 instance
const s3 = new AWS.S3();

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
  fileContent: string | Buffer
): Promise<string> {
  const params: AWS.S3.PutObjectRequest = {
    Bucket: bucketName,
    Key: fileName,
    Body: fileContent,
    ACL: "public-read", // Make file publicly accessible (optional)
  };

  try {
    const data = await s3.upload(params).promise();
    console.log("File uploaded successfully:", data.Location);
    return data.Location!;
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
  const params: AWS.S3.GetObjectRequest = {
    Bucket: bucketName,
    Key: fileName,
  };

  try {
    const data = await s3.getObject(params).promise();
    if (data.Body) {
      console.log("File read successfully");
      return data.Body.toString("utf-8");
    } else {
      throw new Error("Empty file body");
    }
  } catch (error) {
    console.error("Error reading file:", error);
    throw error;
  }
}
