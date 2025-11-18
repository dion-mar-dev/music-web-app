// Lambda function: remove user subscription
// Imports
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  DeleteCommand,
} = require("@aws-sdk/lib-dynamodb");
const jwt = require("jsonwebtoken");

const region = process.env.AWS_REGION || "us-east-1";
const table_name = "subscriptions";
// In prod, use AWS Secrets Manager service
const JWT_SECRET = process.env.JWT_SECRET || "dev-jwt-secret-change-in-production"; 

const DynamoClient = new DynamoDBClient({ region: region });
const doc_handler = DynamoDBDocumentClient.from(DynamoClient);

// helper function to verify JWT token
const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    console.error("Token verification failed:", error);
    return null;
  }
};

exports.handler = async (event) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Allow-Methods": "*",
    "Content-Type": "application/json"
  };
  
  try {
    // Handle preflight OPTIONS request for CORS
    if (event.httpMethod === "OPTIONS") {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ message: "Preflight request successful" })
      };
    }
    
    // get token from Authorization header
    const authHeader = event.headers.Authorization || event.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ message: "Authentication required" })
      };
    }
    
    const token = authHeader.split(' ')[1];
    const decodedToken = verifyToken(token);
    
    if (!decodedToken) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ message: "Invalid or expired token" })
      };
    }
    
    // Authentication done. Now code as before...

    const { tArtAlbKey } = JSON.parse(event.body);
    
    if (!tArtAlbKey) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ message: "tArtAlbKey is required" })
      };
    }
    
    // Delete request
    const params = {
      TableName: table_name,
      Key: {
        email: decodedToken.email,
        tArtAlbKey: tArtAlbKey
      }
    };
    
    await doc_handler.send(new DeleteCommand(params));
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ message: "Subscription removed successfully" })
    };
    
  } catch (error) {
    console.error("Error removing subscription:", error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ message: "Server error" })
    };
  }
};