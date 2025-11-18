// importing key components, we will need all
// don't need tree shaking so can just use requires :)
const {
  S3Client,
  CreateBucketCommand,
  PutObjectCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
} = require("@aws-sdk/client-s3");
const { fromIni } = require("@aws-sdk/credential-provider-ini");
// need axios to make our image url GET requests
const axios = require("axios");

// need these for any AWS API calls
const awsRegion = "us-east-1";
const bucketName = "s3916858-song-images"; // e.g., sxxxxxxx-s3test
//const bucketName = "s3977773-song-images"; // e.g., sxxxxxxx-s3test
const imageURLsFilePath = "./2025a1.json";
// need service client for s3 api calls
// second param is config object/method for authentication
// fromIni  loads credentials from the AWS credentials file we edited
const s3Client = new S3Client({
  region: awsRegion,
  credentials: fromIni({ profile: "default" }),
});

// Sanitizes the artistname to be S3 Bucket object key, as queries from music table will not show properly if using artistname as
// url, must sanitize
function sanitizeArtistKey(artistName) {
  return artistName
    .replace(/[^a-zA-Z0-9]/g, "") // remove all non-alphanumeric
    .toLowerCase(); // normalize to lowercase
}

// probs should have func to check bucket exists so no resource-already-exist errors
async function exists_check(bucketName) {
  try {
    // basically just a HTTP HEAD request. Commands are just API calls created
    await s3Client.send(new HeadBucketCommand({ Bucket: bucketName }));
    console.log(`Ur bucket, ${bucketName} already exists.`);
    return true;
  } catch (error) {
    // This is what we want.
    if (error.name == "NotFound") {
      console.log(`Bucket name is free to use!!.`);
      return false;
    } else {
      // throw anything else..
      throw error;
    }
  }
}

async function createBucket() {
  try {
    const exists = await exists_check(bucketName);

    if (exists) {
      console.log("Bucket already exists, moving on...");
      return;
    }

    // Create the bucket
    const urBcketParams = { Bucket: bucketName };
    await s3Client.send(new CreateBucketCommand(urBcketParams));
    console.log(`Bucket was created successfully: ${bucketName}`);

    // Confirm bucket existence
    let retryCount = 0;
    const maxRetries = 10;
    while (retryCount < maxRetries) {
      const existsNow = await exists_check(bucketName);
      if (existsNow) {
        console.log(`Bucket is now confirmed to exist: ${bucketName}`);
        return;
      }
      retryCount++;
      console.log(
        `Waiting for bucket to become available... (Retry ${retryCount}/${maxRetries})`
      );
      await new Promise((resolve) => setTimeout(resolve, 5000)); // Wait 5 seconds before retrying
    }

    console.log("Warning: Bucket creation might not be fully propagated yet.");
  } catch (error) {
    console.log("ERROR: Couldn't create your bucket ->", error);
    throw error;
  }
}

// Updating Bucket Policy to allow public reads
// Add public-read bucket policy
const policy = {
  Version: "2012-10-17",
  Statement: [
    {
      Sid: "PublicReadGetObject",
      Effect: "Allow",
      Principal: "*",
      Action: ["s3:GetObject"],
      Resource: `arn:aws:s3:::${bucketName}/*`
    }
  ]
};

// Update the bucket's policy
async function UpdateS3BucketPolicy(bucketName, policy) {
  try {

    const policyCommand = new PutBucketPolicyCommand({
      Bucket: bucketName,
      Policy: JSON.stringify(policy)
    })
  
    await s3Client.send(policyCommand);
    console.log("Policy applied!");
    console.log(policy);
  } catch (error) {
    console.log("ERROR: Error updating bucket policy ->", error);
    throw error;
  }
}


// For most cases, it's more efficient to directly write the object to S3 without
// checking first, especially for small individual uploads.
// Won't throw error if pre-existing object, it'll just overwrite, which is fine
async function downloadImageToS3(imageURL, objectKey) {
  try {
    // gets the image as a raw binary data stream as an ArrayBuffer object
    const response = await axios({
      method: "GET",
      url: imageURL,
      responseType: "arraybuffer",
    });

    // another config param object
    // last param is for the MIME/file format identifier
    // since all images are JPG that means MIME type is "image/jpeg"
    const params = {
      Bucket: bucketName,
      Key: objectKey,
      Body: response.data,
      ContentType: response.headers["content-type"],
    };
    // create command for ReSt PUT request and send!
    const command = new PutObjectCommand(params);
    await s3Client.send(command);

    console.log(`Image upload-to-s3 success: ${objectKey}`);
    return;
  } catch (error) {
    // i got a error on one run, could look into it, some Implement exponential backoff technique can fix
    // "Error uploading image to S3 grrr: SlowDown: Please reduce your request rate."
    // otherwise just run it again after a few seconds, should be fine
    console.error("Error uploading image to S3 grrr:", error);
    throw error;
  }
}

async function populateBucket() {
  try {
    const jsonData = require(imageURLsFilePath);
    const songsList = jsonData.songs;

    // same as task1. read for more info
    const putPromises = [];

    for (const song of songsList) {
      // can start process, don't have to wait to finish, keep qeueing..
      const sanitizedKey = sanitizeArtistKey(song.artist);
      putPromises.push(downloadImageToS3(song.img_url, sanitizedKey));
      console.log(`Another added to queue: ${song.title}`);
    }
    await Promise.all(putPromises);
    console.log("All imgs uploaded successfully!");
  } catch (error) {
    console.error(
      "Your code broke when trying to upload images to s3 bucket:",
      error
    );
    throw error;
  }
}

async function task2_imgUpload() {
  try {
    // no race conditions here...
    await createBucket();
    await populateBucket();
    // await UpdateS3BucketPolicy(bucketName, policy); 
    // Update bucket policy does not work since we don't have permission :((((
    // Have to update policy manually via management console
  } catch (error) {
    console.log("you code broke in the main function :(((((((((");
  }
}


// Call the function
task2_imgUpload()
.then(() => console.log("Task 2 completed! bye!"))
.catch((error) => console.error("Task 2 failed lol... bye :", error));

