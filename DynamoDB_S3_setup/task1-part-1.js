// importing key components menas smaller bundle sizes 
// using CommonJS (require()) is more straight forward 
// using AWS SDK v3 and not v2
// this specific module is low-level DynamoDB client 
const { 
  DynamoDBClient, 
  CreateTableCommand,
  DescribeTableCommand,
  waitUntilTableExists,
  BillingMode
} = require("@aws-sdk/client-dynamodb");

// more modules needed. This is the higher-level library
const { 
  DynamoDBDocumentClient,
  PutCommand
} = require("@aws-sdk/lib-dynamodb");

// Credentials module
//  fromIni() retrieves credentials from your AWS config file where you pasted your keys in
const { fromIni } = require('@aws-sdk/credential-provider-ini');
// password hashing for real world example
const bcrypt = require('bcryptjs');

// must specify the AWS region i.e where we want to send our request to
// second param is config object/method for authentication 
// make sure to first create dir '~/aws' , and then create 'credentials' file
// and then paste the AWS keys to your current session there.
const db_client = new DynamoDBClient({
	region: "us-east-1",
	credentials: fromIni({profile: 'default'})
});
// Not sure if methods below can work....s
// Might be able to just run the line below. as long ad env vars set
// const db_client = new DynamoDBClient();
// // or.........
// // Configure AWS with hardcoded credentials
// AWS.config.update({s
//     region: 'us-east-1', // e.g., us-east-1, us-west-2, etc.
//     accessKeyId: 'YOUR_ACCESS_KEY_ID',
//     secretAccessKey: 'YOUR_SECRET_ACCESS_KEY'
//   });
//   // and then just
// const dynamoDB = new AWS.DynamoDB();
// const s3 = new AWS.S3();
//   // or.........
//   // Initialize services with credentials
// const dynamoDB = new AWS.DynamoDB({
//     region: 'us-east-1',
//     accessKeyId: 'YOUR_ACCESS_KEY_ID',
//     secretAccessKey: 'YOUR_SECRET_ACCESS_KEY'
//   });

// nice to use higher-level wrapper that's more developer friendly 
// i.e. basically handles the translation between JavaScript objects and DynamoDB's attribute value notation/
const doc_handler = DynamoDBDocumentClient.from(db_client);

// camelCase only plz
// const studentId = "s3916858"
// const studentName = "DionMarinovic"
const studentId = "s3977773"
const studentName = "HoangMinhNguyen"
const tableName = "login"


// Functions start. 
// Better code performance if most/all functions are asynchronous since they have IO processes (slow)
// Even though any other function is usually waiting on the async function, still preferable and good coding practise 

// need this function because if you try create a table with the same name
// it will throw a ResourceInUseException error.
// could have just done it anyway and have this function in an appropriate catch block also..
async function exists_check(tableName){
	try{
    // aws-sdk Commands used to represent specific API operation to do.
    // Here, basically just a REST GET request for metadata about a DynamoDB table,
    // which will throw an error if 'tableName' table doesn't exist.
    // First line creates the command needed, second line actually sends the command to AWS servers
		const cmd = new DescribeTableCommand({ TableName: tableName});
        // this is the line that fails....
		await doc_handler.send(cmd);

    // A dynamoDB table with the name 'tableName' exists, return back success status
		return true;
	} catch (error){
    // this is the expected path that we want taken.
    // Resource doesn't exits return false, otherwise throw the error
		if (error.name == 'ResourceNotFoundException'){
			return false;
		}
		throw error;
	}
}
// need to create table before populating it...
async function createDBTable(){
	try {
    // even without this could a race condition happen.. don't think so
		const exists = await exists_check(tableName);

		if (exists){
      // table already exists, move on to next function
			console.log('Blimey! Sir your table already exists, continuing on..');
			return;
		}

    // config object for table properties/settings
		const params = {
			TableName: tableName,
      // attributes used in keys
      AttributeDefinitions: [
      {AttributeName: "email", AttributeType: "S"}
      ],
      // KeySchema: provides primary-key definition(hash=partition key, range=sort key)
			KeySchema: [
			{ AttributeName: "email", KeyType: "HASH"}
			],
      // go lowest, else more $$$ if provised.. even if not used.
			// ProvisionedThroughput: {
			// 	ReadCapacityUnits: 1,
			// 	WriteCapacityUnits: 1
			// }
      BillingMode: "PAY_PER_REQUEST"
		};
		console.log("Table creation process.... :)");

    // CreateTableCommand() similar to a REST POST request 
    // it creates table, configures with config details provided 
    // Note.. can't run it twice, will cause error if ran on pre-existing table
    // i.e. not idempotent
		await doc_handler.send(new CreateTableCommand(params));
		console.log("Table was created, nice!")	

    // A utility that pings the dynamoB service to check if table did get created and it in state "ACTIVE".
    // a nice fail safe to make sure nothing went wrong before we procede further 
		await waitUntilTableExists(
      		{ client: db_client, maxWaitTime: 180 },
      		{ TableName: tableName }
    	);
		console.log('Table is activated. It definitely did get created in cloud server!!');
		return;
		}
	catch (error){
		console.error("Creation of the table error:( sad");
		console.error(error);
		throw error;
	}
}

