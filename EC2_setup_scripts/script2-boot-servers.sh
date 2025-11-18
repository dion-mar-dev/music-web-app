#!/bin/bash

# BEFORE RUNNING THIS SCRIPT.....
# add your new credential keys into ~/.aws/credentials
#mkdir -p ~/.aws
# nano ~/.aws/credentials
# > ~/.aws/credentials && nano ~/.aws/credentials

# don't forget to cd into project directory 
cd /home/ubuntu/cc-a1
# See what changes are available before merging:
git status

# fetch and merge any repo changes
git pull origin main

git status
# Note: you should still be able to connect to Git repo ie. ur Deploy Keys still valid
# No additional configuration is needed if your deploy keys are properly set up 
# in the standard location with proper permissions.

# start up servers 
# node app.js
# Runs it in the background
nohup node app.js > output.log 2>&1 &
sudo systemctl start nginx

# Open ports in the firewall (if enabled) just in case
echo "Configuring firewall..."
sudo ufw allow 'Nginx Full'

# IP address below is a self-referencing one similar to ::localhost
echo "Smooth Sailing Sailor! Setup Complete! Web app now accessible at http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4)"

# Run it in background: node app.js &
#Make sure your Express app is actually running and listening on port 3000:
curl http://localhost:3000

# Even though your script attempts to remove the default site, it might not be taking effect. Try:
sudo rm -f /etc/nginx/sites-enabled/default
sudo systemctl restart nginx
