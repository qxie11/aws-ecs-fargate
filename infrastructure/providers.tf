terraform {
  backend "s3" {
    bucket = "terraform-state-bucket-local"
    key    = "docker-training/terraform.tfstate"
    region = "us-east-1"

    endpoints = {
      s3       = "http://127.0.0.1:4566"
      dynamodb = "http://127.0.0.1:4566"
      sts      = "http://127.0.0.1:4566"
    }
    use_path_style              = true
    skip_credentials_validation = true
    skip_metadata_api_check     = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    dynamodb_table              = "terraform-state-locks-local"
  }

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region                      = var.aws_region
  skip_credentials_validation = true
  skip_metadata_api_check     = true
  skip_requesting_account_id  = true

  s3_use_path_style = true

  endpoints {
    s3                   = var.localstack_endpoint
    dynamodb             = var.localstack_endpoint
    sts                  = var.localstack_endpoint
    ec2                  = var.localstack_endpoint
    elasticloadbalancing = var.localstack_endpoint
    ecs                  = var.localstack_endpoint
    ecr                  = var.localstack_endpoint
    iam                  = var.localstack_endpoint
  }
}
