// Imports
const express = require("express");
const router = express.Router();
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  QueryCommand,
  ScanCommand,
} = require("@aws-sdk/lib-dynamodb");
const { fromIni } = require("@aws-sdk/credential-provider-ini");
const ensureAuthenticated = require("../middleware/auth");

const region = process.env.AWS_REGION || "us-east-1";
const table_name = "music";

// DB Configuration
const db_client = new DynamoDBClient({
  region,
  credentials: fromIni({ profile: "default" }),
});
const doc_handler = DynamoDBDocumentClient.from(db_client);

// Query function
async function getSongs({ artist, title, album, year }) {
  const hasArtist = artist && artist.length > 0;
  const hasTitle = title && title.length > 0;
  const hasAlbum = album && album.length > 0;
  const hasYear = year && year.length > 0;

  const filterExpressions = []; // Filter Expressions
  const filterValues = {}; // Filter Values
  const attributeNames = {}; // Attribute Names (if needed)

  const queryParams = {
    TableName: table_name,
    ExpressionAttributeValues: {},
  };

  // Optional filters
  if (hasAlbum) {
    filterExpressions.push("album = :album");
    filterValues[":album"] = album;
  }
  if (hasYear) {
    filterExpressions.push("#yr = :year"); // Since "year" is a reserved word in DynamoDB, we use an alias
    filterValues[":year"] = year;
    attributeNames["#yr"] = "year"; // Map the alias to the actual attribute name
  }

  // Case 1: artist + title
  if (hasArtist && hasTitle) {
    // console.log("Query by artist AND title");
    queryParams.KeyConditionExpression =
      "artist = :artist AND begins_with(title_album_year, :title)";
    queryParams.ExpressionAttributeValues = {
      ":artist": artist,
      ":title": title,
      ...filterValues,
    };
  }

  // Case 2: artist only
  else if (hasArtist) {
    // console.log("Query by artist only");
    queryParams.KeyConditionExpression = "artist = :artist";
    queryParams.ExpressionAttributeValues = {
      ":artist": artist,
      ...filterValues,
    };
  }

  // Case 3: title only (GSI)
  else if (hasTitle) {
    // console.log("Query by title only via GSI");
    queryParams.IndexName = "title-GSI";
    queryParams.KeyConditionExpression = "title = :title";
    queryParams.ExpressionAttributeValues = {
      ":title": title,
      ...filterValues,
    };
  }

  // Case 4: full scan
  else {
    // console.log("No indexed fields — using full scan");
    return await doc_handler.send(
      new ScanCommand({
        TableName: table_name,
        FilterExpression: filterExpressions.length // Set filter expressions 
          ? filterExpressions.join(" AND ")
          : undefined,
        ExpressionAttributeValues: Object.keys(filterValues).length // Set filter values 
          ? filterValues
          : undefined,
        ExpressionAttributeNames: Object.keys(attributeNames).length // Set attribute names ("#yr")
          ? attributeNames
          : undefined,
      })
    );
  }

  // Attach filters to query
  if (filterExpressions.length > 0) {
    queryParams.FilterExpression = filterExpressions.join(" AND ");
  }

  // Add ExpressionAttributeNames if we used any (e.g., for #yr)
  if (Object.keys(attributeNames).length > 0) {
    queryParams.ExpressionAttributeNames = attributeNames;
  }

  return await doc_handler.send(new QueryCommand(queryParams));
}

// GET /query
router.get("/", ensureAuthenticated, async (req, res) => {
  const { artist, title, album, year } = req.query;

  // Trim whitespace from input fields
  const trimmedArtist = artist.trim();
  const trimmedTitle = title.trim();
  const trimmedAlbum = album.trim();
  const trimmedYear = year.trim();
  const noInput =
    (!artist || trimmedArtist === "") &&
    (!title || trimmedTitle === "") &&
    (!album || trimmedAlbum === "") &&
    (!year || trimmedYear === "");

  if (noInput) {
    console.log("No query fields entered — returning empty results");
    return res.render("main", {
      title: "Main page",
      subscriptions: req.session.subscriptions || [],
      queryResults: [],
    });
  }

  try {
    const queryResults = await getSongs({
      artist: trimmedArtist,
      title: trimmedTitle,
      album: trimmedAlbum,
      year: trimmedYear,
    });

    res.render("main", {
      title: "Main page",
      subscriptions: req.session.subscriptions || [],
      queryResults: queryResults.Items || [],
    });
  } catch (error) {
    console.error("Query failed: ", error);
    res.status(500).send("Internal Server Error");
  }
});

module.exports = router;
