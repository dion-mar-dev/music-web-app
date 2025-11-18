// Lambda function: user login
// Imports
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  QueryCommand,
} = require("@aws-sdk/lib-dynamodb");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const region = process.env.AWS_REGION || "us-east-1";
const table_name = "login";
// In prod, would use AWS 'Secrets Manager' service
const JWT_SECRET = process.env.JWT_SECRET || "dev-jwt-secret-change-in-production"; 

const DynamoClient = new DynamoDBClient({ region: region });
const doc_handler = DynamoDBDocumentClient.from(DynamoClient);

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

    // code from here is same as before..//..
    const { email, password } = JSON.parse(event.body);
    
    if (!email || !password) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ message: "Email and password are required" })
      };
    }
    
    const params = {
      TableName: table_name,
      KeyConditionExpression: "email = :email",
      ExpressionAttributeValues: {
        ":email": email,
      },
    };
    
    const command = new QueryCommand(params);
    const queryRes = await doc_handler.send(command);
    
    // check if user exists
    if (queryRes.Items.length === 0) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ message: "Email or password is invalid" })
      };
    }
    
    // verify password matches hashed password 
    const user = queryRes.Items[0];
    const passwordMatch = await bcrypt.compare(password, user.password);
    
    if (!passwordMatch) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ message: "Email or password is invalid" })
      };
    }
    
    // generate JWT token for user session
    // Note: every user gets their own jwt token that is stored in express 
    // in the session object. So each user has it's own session object (for express)
    // and then each user/session object has it's own jwt token (for lambda).
    // The userID and email are stored in the payload/body of the jwt token,
    // which only has base64 encoding (no cryptopgraphy) so anyone can read,
    // but most importantly though, the payload/body cannot be altered or modified
    // wihout corrupting the jwt token. So if later on when our lambda functions
    // can successfully verify the jwt token, then we know it hasn't been altered.
    // Next level of security would be using HTTPS... another time.
    const token = jwt.sign(
      { 
        email: user.email,
        userId: user.username
      },
      JWT_SECRET,
      // i think the aws academy session max is 4hr..
      // this token will be unreachable/unassigned in app.js (web server-side) when the user logs out
      { expiresIn: '4h' }
    );
    
    // successful response with token
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        message: "Login successful",
        token,
        userId: user.username
      })
    };
    
  } catch (error) {
    console.error("Login error:", error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ message: "Server error" })
    };
  }
};