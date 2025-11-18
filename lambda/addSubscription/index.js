// Lambda function: add user subscription
// Imports
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} = require("@aws-sdk/lib-dynamodb");
const jwt = require("jsonwebtoken");

const region = process.env.AWS_REGION || "us-east-1";
const subscriptions_table = "subscriptions";
const music_table = "music";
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
        // confirm to the browser it can send CORS request to this url
        statusCode: 200,
        headers,
        body: JSON.stringify({ message: "Preflight request successful" })
      };
    }
    
    // get token from Authorisation header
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
    
    // same code as before lambda integration
    const { artist, title_album_year } = JSON.parse(event.body);
    
    if (!artist || !title_album_year) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ message: "Artist and title_album_year are required" })
      };
    }
    
    const musicParams = {
      TableName: music_table,
      Key: {
        artist: artist,
        title_album_year: title_album_year
      }
    };
    
    const { Item: songData } = await doc_handler.send(new GetCommand(musicParams));
    
    if (!songData) {
      return {
        statusCode: 404,
        headers,
        body: JSON.stringify({ message: "Song not found" })
      };
    }
    
    // create subs item
    const subscriptionItem = {
      email: decodedToken.email,
      tArtAlbKey: `${songData.title}#${songData.artist}#${songData.album}`,
      title: songData.title,
      artist: songData.artist,
      album: songData.album,
      year: songData.year,
      img_url: songData.img_url
    };
    
    // add to subs table
    const params = {
      TableName: subscriptions_table,
      Item: subscriptionItem
    };
    
    await doc_handler.send(new PutCommand(params));
    
    // retrn success respnse 
    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        message: "Subscription added successfully"
      })
    };
    
  } catch (error) {
    console.error("Error adding subscription:", error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ message: "Server error" })
    };
  }
};