# Music Subscription Web Application

A serverless music subscription platform built with AWS cloud services as part of RMIT University's Cloud Computing course (Assignment 1, 2025).

## Overview

This full-stack web application allows users to:
- Register and login with secure authentication
- Browse and search a music catalog (137 songs)
- Subscribe to favorite songs and manage subscriptions
- View artist images stored in S3

## Architecture

**Three-tier serverless architecture:**
- **Frontend**: EJS templates, Express.js routes
- **Backend**: 5 AWS Lambda functions via API Gateway
- **Data Layer**: DynamoDB (3 tables), S3 bucket

**Key AWS Services:**
- EC2 (Ubuntu Server with Nginx reverse proxy)
- Lambda + API Gateway (serverless REST API)
- DynamoDB (optimized with composite keys and GSI)
- S3 (artist image storage)
- IAM (role-based access control)

## Tech Stack

- **Backend**: Node.js, Express.js
- **Frontend**: EJS templating, HTML/CSS, JavaScript
- **Database**: DynamoDB (NoSQL)
- **Authentication**: JWT tokens, bcrypt password hashing
- **Web Server**: Nginx (reverse proxy)
- **Cloud**: AWS (EC2, Lambda, DynamoDB, S3, API Gateway)

## Setup Instructions

### Prerequisites
- Node.js 16+
- AWS account with configured credentials
- AWS CLI installed

### Environment Variables
1. Copy `.env.example` to `.env`
2. Fill in your AWS resource values:
   - `SESSION_SECRET` - Express session encryption key
   - `JWT_SECRET` - JWT token signing key
   - `API_GATEWAY_BASE_URL` - Your API Gateway endpoint
   - `S3_BUCKET_NAME` - Your S3 bucket name
   - `AWS_REGION` - AWS region (default: us-east-1)

### Installation
```bash
npm install
node app.js
```

The application runs on port 3000 (or configure Nginx reverse proxy for port 80).

## Project Structure

```
├── app.js                    # Express application entry
├── routes/                   # Route handlers (login, register, query, etc.)
├── lambda/                   # 5 Lambda functions for serverless backend
├── views/                    # EJS templates
├── DynamoDB_S3_setup/        # Database initialization scripts
└── EC2_setup_scripts/        # Deployment automation scripts
```

## Features Implemented

- ✅ User registration with duplicate email validation
- ✅ Secure login with JWT authentication
- ✅ Music search with DynamoDB Query and Scan operations
- ✅ Subscription management (add/remove)
- ✅ S3-hosted artist images
- ✅ Serverless Lambda + API Gateway integration

## Note

This is an educational project developed for university coursework. Sensitive credentials and AWS resource identifiers have been removed and replaced with environment variables for security.

## License

Educational project - RMIT University (2025)
