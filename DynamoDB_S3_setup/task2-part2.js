const {
  DynamoDBClient,
  ScanCommand,
  UpdateItemCommand,
} = require("@aws-sdk/client-dynamodb");
const { fromIni } = require("@aws-sdk/credential-provider-ini");

const awsRegion = "us-east-1";
// REPLACE BELOW VALUES WITH YOURS
const tableName = "music";
const bucketName = "s3977773-song-images";

const client = new DynamoDBClient({
  region: awsRegion,
  credentials: fromIni({ profile: "default" }),
});

function sanitizeArtistKey(artistName) {
  return artistName
    .replace(/[^a-zA-Z0-9]/g, "") // remove all non-alphanumeric
    .toLowerCase(); // normalize to lowercase
}

// Since we actually have to use S3 bucket instead of the github image urls, we have to update the
// table "music" img_url to be the S3 bucket's objects
async function updateImageUrls() {
  try {
    console.log("Scanning the music table...");

    const scanCommand = new ScanCommand({ TableName: tableName }); // Should return the whole table for updating
    const { Items } = await client.send(scanCommand);

    if (!Items || Items.length === 0) {
      console.log("No items found in the table.");
      return;
    }

    console.log(`Found ${Items.length} songs.`);

    // Updates img_url for each row in Items
    const updatePromises = Items.map((item) => {
      const artist = item.artist.S;

      const sanitizedKey = sanitizeArtistKey(artist);

      const title_album_year = item.title_album_year.S;

      const s3Url = `https://${bucketName}.s3.${awsRegion}.amazonaws.com/${sanitizedKey}`;

      // Setting parameters
      const updateParams = {
        TableName: tableName,
        Key: {
          artist: { S: artist },
          title_album_year: { S: title_album_year },
        },
        UpdateExpression: "SET img_url = :newUrl",
        ExpressionAttributeValues: {
          ":newUrl": { S: s3Url },
        },
      };

      return client
        .send(new UpdateItemCommand(updateParams))
        .then(() => {
          console.log(`Updated img_url for ${artist} - ${title_album_year}`);
        })
        .catch((err) => {
          console.error(`Failed to update ${artist}:`, err.message);
        });
    });

    await Promise.all(updatePromises);
    console.log("All img_url values updated to S3 links!");
  } catch (err) {
    console.error("Error during img_url update:", err);
  }
}

updateImageUrls();
