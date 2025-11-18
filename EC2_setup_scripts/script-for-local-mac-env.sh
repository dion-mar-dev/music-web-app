# this script only for local environment and testing, not ec2 instance

brew update
brew upgrade

#npm install

#brew install nginx
#nginx -v

sudo mkdir -p /usr/local/etc/nginx/servers

sudo tee /usr/local/etc/nginx/servers/counter-app.conf > /dev/null << 'EOL'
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

# had to add the line below to /usr/local/etc/nginx/nginx.conf
# include /usr/local/etc/nginx/servers/*.conf;
# When you create a separate configuration file like counter-app.conf in a 
# directory like /usr/local/etc/nginx/servers/, Nginx won't automatically 
# know to use this file unless you tell it to include files from that directory.
# In nginx.conf file in the http block, add this line below at the end of the http block, like such...
# http {
#     # Various settings here
    
#     include /usr/local/etc/nginx/servers/*.conf;
# }

# To set up Nginx as a reverse proxy properly:
# Edit your Nginx configuration file (typically at /usr/local/etc/nginx/nginx.conf if installed with Homebrew)
# Add a server block with proxy_pass directives to forward requests to your backend services

# surely there's an easy way then what i've done lol smh
# let's just pray it doesn't break again the next time i run locally 

echo "Nginx configuration testing underway..."
sudo nginx -t

git status

# start up servers 
brew services start nginx
# or 
#sudo nginx
node app.js

#brew services stop nginx
# or
# sudo nginx -s stop

#  t
# should have master and worker process for nginx

#lsof -i :3000 is a command that shows you which processes are listening on or using port 3000 on your system.

# for nginx
#lsof -i :80

# use command below to see if server turned on
# curl -I http://localhost

echo "Smooth Sailing Sailor! Setup Complete! Web app now accessible http://localhost:80  "


# ssh -i [path_to_your_key_file]/[your_key_file_name].pem ubuntu@[your_inst ance_public_DNS]
# chmod 400 [path_to_your_key_file]/[your_key_file_name].pem