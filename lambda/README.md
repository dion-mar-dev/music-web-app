# Hello, this is what I did to set up the lambda function for the registerUser endpoint.

# Step 1: Create a new directory for the lambda function

```bash
mkdir -p lambda/registerUser
cd lambda/registerUser
```

# Step 2: Create a new file for the lambda function

```bash
touch index.js
```

# Step 3: Write the lambda function code in index.js

```javascript
// Your lambda function code goes here
// Your imports also go here
// Return statements should be like this (I think, I followed the example):
return {
  statusCode: 201, // HTTP status code for created
  headers: { "Access-Control-Allow-Origin": "*" }, // CORS headers
  body: JSON.stringify({ message: "User registered successfully" }), // Meaningful response body
};
```

# Step 4: Initialize a new Node.js project

```bash
npm init -y
```

# Step 5: Install the required dependencies

```bash
npm install your-required-dependencies
```

Your folder should look like this:

```pgsql
lambda/registerUser/
├── node_modules/
├── package.json
├── package-lock.json
└── index.js
```
# Step 6: Create a zip file of the lambda function
From inside the lambda/registerUser directory, run:
```bash
zip -r registerUser.zip .
```
# Step 7: Upload the zip file to AWS Lambda Function 

# Notes:
- To get request body in the lambda function, use `JSON.parse(event.body)`.
- Click "Enable CORS" in the API Gateway console for the endpoint.
- When creating API Gateway, tick "Proxy integration" to make use of the return headers we set in the lambda function.

