// Lambda function: register a user on DynamoDB
// Imports
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} = require("@aws-sdk/lib-dynamodb");
const bcrypt = require("bcryptjs");

const region = process.env.AWS_REGION || "us-east-1";
const table_name = "login";

const DynamoClient = new DynamoDBClient({ region: region });
const doc_handler = DynamoDBDocumentClient.from(DynamoClient);

exports.handler = async (event) => {
  try {
    // Reading request body
    const { email, username, password } = JSON.parse(event.body);

    // Check if user already exists
    const checkEmail = await doc_handler.send(
      new GetCommand({
        TableName: table_name,
        Key: { email: email },
      })
    );

    if (checkEmail.Item) {
      // Return error (user exists with this email)
      return {
        statusCode: 409,
        headers: { "Access-Control-Allow-Origin": "*" },
        body: JSON.stringify({
          message: "The email already exists",
        }),
      };
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 5);

    // Store user
    // Store user in DB
    await doc_handler.send(
      new PutCommand({
        TableName: table_name,
        Item: {
          email: email,
          username: username,
          password: hashedPassword,
        },
      })
    );

    return {
      statusCode: 201,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({ message: "User registered successfully!" }),
    };
  } catch (error) {
    console.error("Error registering user:", error);
    return {
      statusCode: 500,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: JSON.stringify({
        message: "Internal server error",
      }),
    };
  }
};
