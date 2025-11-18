const express = require("express");
const router = express.Router();
const axios = require("axios");
  
const API_GATEWAY_URL =
  process.env.API_GATEWAY_BASE_URL || "https://your-api-gateway-url.amazonaws.com/Production";

  // Authentication middleware
const ensureAuthenticated = (req, res, next) => {
    if (req.session.user && req.session.token) {
        return next();
    }
    return res.redirect("/login");
};

// Main Page - Protected by authentication middleware
// handler for getting user's subs table
// subs table has to be on the main page
// login handler redirects here after successful login
router.get("/", ensureAuthenticated, async (req, res) => {
    try {
    // Get user's subscriptions via Lambda
    
    const subscriptionsResponse = await axios.get(`${API_GATEWAY_URL}/subscriptions`, {
        headers: {
          Authorization: `Bearer ${req.session.token}`
        }
    });
    
    // Store subscriptions in session for future use
    req.session.subscriptions = subscriptionsResponse.data || [];

    res.render("main", {
        title: "Main Page",
        subscriptions: req.session.subscriptions,
        queryResults: []
    });
    } catch (error) {
        console.error("Error fetching subscriptions:", error.response?.data || error.message);
        res.render("main", {
            title: "Main Page",
            subscriptions: [],
            queryResults: [],
            error: "Failed to load subscriptions"
        });
    }  
});

// Remove sub item functionality
router.post("/remove", ensureAuthenticated, async (req, res) => {
    try {
        // Call Remove Lambda through API Gateway
        await axios.post(`${API_GATEWAY_URL}/remove`, {
            tArtAlbKey: req.body.tArtAlbKey
        }, {
            headers: {
                Authorization: `Bearer ${req.session.token}`
            }
        });
        
        // refresh same page
        res.redirect("/");
    } catch (error) {
        console.error("Remove subscription error:", error.response?.data || error.message);
        res.status(500).send("Failed to remove subscription");
    }
});

// Add subscribing to new songs functionality
router.post("/subscribe", ensureAuthenticated, async (req, res) => {
    try {
        // Call Subscribe Lambda through API Gateway
        await axios.post(`${API_GATEWAY_URL}/subscribe`, {
            artist: req.body.artist,
            title_album_year: req.body.title_album_year
        }, {
            headers: {
                Authorization: `Bearer ${req.session.token}`
            }
        });
        
        res.redirect("/");
    } catch (error) {
        console.error("Subscription error:", error.response?.data || error.message);
        res.status(500).send("Failed to add subscription");
    }
});

module.exports = router;

/// BELOW IS THE CODE USED BEFORE LAMBDA FUNCTIONS WERE IMPLEMENTED

///requires here
// const {
//     DynamoDBDocumentClient,
//     QueryCommand,
//     DeleteCommand,
//     GetCommand,
//     PutCommand,
//   } = require("@aws-sdk/lib-dynamodb");
//   const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
// const { fromIni } = require("@aws-sdk/credential-provider-ini");

// // DB Configuration
// const db_client = new DynamoDBClient({
//     region: "us-east-1",
//     credentials: fromIni({ profile: "default" }),
//   });
//   const doc_handler = DynamoDBDocumentClient.from(db_client);
  
//   const TABLE_NAME = "subscriptions";

// handler for getting user's subs table
// subs table has to be on the main page
// login handler redirects here after successful login
// This handler queries DynamoDB then renders the main page with subs data
// router.get("/", async (req, res) => {
//     //  ensures only logged-in users can view their subscriptions
//     if (!req.session.user) {
//         return res.redirect("/login");
//     }

//     try {
//         const params = {
//             TableName: TABLE_NAME,
//             KeyConditionExpression: "email = :email",
//             ExpressionAttributeValues: {
//                 ":email": req.session.user.email,
//             },//traillling commass
//         };

//         const comand = new QueryCommand(params);
//         const rslt = await doc_handler.send(comand);

//         const rawItmsList = rslt.Items;

//         // process each item to extract components from the composite key
//         const processedItems = rawItmsList.map(item => {
//             return {
//                 title: item.title,
//                 artist: item.artist,
//                 album: item.album,
//                 year: item.year,
//                 tArtAlbKey: item.tArtAlbKey // keep this for the "Remove" button functionality
//             };
//         });
//         // render automatically sets HTTP headers then sends the resulting HTML to the user
//         // ejs to access subs object here. will automatically inject any vars
//         return res.render("main", {
//             title: "Main Page",
//             subscriptions: processedItems,
//             queryResults: []  // just a placeholder
//         });
//     } catch (error) {
//         console.error("Error fetching subscriptins code499: ", error);
//         return res.render("main", {
//             title: "Main Page",
//             subscriptions: [],
//             queryResults: [],
//             error: "Failed to get the subs table. non descript reason"
//         });
//     }
// });

//   // Remove sub item functionality
//   router.post("/remove", async (req, res) => {
//     if (!req.session.user){
//         return res.redirect("/login");
//     }
    
//     // urlencoded form data
//     // front end to use same tArtAlbKey name
//     const { tArtAlbKey } = req.body;

//     try {
//         const params = {
//             TableName: TABLE_NAME,
//             Key: {
//                 // hash and sort keys . remember sort key guaranteed to b unique
//                 email: req.session.user.email,
//                 tArtAlbKey
//             }
//         };

//         const cmmd = new DeleteCommand(params);
//         await doc_handler.send(cmmd);

//         return res.redirect("/");
//     } catch (err) {
//         // this should only really trigger if AWS or client side error
//         console.error("Error occured remoiving the sub item you wanted to :(", err);
//         return res.status(500).send("Failed to remove the sub item..");
//     }
//   });

// // add subscribing to new songs functionality
// router.post("/subscribe", async (req, res) => {
//     if (!req.session.user) {
//       return res.redirect("/login");
//     }
    
//     const { artist, title_album_year } = req.body;
    
//     try {
//       // get the full song details from the music table
//       // also note that the key is unique, only one song returned
//       const musicParams = {
//         TableName: "music",
//         Key: {
//           artist: artist,
//           title_album_year: title_album_year
//         }
//       };
      
//       const { Item: songData } = await doc_handler.send(new GetCommand(musicParams));
      
//       if (!songData) {
//         return res.status(404).send("Song not found");
//       }
      
//       // create subs item using fields directly from the songData
//       const subscriptionItem = {
//         email: req.session.user.email,
//         tArtAlbKey: `${songData.title}#${songData.artist}#${songData.album}`,
//         title: songData.title,
//         artist: songData.artist,
//         album: songData.album,
//         year: songData.year,
//         // note: this url is now an s3 adress
//         img_url: songData.img_url
//       };
      
//       // Add to subscriptions table
//       const params = {
//         TableName: TABLE_NAME,
//         Item: subscriptionItem
//       };
      
//       await doc_handler.send(new PutCommand(params));
      
//       // redirect back to main page
//       return res.redirect("/");
//     } catch (err) {
//       console.error("Error adding subscription:", err);
//       return res.status(500).send("Failed to add subscription");
//     }
//   });