async function populateLoginTable() {
    try {
      console.log("Now, need to add users to table!!");
      
      // promises method seems to be best way to have them all individually asynchronous 
      const putPromises = [];
      
      for (let i = 0; i < 10; i++) {
        const email = `${studentId}${i}@student.rmit.edu.au`;
        const username = `${studentName}${i}`;
        
        // this should work... needed to implement funny wrap-around property on 0-9 digits..
        // using modulo can achieve this..
        let password = "";
        for (let j = 0; j < 6; j++) {
          password += (i + j) % 10;
        }
          
        // use plain text to test it works, and appears on the other end the same
        //const psswrdHashed = password;

        // can now try hashing our password 
        const psswrdHashed = await bcrypt.hash(password, 2);
        //console.log(`hashed passowrd -*-*-*-*->>>:  ${psswrdHashed}`);
        
        //  AWS-SDK maps the fields in your params.Item object directly to atributs in your DynamoDB table
        // happnens automatically which is nice
        const params = {
          TableName: tableName,
          Item: {
            email: email,
            username: username,
            password: psswrdHashed
          },
          // this condition is a basic attribute check that makes sure we don't 
          // accidently overwrite a record that already exists.
          // Without it, it could throw a ConditionalCheckFailedException error
          // this saves us having to check beforehand if this email already exists 
          ConditionExpression: "attribute_not_exists(email)"
        };
        
        // Making it a promise allows us to have them all asynchronous which is suitable for 
        // any methods that have IO operations. also better with callbacks and error handling.
        const putPromise = doc_handler.send(new PutCommand(params))
          .then(() => {
            console.log(`We got a new user!*->: ${email}`);
            return { email, added: true };
          })
          .catch(error => {
            if (error.name === 'ConditionalCheckFailedException') {
              // This means the item already exists
              console.log(`Email is not unique, user already exists!!->: ${email}, skippingg..`);
              return { email, added: false };
            }
            // throw anything else 
            console.log("non discript error: ", error);
            throw error;
          });
        
        // allows us to queue them all, and not be sequential execution i.e. one by one
        putPromises.push(putPromise);
        console.log(`Another user has been queued, item-creation process starts: ${email}`);
      }
      
      // now just wait for ALL promises to complete else error..... tick tick
      await Promise.all(putPromises);
      
    } catch (error) {
      console.error("Error encountered while trying to populate table-->>:", error);
      throw error;
    }
  }

async function task11_login_table(){
	try {
		await createDBTable();
		await populateLoginTable();
		console.log("Table has been created andd table was also populated!! main func complete");
	} catch (error){
	    console.error("Failed to create or populate table:", error);
	}
}

task11_login_table()
	.then(() => console.log("Task 1.1 completed! final message, bye."))
	.catch(error => console.error("Task 1.1 failed... bye..:", error));
