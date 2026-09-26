# ------------------------------------------------------------------------------
# Development Environment Variables
# Usage: terraform apply -var-file=environments/dev.tfvars
# ------------------------------------------------------------------------------
aws_region          = "us-east-1"
localstack_endpoint = "http://127.0.0.1:4566"
project_name        = "docker-training"
bucket_name         = "docker-training-bucket-dev"
environment         = "dev"
