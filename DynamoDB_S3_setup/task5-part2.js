const {
    DynamoDBClient,
    ScanCommand,
    UpdateItemCommand,
  } = require("@aws-sdk/client-dynamodb");
  const { fromIni } = require("@aws-sdk/credential-provider-ini");
  
  const awsRegion = "us-east-1";
  const bucketName = "s3977773-song-images"; 
  
  const client = new DynamoDBClient({
    region: awsRegion,
    credentials: fromIni({ profile: "default" }),
  });
  
  // sanitize artist name for S3 object key
  function sanitizeArtistKey(artistName) {
    return artistName
      .replace(/[^a-zA-Z0-9]/g, "") // remove all non-alphanumeric
      .toLowerCase(); // normalize to lowercase
  }
  
  async function updateSubscriptionImgUrls(userEmail) {
    try {
      console.log(`Updating image URLs for user: ${userEmail}`);
      
      // scan the subs table with a filter for the specific user
      const queryCommand = new ScanCommand({
        TableName: "subscriptions",
        FilterExpression: "email = :emailValue",
        ExpressionAttributeValues: {
          ":emailValue": { S: userEmail }
        }
      });
      
      const { Items } = await client.send(queryCommand);
      
      if (!Items || Items.length === 0) {
        console.log(`No subscriptions found for user: ${userEmail}`);
        return;
      }
      
      console.log(`Found ${Items.length} subscriptions for user: ${userEmail}`);
      
      // update each sub's img_url with the custom S3 url
      const updatePromises = Items.map((item) => {
        const artist = item.artist.S;
        const sanitizedKey = sanitizeArtistKey(artist);
        const tArtAlbKey = item.tArtAlbKey.S;
        
        const s3Url = `https://${bucketName}.s3.${awsRegion}.amazonaws.com/${sanitizedKey}`;
        
        const updateParams = {
          TableName: "subscriptions",
          Key: {
            email: { S: userEmail },
            tArtAlbKey: { S: tArtAlbKey }
          },
          UpdateExpression: "SET img_url = :newUrl",
          ExpressionAttributeValues: {
            ":newUrl": { S: s3Url }
          }
        };
        
        return client
          .send(new UpdateItemCommand(updateParams))
          .then(() => {
            console.log(`Updated img_url for subscription: ${artist} - ${tArtAlbKey}`);
          })
          .catch((err) => {
            console.error(`Failed to update subscription for ${artist}:`, err.message);
          });
      });
      
      await Promise.all(updatePromises);
      console.log(`All img_url values updated to S3 links for user: ${userEmail}!`);
    } catch (err) {
      console.error("Error during subscription img_url update:", err);
    }
  }
  
  async function main() {
    try {
      const userEmail = "s39168580@student.rmit.edu.au";
      await updateSubscriptionImgUrls(userEmail);
      console.log("Update process completed successfully!");
    } catch (error) {
      console.error("Error executing update:", error);
    }
  }
  
  // run the script
  main();