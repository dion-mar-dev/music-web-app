# Pre-setup-script-execution Instructions
When you launch your ec2 instance for the first time do this..
Run these 6 commands manually in your in your ec2 instance's terminal so that you can download and run "script1-startup.sh".
note: upgrade takes a while
1. Update packages and install git hub
```bash
    cd /home/ubuntu
    sudo apt update
    sudo apt upgrade -y
    sudo apt install -y git
   ```

2. Create SSH deploy keys
This is how we create SSH deploy keys. 
This is the authentication we need to clone the repo on our VM. It will store it in a default location where git knows where to find it. This automates authentication. 
For the first command, just press enter for all questions you're prompted (file to save, and passphrase). You should get a random art image returned.
Copy and paste this whole returned string (including white spaces) from the 2nd command, which is the public key and then paste it in GitHub Repo->Settings->Deploy Keys in the GitHub web UI console. 
Make sure to tick the box that says "allow write access", then click "Add key".
Once that's there you can SSH clone the repo (now with the correct authentication).
```bash
   ssh-keygen -t ed25519 -C "<enter ur GitHub email here>" 
   echo $(cat ~/.ssh/id_ed25519.pub)
   ```

3. Clone your repo in the root directory
Shoudln't be asked for username and password now when running this command
```bash
    git clone git@github.com:dion-marinovic23/cc-a1.git
```

Now you should have your enitre repo and the script1-startup.sh which will setup and configure the rest of your OS runtime environement.

ALSO: if you're just cloning to your own IDE locally can just skip step 1

Hint: in VS-code press command+shift+V to view markdown file as markdown

4. If you're developing on a local machine 

Run this command to install the required packages
```bash
    npm install
```
Run this command to start the server and the app will restart everytime you save a file
```bash
    npm run dev
```