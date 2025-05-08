import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  UpdateCommand,
  DeleteCommand,
  ScanCommand,
  QueryCommand,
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
const TABLE_NAME = import.meta.env.VITE_DYNAMODB_TABLE || "MessagesTable";

export interface MessageItem {
  id: string; // UUID primary key or format: sessionId_messageId
  name: string;
  message: string;
  createdAt?: string; // Optional timestamp
  avatarid: string; // Avatar/conversation ID
  summaryId?: string; // Reference to the summary for this conversation
  isUser?: boolean; // Whether this message is from the user or the AI
  role?: string; // For OpenAI message format compatibility (user/assistant/system)
}

export async function createMessagesTable() {
  try {
    const { DynamoDB } = await import("@aws-sdk/client-dynamodb");
    const dbClient = new DynamoDB({
      region: import.meta.env.VITE_AWS_REGION,
      credentials: {
        accessKeyId: import.meta.env.VITE_AWS_ACCESS_KEY_ID!,
        secretAccessKey: import.meta.env.VITE_AWS_SECRET_ACCESS_KEY!,
      },
    });

    const params = {
      TableName: TABLE_NAME,
      KeySchema: [
        { AttributeName: "id", KeyType: "HASH" }, // Partition key
      ],
      AttributeDefinitions: [
        { AttributeName: "id", AttributeType: "S" }, // String type
        { AttributeName: "avatarid", AttributeType: "S" }, // For GSI
      ],
      GlobalSecondaryIndexes: [
        {
          IndexName: "AvatarIdIndex",
          KeySchema: [{ AttributeName: "avatarid", KeyType: "HASH" }],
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
      console.log(`Table ${TABLE_NAME} created successfully`);
    } catch (err: unknown) {
      if (
        err instanceof Error &&
        "name" in err &&
        err.name === "ResourceInUseException"
      ) {
        console.log(`Table ${TABLE_NAME} already exists`);
      } else {
        console.error("Error creating table:", err);
        throw err;
      }
    }
  } catch (error) {
    console.error("Failed to create table:", error);
  }
}

export async function putMessage(item: MessageItem): Promise<MessageItem> {
  const now = new Date().toISOString();

  const params = {
    TableName: TABLE_NAME,
    Item: {
      ...item,
      createdAt: item.createdAt || now,
    },
  };

  try {
    await docClient.send(new PutCommand(params));
    console.log("Message added successfully");
    return item;
  } catch (err) {
    console.error("Error adding message:", err);
    throw err;
  }
}

export async function getMessage(id: string): Promise<MessageItem | null> {
  const params = {
    TableName: TABLE_NAME,
    Key: {
      id,
    },
  };

  try {
    const { Item } = await docClient.send(new GetCommand(params));
    return Item as MessageItem | null;
  } catch (err) {
    console.error("Error getting message:", err);
    throw err;
  }
}

export async function updateMessage(
  id: string,
  updates: Partial<MessageItem>
): Promise<MessageItem> {
  // First check if the message exists
  const existingMessage = await getMessage(id);
  if (!existingMessage) {
    throw new Error(`Message with ID ${id} not found`);
  }

  // Build dynamic update expression
  const updateExpressionParts = [];
  const expressionAttributeNames: Record<string, string> = {};
  const expressionAttributeValues: Record<string, any> = {};

  Object.entries(updates).forEach(([key, value]) => {
    if (value !== undefined && key !== "id") {
      updateExpressionParts.push(`#${key} = :${key}`);
      expressionAttributeNames[`#${key}`] = key;
      expressionAttributeValues[`:${key}`] = value;
    }
  });

  if (updateExpressionParts.length === 0) {
    return existingMessage; // Nothing to update
  }

  const params = {
    TableName: TABLE_NAME,
    Key: { id },
    UpdateExpression: `set ${updateExpressionParts.join(", ")}`,
    ExpressionAttributeNames: expressionAttributeNames,
    ExpressionAttributeValues: expressionAttributeValues,
    ReturnValues: "ALL_NEW" as const,
  };

  try {
    const { Attributes } = await docClient.send(new UpdateCommand(params));
    return Attributes as MessageItem;
  } catch (err) {
    console.error("Error updating message:", err);
    throw err;
  }
}

export async function deleteMessage(id: string): Promise<void> {
  const params = {
    TableName: TABLE_NAME,
    Key: { id },
  };

  try {
    await docClient.send(new DeleteCommand(params));
    console.log("Message deleted successfully");
  } catch (err) {
    console.error("Error deleting message:", err);
    throw err;
  }
}

export async function listMessages(): Promise<MessageItem[]> {
  const params = {
    TableName: TABLE_NAME,
  };

  try {
    const { Items } = await docClient.send(new ScanCommand(params));
    return (Items as MessageItem[]) || [];
  } catch (err) {
    console.error("Error listing messages:", err);
    throw err;
  }
}

/**
 * Get all messages for a specific avatar/conversation
 */
export async function getMessagesByAvatarId(
  avatarId: string
): Promise<MessageItem[]> {
  if (!avatarId) {
    return [];
  }

  try {
    // First try to use the GSI for better performance
    try {
      const params = {
        TableName: TABLE_NAME,
        IndexName: "AvatarIdIndex",
        KeyConditionExpression: "avatarid = :avatarId",
        ExpressionAttributeValues: {
          ":avatarId": avatarId,
        },
      };

      const { Items } = await docClient.send(new QueryCommand(params));

      if (Items && Items.length > 0) {
        // Map and validate each message
        const messages = Items.map((item) => {
          // Ensure required fields exist
          return {
            id: item.id || `unknown_${Date.now()}`,
            name: item.name || "Unknown",
            message: item.message || "",
            createdAt: item.createdAt || new Date().toISOString(),
            avatarid: item.avatarid || avatarId,
            isUser: item.isUser !== undefined ? item.isUser : false,
            role: item.role || "assistant",
            summaryId: item.summaryId,
          };
        });

        // Sort messages by creation time
        messages.sort((a, b) => {
          const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return aTime - bTime;
        });

        return messages;
      }
    } catch (gsiError) {
      console.error("Error using GSI to fetch messages:", gsiError);
      // Fall back to scan if GSI query fails
    }

    // Fall back to scan if needed
    const scanParams = {
      TableName: TABLE_NAME,
      FilterExpression: "avatarid = :avatarId",
      ExpressionAttributeValues: {
        ":avatarId": avatarId,
      },
    };

    const { Items } = await docClient.send(new ScanCommand(scanParams));

    if (!Items || Items.length === 0) {
      return [];
    }

    // Map and validate each message
    const messages = Items.map((item) => {
      // Ensure required fields exist
      return {
        id: item.id || `unknown_${Date.now()}`,
        name: item.name || "Unknown",
        message: item.message || "",
        createdAt: item.createdAt || new Date().toISOString(),
        avatarid: item.avatarid || avatarId,
        isUser: item.isUser !== undefined ? item.isUser : false,
        role: item.role || "assistant",
        summaryId: item.summaryId,
      };
    });

    // Sort messages by creation time
    messages.sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return aTime - bTime;
    });

    return messages;
  } catch (err) {
    console.error("Error getting messages for avatar:", err);
    return [];
  }
}

/**
 * Update all messages in a conversation to reference a summary
 */
export async function updateMessagesWithSummaryId(
  avatarId: string,
  summaryId: string
): Promise<void> {
  const messages = await getMessagesByAvatarId(avatarId);

  const updatePromises = messages.map(async (message) => {
    if (!message.summaryId) {
      return updateMessage(message.id, { summaryId });
    }
    return message;
  });

  try {
    await Promise.all(updatePromises);
  } catch (err) {
    console.error("Error updating messages with summary ID:", err);
    throw err;
  }
}
