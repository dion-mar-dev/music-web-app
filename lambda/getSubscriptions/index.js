// Lambda function: get user subscriptions
// Imports
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  QueryCommand,
} = require("@aws-sdk/lib-dynamodb");
const jwt = require("jsonwebtoken");

const region = process.env.AWS_REGION || "us-east-1";
const table_name = "subscriptions";
// in prod, use AWS Secrets Manager service
const JWT_SECRET = process.env.JWT_SECRET || "dev-jwt-secret-change-in-production"; 

// don't need credentials since using IAM roles now
const DynamoClient = new DynamoDBClient({ region: region });
const doc_handler = DynamoDBDocumentClient.from(DynamoClient);

// helper function to verify JWT token
// if verification fails or token is not even present, then return error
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
        // confirm to the browser it can send CORS request to this url
        statusCode: 200,
        headers,
        body: JSON.stringify({ message: "Preflight request successful" })
      };
    }
    
    // get token from Authorisation header
    // The corresponding route handler in our app.js file added this 
    // to the req object it sent to us here
    // Express has stored this jwt token in it's user session object at user login.
    // This session obect persists in Express across all user's requests and the 
    // token+session objects are only destroyed when user logs out.
    // Every request express makes to lambda it is passed the jwt token where 
    // then lambda uses the secret key to verify it hasn't been tampered with
    const authHeader = event.headers.Authorization || event.headers.authorization;
    // read the app.js file for more understanding about what and why..
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ message: "Authentication required" })
      };
    }
    // actually access token signature with [1]. Index 0 is literally just 'Bearer'.
    const token = authHeader.split(' ')[1];
    // check if signature has been tampered with..
    const decodedToken = verifyToken(token);
    
    // null object if verification failed,.. -> end request
    if (!decodedToken) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ message: "Invalid or expired token" })
      };
    }
    
    // now code resumes as it was before...

    // query dynamoDB for usr subscriptions, only need user's email remember
    const params = {
      TableName: table_name,
      KeyConditionExpression: "email = :email",
      ExpressionAttributeValues: {
        ":email": decodedToken.email,
      },
    };
    
    const command = new QueryCommand(params);
    const result = await doc_handler.send(command);

    // do mapping for data sanitisation/normalisation
    const subscriptions = result.Items.map(item => ({
      title: item.title,
      artist: item.artist,
      album: item.album,
      year: item.year,
      tArtAlbKey: item.tArtAlbKey,
      img_url: item.img_url
    }));
    
    // return user subscriptions with appropriate headers for CORS
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(subscriptions)
    };
    
  } catch (error) {
    console.error("Error getting subscriptions:", error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ message: "Server error" })
    };
  }
};