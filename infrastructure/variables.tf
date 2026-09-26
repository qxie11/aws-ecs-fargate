variable "aws_region" {
  description = "AWS region to deploy resources"
  type        = string
  default     = "us-east-1"
}

variable "localstack_endpoint" {
  description = "LocalStack endpoint URL"
  type        = string
  default     = "http://127.0.0.1:4566"
}

variable "project_name" {
  description = "Project name used for resource naming"
  type        = string
  default     = "docker-training"
}

variable "bucket_name" {
  description = "Name of the S3 storage bucket"
  type        = string
  default     = "docker-training-bucket-local"
}

variable "environment" {
  description = "Default deployment environment (local, dev, stage, prod)"
  type        = string
  default     = "local"
}
