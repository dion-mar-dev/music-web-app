// Imports
const express = require("express");
const router = express.Router();
const { S3Client, GetObjectCommand } = require("@aws-sdk/client-s3");
const { fromIni } = require("@aws-sdk/credential-provider-ini");

const s3_client = new S3Client({
  region: process.env.AWS_REGION || "us-east-1",
  credentials: fromIni({ profile: "default" }),
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME || "your-s3-bucket-name";

// get artist image from S3
router.get("/:artist", async (req, res) => {
    // already sanitized from the EJS template :)
    const sanitizedKey = req.params.artist; 
  try {
    const params = {
      Bucket: BUCKET_NAME,
      Key: sanitizedKey
    };

    const command = new GetObjectCommand(params);
    const response = await s3_client.send(command);

    // need to preserve the specifc content type i.e. jpeg i think
    res.set('Content-Type', response.ContentType);

    // stream image data to the response for front end
    response.Body.pipe(res);
  } catch (error) {
    console.error("Error fetching image:", error);
    res.status(404).send("Image not found");
  }
});

module.exports = router;