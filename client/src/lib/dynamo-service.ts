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
  region: process.env.VITE_AWS_REGION,
  credentials: {
    accessKeyId: process.env.VITE_AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.VITE_AWS_SECRET_ACCESS_KEY!,
  },
});

const docClient = DynamoDBDocumentClient.from(dynamoClient);

// Table name from environment variables
const TABLE_NAME = process.env.VITE_DYNAMODB_TABLE || "MessagesTable";

interface MessageItem {
    id: string; // UUID primary key
    name: string;
    message: string;
    createdAt?: string; // Optional timestamp
    avatarid?:string; //  avatar ID
  }

  export async function createMessagesTable() {
    const { DynamoDB } = require("@aws-sdk/client-dynamodb");
    const dbClient = new DynamoDB({
      region: process.env.VITE_AWS_REGION,
      credentials: {
        accessKeyId: process.env.VITE_AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.VITE_AWS_SECRET_ACCESS_KEY!,
      },
    });
  
    const params = {
      TableName: TABLE_NAME,
      KeySchema: [
        { AttributeName: "id", KeyType: "HASH" }, // Partition key
      ],
      AttributeDefinitions: [
        { AttributeName: "id", AttributeType: "S" }, // String type
      ],
      ProvisionedThroughput: {
        ReadCapacityUnits: 5,
        WriteCapacityUnits: 5,
      },
    };
  
    try {
      await dbClient.createTable(params);
      console.log(`Table ${TABLE_NAME} created successfully`);
    } catch (err:unknown) {
      if (err instanceof Error && 'name' in err && err.name === "ResourceInUseException")  {
        console.log(`Table ${TABLE_NAME} already exists`);
      } else {  
        console.error("Error creating table:", err);
        throw err;
      }
    }
  }
 
  export async function putMessage(item: MessageItem): Promise<MessageItem> {
    const params = {
      TableName: TABLE_NAME,
      Item: {
        ...item,
        createdAt: new Date().toISOString(),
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
    const params = {
      TableName: TABLE_NAME,
      Key: { id },
      UpdateExpression: "set #name = :name, #message = :message",
      ExpressionAttributeNames: {
        "#name": "name",
        "#message": "message",
      },
      ExpressionAttributeValues: {
        ":name": updates.name,
        ":message": updates.message,
      },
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
      return Items as MessageItem[] || [];
    } catch (err) {
      console.error("Error listing messages:", err);
      throw err;
    }
  }