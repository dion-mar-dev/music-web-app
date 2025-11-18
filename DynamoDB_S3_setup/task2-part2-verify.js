// RUN THIS AFTER task1 - task2-part2 TO ENSURE IMG_URLS ARE WORKING 
const {
  DynamoDBClient,
  ScanCommand
} = require("@aws-sdk/client-dynamodb");
const axios = require("axios");

const region = "us-east-1";
const table_name = "music";

const dynamoClient = new DynamoDBClient({ region: region });

async function verifyImageLinks() {
  try {
    console.log("🔍 Scanning music table for image URLs...");

    const scanCommand = new ScanCommand({ TableName: table_name });
    const { Items } = await dynamoClient.send(scanCommand);

    if (!Items || Items.length === 0) {
      console.log("⚠️ No items found.");
      return;
    }

    console.log(`🔎 Found ${Items.length} songs.`);

    let accessible = 0;
    let broken = 0;

    const testPromises = Items.map(async (item) => {
      const artist = item.artist.S;
      const title_album_year = item.title_album_year.S;
      const img_url = item.img_url?.S;

      if (!img_url) {
        console.warn(`⚠️ No img_url for ${artist} - ${title_album_year}`);
        broken++;
        return;
      }

      try {
        const res = await axios.head(img_url);
        if (res.status === 200) {
          console.log(`✅ ${img_url} accessible`);
          accessible++;
        } else {
          console.warn(`❌ ${img_url} responded with ${res.status}`);
          broken++;
        }
      } catch (err) {
        console.warn(`❌ ${img_url} is not accessible (${err.code || err.message})`);
        broken++;
      }
    });

    await Promise.all(testPromises);

    console.log(`\n🏁 Test complete.`);
    console.log(`Accessible: ✅ ${accessible}`);
    console.log(`Broken: ❌ ${broken}`);
  } catch (err) {
    console.error("❌ Error running image test:", err);
  }
}

verifyImageLinks();
