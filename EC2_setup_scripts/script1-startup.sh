#!/bin/bash

# To NOTE: this script does not start the servers, just configures them..

##YOU MUST ENTER DETAILS BELOW......##
cd /home/ubuntu
echo "--*-*-*-> Start up script now running..."
echo "--*-> Updating package list..."
sudo apt update

# Install Node.js and npm
echo "Installing Node.js and npm..."
sudo apt install -y nodejs npm

# Check Node.js and npm installation
node -v
npm -v

# Install Nginx
# pretty sure Nginx doesn't need to be in project directory so can install now
echo "Installing Nginx..."
sudo apt install -y nginx

echo "Installing Express.js dependencies in package.json..."
# Make sure you cd into project root dirctry before running npm install !
cd /home/ubuntu/cc-a1
# by this point your need to have package.json file so that all dependencies 
# are automatically installed in node_modules folder
# if you run the below command without package.json file in your project dir 
# you will get an error 
# also note: node_modules folder is generally not portable between different operating systems. 
# make sure you have a .gitignore file that lists node_module in it ;)
npm install

# aws-sdk shouldn't need to be installed, command above should have done it..

# will need this later on for authorisation to access aws servers
mkdir -p ~/.aws

#---------------------------------
# now for the server configuration

# Quickly piping the config we want into nginx
# Configuring as a reverse proxy..
# note: can just leave 'counter-app' target, doesn't matter
echo "Configuring Nginx as a reverse proxy..."
echo "will use HTTP (port 80)..."
sudo tee /etc/nginx/sites-available/counter-app > /dev/null << 'EOL'
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
EOL

# Create a symbolic link to enable the site
# The 2nd directory is where Nginx looks for active website configurations to load.
# On starts or reloads, it reads all configuration files found in this directory.
# Command creates symbolic link & connects our site config file, so we don't have to duplicate.
echo "Enabling the Nginx site configuration..."
sudo ln -s /etc/nginx/sites-available/counter-app /etc/nginx/sites-enabled/

# Remove the default site
sudo rm -f /etc/nginx/sites-enabled/default
sudo rm -f /etc/nginx/sites-available/default


# now a qucik test of our configuration was right
# note: tests the syntax of your Nginx configuration files and reports any errors without actually restarting the service
echo "Nginx configuration testing underway..."
sudo nginx -t

# NOTE:  Nginx does not serve static files directly. Express does this.
# nginx doesn't need to know the location of static html files 
# Also NOTE: this script does not start the servers, just configures them