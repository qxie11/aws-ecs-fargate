variable "aws_region" {
  description = "AWS region to deploy resources"
  type        = string
  default     = "us-east-1"
}

variable "use_localstack" {
  description = "Set to true when running against LocalStack emulator"
  type        = bool
  default     = true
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

variable "vpc_cidr" {
  description = "Base CIDR block for the VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "public_subnet_cidrs" {
  description = "CIDR blocks for public subnets (ALB)"
  type        = list(string)
  default     = ["10.0.1.0/24", "10.0.2.0/24"]
}

variable "private_subnet_cidrs" {
  description = "CIDR blocks for private subnets (ECS Tasks & DBs)"
  type        = list(string)
  default     = ["10.0.10.0/24", "10.0.20.0/24"]
}

variable "enable_nat_gateway" {
  description = "Enable NAT Gateway for private subnets"
  type        = bool
  default     = false
}

variable "database_name" {
  description = "Default PostgreSQL database name"
  type        = string
  default     = "docker_training"
}

variable "database_user" {
  description = "Default PostgreSQL username"
  type        = string
  default     = "postgres"
}

variable "ecs_min_capacity" {
  description = "Minimum number of ECS tasks per service"
  type        = number
  default     = 1
}

variable "ecs_max_capacity" {
  description = "Maximum number of ECS tasks per service for auto scaling"
  type        = number
  default     = 6
}
