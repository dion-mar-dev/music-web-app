// Importing Dependencies
const express = require("express");
const session = require("express-session");
const path = require("path");
const expressLayouts = require("express-ejs-layouts");
//const bcrypt = require("bcryptjs");
//const ensureAuthenticated = require("./middleware/auth");

// Only neeed for the non-lambda version
// might need for some route handler files
// const { fromIni } = require("@aws-sdk/credential-provider-ini");

// Initialize Express app
const app = express();
// can be any port, as long as NginX knows (in "scrip1-startup.sh")
const PORT = 3000; 

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true })); 
// Serves static assets in the public folder
app.use(express.static(path.join(__dirname, "public"))); 

// Set the View Engine (For EJS Templates)
app.set("view engine", "ejs");
// This line sets the directory where Express will look for view templates.
app.set("views", path.join(__dirname, "views"));

// Enable ejs layouts
// Middleware allows you to create a master layout template 
app.use(expressLayouts);
// Configures which layout file to use as the default master
app.set("layout", "layout");

// Session Configuration
app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-session-secret-change-in-production",
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }, // Set to true if using HTTPS
  })
);

// Set user and token for every ejs template to use
app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    res.locals.token = req.session.token || null;
    next();
  });

// // AWS SDK for DynamoDB
// const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
// const { DynamoDBDocumentClient } = require("@aws-sdk/lib-dynamodb");
// const { fromIni } = require("@aws-sdk/credential-provider-ini");
// AWS DynamoDB Configuration, only used for non-lambda version
// const db_client = new DynamoDBClient({
//   region: "us-east-1",
//   credentials: fromIni({ profile: "default" }),
// });
// const doc_handler = DynamoDBDocumentClient.from(db_client);


// In your EJS template (index.ejs), you can now access the title variable:
// app.get("/", ensureAuthenticated, (req, res) => {
//   res.render("main", { title: "Main page", queryResults: [] });
//   console.log(req.session.user)
// });

// Modular Routes (i.e. route handlers)
const registerRoute = require("./routes/register");
const loginRoute = require("./routes/login");
const logoutRoute = require("./routes/logout");
const queryRoute = require("./routes/query");
const subscriptionsRoute = require("./routes/subscriptions");
const imagesRoute = require("./routes/images");
app.use("/register", registerRoute);
app.use("/login", loginRoute);
app.use("/logout", logoutRoute);
app.use("/query", queryRoute);
app.use("/image", imagesRoute);

app.use("/", subscriptionsRoute);

// Global Error Handling
app.use((err, req, res, next) => {
  console.error("Server Error: ", err);
  res.status(500).send("Something went wrong! Please try again later");
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
