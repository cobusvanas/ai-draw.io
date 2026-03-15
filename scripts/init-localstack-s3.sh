#!/bin/bash
awslocal s3 mb s3://ai-draw-io-uploads
awslocal s3api put-bucket-cors --bucket ai-draw-io-uploads --cors-configuration '{
  "CORSRules": [{
    "AllowedOrigins": ["http://localhost:5173", "http://localhost:3000"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposedHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }]
}'
echo "LocalStack S3 bucket initialised."
