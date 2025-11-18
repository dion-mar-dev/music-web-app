// Imports
const express = require("express");
const router = express.Router();

const LAMBDA_REGISTER_URL =
  process.env.API_GATEWAY_BASE_URL + "/Task6-Register" || "https://your-api-gateway-url.amazonaws.com/Production/Task6-Register"
// Section below commented to move this part to AWS Lambda
/*
const bcrypt = require("bcryptjs");
const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} = require("@aws-sdk/lib-dynamodb");
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { fromIni } = require("@aws-sdk/credential-provider-ini");

// DB Configuration
const db_client = new DynamoDBClient({
  region: "us-east-1",
  credentials: fromIni({ profile: "default" }),
});
const doc_handler = DynamoDBDocumentClient.from(db_client);

const TABLE_NAME = "login";
*/

// Get Register Route
router.get("/", (req, res) => {
  res.render("register", { title: "Register", message: "" });
});

// Post Register Route
router.post("/", async (req, res) => {
  const { email, username, password } = req.body;

  try {
    const response = await fetch(LAMBDA_REGISTER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, username, password }),
    });
    // console.log(response);

    const data = await response.json();
    // console.log(data);

    if (!response.ok) {
      return res.status(response.status).json({ message: data.message });
    }

    return res
      .status(response.status)
      .json({ message: data.message });
  } catch (error) {
    console.error("Error calling Lambda register:", error);
    return res
      .status(500)
      .json({ message: "Something went wrong, please try again" });
  }
});

// Section below is logic before AWS Lambda (WORKS FINE, JUST COMMENTED OUT TO ACCOMODATE Lambda logic)
/* // Post Register Route (Registration Logic)
router.post("/", async (req, res) => {
  const { email, username, password } = req.body;

  try {
    // Check if email already is registered
    const checkEmail = await doc_handler.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { email: email },
      })
    );

    // if email exists
    if (checkEmail.Item) {
      // Returning 409 Conflict with a message
      return res.status(409).json({
        message: "The email already exists",
      });
    }

    // Hash the password
    // Higher the salt, higher the security
    const hashedPassword = await bcrypt.hash(password, 5);

    // Store user in DB
    await doc_handler.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: {
          email: email,
          username: username,
          password: hashedPassword,
        },
      })
    );

    // Return 201 Created and a message
    return res.status(201).json({
      message: `Successfully registered an account with email: ${email} and username: ${username}`,
    });
  } catch (error) {
    console.error("ERROR: ", error);
    return res
      .status(500)
      .json({ message: "Something went wrong, please try again!" });
  }
});
*/

// Export the router
module.exports = router;
