// Low-level modules is this library 
const { 
    DynamoDBClient, 
    CreateTableCommand,
    DescribeTableCommand,
    waitUntilTableExists
  } = require("@aws-sdk/client-dynamodb");
  
  // Document client library, plays nicer 
  const { 
    DynamoDBDocumentClient,
    PutCommand
  } = require("@aws-sdk/lib-dynamodb");
  
  // Credentials provider
  // fromIni  actually loads credentials from the AWS credentials file we edited
  const { fromIni } = require('@aws-sdk/credential-provider-ini');
  
  
  const db_client = new DynamoDBClient({
      region: "us-east-1",
      credentials: fromIni({profile: 'default'})
  });
  
  const doc_handler = DynamoDBDocumentClient.from(db_client);
  const jsonMusicSmallFilePath = "./2025a1-small.json";
  
  async function exists_check(tableName){
      try{
          const cmd = new DescribeTableCommand({ TableName: tableName});
          await doc_handler.send(cmd);
  
          return true;
      } catch (error){
          if (error.name == 'ResourceNotFoundException'){
              return false;
          }
          throw error;
      }
  }
  
  async function createTask5SubscrpTable(){
  
      const exists = await exists_check('subscriptions');
  
      if (exists){
          console.log('Subscription already exists!! moving forward...');
      }
      else {
  
          try{
  
              const params = {
                  TableName: 'subscriptions',
                  KeySchema: [
                  { AttributeName: 'email', KeyType: 'HASH' }, // Partition key
                  { AttributeName: 'tArtAlbKey', KeyType: 'RANGE' }  // Sort key
                  ],
                  AttributeDefinitions: [
                  { AttributeName: 'email', AttributeType: 'S' },
                  { AttributeName: 'tArtAlbKey', AttributeType: 'S' }
                  ],
                  ProvisionedThroughput: {
                      ReadCapacityUnits: 3,
                      WriteCapacityUnits: 3
                  }
              };
  
              await doc_handler.send(new CreateTableCommand(params));
  
              await waitUntilTableExists(
                  { client: db_client, maxWaitTime: 180 }, // Fixed missing client reference
                  { TableName: 'subscriptions' }
              );
              console.log('Subscription is activated. It definitely did get created in cloud server!!');
          } catch (error){
              console.log('Error has ocurred when trying to create subscription table!@!')
              throw error;
          }
      }
  }
  
  async function addSomeDataFor1User4Testing(){
  
      try {
          
          const jsonData = require(jsonMusicSmallFilePath);
          const songsList = jsonData.songs;
  
          const putPromises = [];
  
          for (const song of songsList){
              // keepin all individual fields, don't worry bout storage redundancy
              const title = song.title;
              const artist = song.artist;
              const album = song.album;
              const year = song.year;
              const img_url = song.img_url;
  
              // new item to add to the subscriptions table
              const subscriptionItem = {
                  email: "s39168580@student.rmit.edu.au",
                  tArtAlbKey: `${title}#${artist}#${album}`,
                  title: title,
                  artist: artist,
                  album: album,
                  year: year,
                  img_url: img_url
              };
              
              const params = {
                  TableName: "subscriptions",
                  Item: subscriptionItem
              };
              // create and send our REST PUT request 
              putPromises.push(doc_handler.send(new PutCommand(params)));
              console.log(`Another song has been queued: ${title}`);
          }
          await Promise.all(putPromises);
          console.log("All music has been added successfully!");
  
      } catch (err){
          console.log("Something went wrong when adding sample subscription data to a user's item");
          throw err;
      }
  
  }
  
  // operations in sequence to ensure table is created before data ad to it
  async function main() {
      try {
          // first create the table
          await createTask5SubscrpTable();
          console.log("Task 5 table creation process... complete!");
          
        //   // nxt add the data after table is confirmed to exist
        //   await addSomeDataFor1User4Testing();
        //   console.log("Task 5 sub table populated... complete!");
          
          console.log("All tasks completed successfully! bye!");
      } catch (error) {
          console.error("Task execution failed:", error);
      }
  }
  
  // Run the main function to execute tasks in sequence
  main();