#!/bin/bash
CORS='{
  "CORSRules": [{
    "AllowedOrigins": ["http://localhost:5173", "http://localhost:3000"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposedHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }]
}'

awslocal s3 mb s3://ai-draw-io-uploads
awslocal s3api put-bucket-cors --bucket ai-draw-io-uploads --cors-configuration "$CORS"

awslocal s3 mb s3://ai-draw-io-generated
awslocal s3api put-bucket-cors --bucket ai-draw-io-generated --cors-configuration "$CORS"

echo "LocalStack S3 buckets initialised: ai-draw-io-uploads, ai-draw-io-generated"
