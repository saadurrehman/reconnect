import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  UpdateCommand,
  DeleteCommand,
  ScanCommand,
} from "@aws-sdk/lib-dynamodb";

// Configure AWS SDK
const dynamoClient = new DynamoDBClient({
  region: import.meta.env.VITE_AWS_REGION,
  credentials: {
    accessKeyId: import.meta.env.VITE_AWS_ACCESS_KEY_ID!,
    secretAccessKey: import.meta.env.VITE_AWS_SECRET_ACCESS_KEY!,
  },
});

const docClient = DynamoDBDocumentClient.from(dynamoClient);

// Table name from environment variables
const SUMMARY_TABLE_NAME =
  import.meta.env.VITE_DYNAMODB_SUMMARY_TABLE || "ConversationSummaries";

export interface SummaryItem {
  id: string; // Format: sessionId_summary
  conversationId: string;
  content: string;
  lastMessageId: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Create the ConversationSummaries table if it doesn't exist
 */
export async function createSummaryTable() {
  const { DynamoDB } = require("@aws-sdk/client-dynamodb");
  const dbClient = new DynamoDB({
    region: import.meta.env.VITE_AWS_REGION,
    credentials: {
      accessKeyId: import.meta.env.VITE_AWS_ACCESS_KEY_ID!,
      secretAccessKey: import.meta.env.VITE_AWS_SECRET_ACCESS_KEY!,
    },
  });

  const params = {
    TableName: SUMMARY_TABLE_NAME,
    KeySchema: [
      { AttributeName: "id", KeyType: "HASH" }, // Partition key
    ],
    AttributeDefinitions: [
      { AttributeName: "id", AttributeType: "S" }, // String type
      { AttributeName: "conversationId", AttributeType: "S" }, // String type for GSI
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: "ConversationIdIndex",
        KeySchema: [{ AttributeName: "conversationId", KeyType: "HASH" }],
        Projection: {
          ProjectionType: "ALL",
        },
        ProvisionedThroughput: {
          ReadCapacityUnits: 5,
          WriteCapacityUnits: 5,
        },
      },
    ],
    ProvisionedThroughput: {
      ReadCapacityUnits: 5,
      WriteCapacityUnits: 5,
    },
  };

  try {
    await dbClient.createTable(params);
    console.log(`Table ${SUMMARY_TABLE_NAME} created successfully`);
  } catch (err: unknown) {
    if (
      err instanceof Error &&
      "name" in err &&
      err.name === "ResourceInUseException"
    ) {
      console.log(`Table ${SUMMARY_TABLE_NAME} already exists`);
    } else {
      console.error("Error creating summary table:", err);
      throw err;
    }
  }
}

/**
 * Save a conversation summary to DynamoDB
 */
export async function saveSummary(
  summary: Omit<SummaryItem, "createdAt" | "updatedAt">
): Promise<SummaryItem> {
  const timestamp = new Date().toISOString();

  const item: SummaryItem = {
    ...summary,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  const params = {
    TableName: SUMMARY_TABLE_NAME,
    Item: item,
  };

  try {
    await docClient.send(new PutCommand(params));
    console.log("Summary saved successfully");
    return item;
  } catch (err) {
    console.error("Error saving summary:", err);
    throw err;
  }
}

/**
 * Update an existing conversation summary
 */
export async function updateSummary(
  id: string,
  updates: Partial<Omit<SummaryItem, "id" | "createdAt">>
): Promise<SummaryItem> {
  // First check if summary exists
  const existingSummary = await getSummary(id);
  if (!existingSummary) {
    throw new Error(`Summary with ID ${id} not found`);
  }

  // Build the update expression dynamically
  const updateExpressionParts = [];
  const expressionAttributeNames: Record<string, string> = {};
  const expressionAttributeValues: Record<string, any> = {};

  // Add updatedAt timestamp
  updateExpressionParts.push("#updatedAt = :updatedAt");
  expressionAttributeNames["#updatedAt"] = "updatedAt";
  expressionAttributeValues[":updatedAt"] = new Date().toISOString();

  // Add other updates
  Object.entries(updates).forEach(([key, value]) => {
    if (value !== undefined && key !== "id" && key !== "createdAt") {
      updateExpressionParts.push(`#${key} = :${key}`);
      expressionAttributeNames[`#${key}`] = key;
      expressionAttributeValues[`:${key}`] = value;
    }
  });

  const params = {
    TableName: SUMMARY_TABLE_NAME,
    Key: { id },
    UpdateExpression: `set ${updateExpressionParts.join(", ")}`,
    ExpressionAttributeNames: expressionAttributeNames,
    ExpressionAttributeValues: expressionAttributeValues,
    ReturnValues: "ALL_NEW" as const,
  };

  try {
    const { Attributes } = await docClient.send(new UpdateCommand(params));
    return Attributes as SummaryItem;
  } catch (err) {
    console.error("Error updating summary:", err);
    throw err;
  }
}

/**
 * Get a specific summary by ID
 */
export async function getSummary(id: string): Promise<SummaryItem | null> {
  const params = {
    TableName: SUMMARY_TABLE_NAME,
    Key: { id },
  };

  try {
    const { Item } = await docClient.send(new GetCommand(params));
    return Item as SummaryItem | null;
  } catch (err) {
    console.error("Error getting summary:", err);
    throw err;
  }
}

/**
 * Get the latest summary for a conversation
 */
export async function getLatestSummaryForConversation(
  conversationId: string
): Promise<SummaryItem | null> {
  const params = {
    TableName: SUMMARY_TABLE_NAME,
    IndexName: "ConversationIdIndex",
    KeyConditionExpression: "conversationId = :conversationId",
    ExpressionAttributeValues: {
      ":conversationId": conversationId,
    },
    ScanIndexForward: false, // Sort in descending order to get latest first
    Limit: 1, // Only need the most recent one
  };

  try {
    const result = await docClient.send(
      new ScanCommand({
        TableName: SUMMARY_TABLE_NAME,
        FilterExpression: "conversationId = :conversationId",
        ExpressionAttributeValues: {
          ":conversationId": conversationId,
        },
      })
    );

    if (!result.Items || result.Items.length === 0) {
      return null;
    }

    // Find the most recent summary based on updatedAt
    const items = result.Items as SummaryItem[];
    items.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    return items[0];
  } catch (err) {
    console.error("Error getting latest summary:", err);
    throw err;
  }
}

/**
 * Delete a summary from DynamoDB
 */
export async function deleteSummary(id: string): Promise<void> {
  const params = {
    TableName: SUMMARY_TABLE_NAME,
    Key: { id },
  };

  try {
    await docClient.send(new DeleteCommand(params));
    console.log("Summary deleted successfully");
  } catch (err) {
    console.error("Error deleting summary:", err);
    throw err;
  }
}
