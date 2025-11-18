// Imports
const express = require("express");
const router = express.Router();
const axios = require("axios");

const API_ENDPOINT =
  process.env.API_GATEWAY_BASE_URL + "/login" || "https://your-api-gateway-url.amazonaws.com/Production/login";
  

// Get Login Route
router.get("/", (req, res) => {
  res.render("login", { title: "Login" });
});

router.post("/", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    // only terminates the current route handler and not the life of the request necessaarily
    return res.status(400).json({ message: "Email and password are required" });
  }

  try {

    // Forward credentials to Lambda function via API Gateway
    const response = await axios.post(API_ENDPOINT, {
        email: email,
        password: password
      });

      // Success
      if (response.status === 200) {
        // Store user info and token in session
        req.session.user = {
          email: req.body.email,
          userId: response.data.userId
        };
        
        req.session.token = response.data.token;
        
        // front-end code does the redirecting so just send back status
        return res.status(200).json({ message: "Login successful" });
    }
    
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Server error" });
  }
});

// Export the router to use in app.js 
module.exports = router;


// const bcrypt = require("bcryptjs");
// const {
//   DynamoDBDocumentClient,
//   GetCommand,
//   PutCommand,
//   QueryCommand,
// } = require("@aws-sdk/lib-dynamodb");
// const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
// const { fromIni } = require("@aws-sdk/credential-provider-ini");

// // DB Configuration
// const db_client = new DynamoDBClient({
//   region: "us-east-1",
//   credentials: fromIni({ profile: "default" }),
// });
// const doc_handler = DynamoDBDocumentClient.from(db_client);

// const TABLE_NAME = "login";

// // POST LOGIN ROUTE (LOGIN LOGIC)
// // '/api/login' is just an API endpoint
// // /api/login doesn't need to map to a physical resource or file. It
// // maps directly to the route handler function that processes login requests.
// // TODO: make sure front end code sends login form to this API endpoint
// // Asynchronous arrow function, take login route-handler/function as parameter and only called when post() gets a request matching it's specifc endpoint/path
// // fingers crossed this thing works...
// router.post("/", async (req, res) => {
//     // TODO: make sure front end json object matches this..
//     const { email, password } = req.body;
  
//     if (!email || !password) {
//       // only terminates the current route handler and not the life of the request necessaarily
//       return res.status(400).json({ message: "Email and password are required" });
//     }
  
//     try {
//       // Now let's query DynamoDB for the user
//       const params = {
//         TableName: TABLE_NAME,
//         // KeyConditionExpression determines which items to read from the table, which is our primary key
//         // can also look into FilterExpression for later on
//         KeyConditionExpression: "email = :email",
//         ExpressionAttributeValues: {
//           ":email": email,
//         },
//       };
  
//       // need to convert into a promise in order to use async/await syntax
//       // better then using callbacks, which is the default way
//       // always make methods that have IO processes asynchonous
//       //const queryRes = await doc_handler.query(params).promise();
//       const command = new QueryCommand(params);
//       const queryRes = await doc_handler.send(command);
//       // typeof queryRes === 'undefined' && console.log('Error!: failed to connect to AWS server!');
  
//       // the length should be equal to 1, meaning we got a match
//       if (queryRes.Items.length === 0) {
//         // note: .json() sends the message to the client but the request lifecylce not stopped necesssarily
//         return res.status(401).json({ message: "Email or password is invalid" });
//         // TODO: handle this response on the front end (probs just prompt usr to try again)
//       }
  
//       // contains all the attributes of the item that matched
//       const user = queryRes.Items[0];
  
//       // Compare passwords using standard hashing library
//       const passwordMatch = await bcrypt.compare(password, user.password);
//       // const passwordMatch = password == user.password;
  
//       if (!passwordMatch) {
//         return res.status(401).json({ message: "Email or password is invalid" });
//       }
  
//       // Set user session
//       // this can then route user's future requests to authenticated middleware automatically
//       req.session.user = {
//         // all the RHS data was just pulled from dynamoDB in above code block.
//         email: user.email,
//         // TODO: it should be user.username and not user.userIs , where does userId come from?
//         userId: user.username,
//         name: user.name,
//       };
//       return res.status(200).json({ message: "Login successful" });
//     } catch (error) {
//       console.error("Login error:", error);
//       return res.status(500).json({ message: "Server error" });
//     }
//   });

