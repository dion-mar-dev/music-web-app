// Low-level modules is this library
const {
  DynamoDBClient,
  CreateTableCommand,
  DescribeTableCommand,
  waitUntilTableExists,
  BillingMode,
  KeyType,
} = require("@aws-sdk/client-dynamodb");

// Document client library, plays nicer
const { DynamoDBDocumentClient, PutCommand } = require("@aws-sdk/lib-dynamodb");

// Credentials provider
// fromIni  actually loads credentials from the AWS credentials file we edited
const { fromIni } = require("@aws-sdk/credential-provider-ini");

// make sure to first create dir '~/aws' , and then create 'credentials' file
const db_client = new DynamoDBClient({
  region: "us-east-1",
  credentials: fromIni({ profile: "default" }),
});

const doc_handler = DynamoDBDocumentClient.from(db_client);

const tableName = "music";
const jsonMusicFilePath = "./2025a1.json";

async function exists_check(tableName) {
  try {
    // Here, basically just a REST GET request for metadata about a DynamoDB table,
    // which will throw an error if 'tableName' table doesn't exist.
    const cmd = new DescribeTableCommand({ TableName: tableName });
    await doc_handler.send(cmd);
    // something probs went wrong if here
    return true;
  } catch (error) {
    // this is the path we want
    if (error.name == "ResourceNotFoundException") {
      return false;
    }
    throw error;
  }
}

async function createDBTable() {
  try {
    // if no check, ResourceInUseException error could happen
    const exists = await exists_check(tableName);

    if (exists) {
      console.log("Table already existsss!");
      return;
    }

    // config object for table properties/settings
    const params = {
      TableName: tableName,
      // attributes used in keys i.e. have to define their actual types
      AttributeDefinitions: [
        { AttributeName: "artist", AttributeType: "S" }, // Partition key
        { AttributeName: "title_album_year", AttributeType: "S" }, // Sort key
        { AttributeName: "title", AttributeType: "S" }, // For secondary index
        { AttributeName: "artist_album_year", AttributeType: "S" }, // For secondary index
      ],
      // used to choose parition and sort keys
      KeySchema: [
        { AttributeName: "artist", KeyType: "HASH" },
        { AttributeName: "title_album_year", KeyType: "RANGE" },
      ],
      GlobalSecondaryIndexes: [
        {
          IndexName: "title-GSI",
          KeySchema: [
            { AttributeName: "title", KeyType: "HASH" },
            { AttributeName: "artist_album_year", KeyType: "RANGE" },
          ],
          Projection: {
            ProjectionType: "ALL", // Project all attributes (Might take more overhead but easier to work with - Don't have to do a second query to get the rest of the attributes)
          },
          BillingMode: "PAY_PER_REQUEST",
        },
      ],
      // go smallest, will be charged even if not used
      // ProvisionedThroughput: {
      // 	ReadCapacityUnits: 1,
      // 	WriteCapacityUnits: 1
      // }
      BillingMode: "PAY_PER_REQUEST",
    };
    console.log("Table creation brrr....");

    // basically just a REST POST request sent to aws dynamoDB service
    await doc_handler.send(new CreateTableCommand(params));
    console.log("Ur table has been created!!");

    // a nice fail safe to make sure nothing went wrong before we procede further
    await waitUntilTableExists(
      { client: db_client, maxWaitTime: 180 }, // Fixed missing client reference
      { TableName: tableName }
    );
    console.log(
      "Table is activated. It definitely did get created in cloud server!!"
    );
    return;
  } catch (error) {
    console.error("Creation of the table error:( sad");
    console.error(error);
    throw error;
  }
}

async function populateMusicTable() {
  try {
    console.log("Song adding...");

    const jsonData = require(jsonMusicFilePath);
    const songsList = jsonData.songs;

    const putPromises = [];

    // Loop through each song to format keys correctly
    for (const song of songsList) {
      const { title, artist, album, year, img_url } = song;

      // Format keys
      const title_album_year = `${title}#${album}#${year}`;
      const artist_album_year = `${artist}#${album}#${year}`;

      const params = {
        TableName: tableName,
        Item: {
          artist, // Partition key
          title_album_year, // Sort key
          title,
          album,
          year,
          img_url,
          artist_album_year, // GSI
        },
      };

      // create and send our REST PUT reqeuest
      putPromises.push(doc_handler.send(new PutCommand(params)));
      console.log(`Another song has been qeueued: ${song.title}`);
    }

    // make sure all in queue actually finish
    await Promise.all(putPromises);
    console.log("All music has been added successfully!");
  } catch (error) {
    console.error("Some non-discript error:", error);
    throw error;
  }
}

async function task_1_1_and_1_2() {
  try {
    await createDBTable();
    await populateMusicTable();
    console.log("Table creation and population completed successfully!");
  } catch (error) {
    console.error("Failed to create or populate table:", error);
  }
}

task_1_1_and_1_2()
  .then(() => console.log("Task 1.2 completed! bye"))
  .catch((error) => console.error("Task 1.2 failed... bye:", error));
