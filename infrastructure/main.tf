# -----------------------------------------------------------------------------
# S3 Storage Bucket
# -----------------------------------------------------------------------------
resource "aws_s3_bucket" "app_bucket" {
  bucket        = var.bucket_name
  force_destroy = true

  tags = {
    Environment = var.environment
    ManagedBy   = "Terraform"
    Project     = var.project_name
  }
}

resource "aws_s3_bucket_public_access_block" "public_access" {
  bucket = aws_s3_bucket.app_bucket.id

  block_public_acls       = false
  block_public_policy     = false
  ignore_public_acls      = false
  restrict_public_buckets = false
}

resource "aws_s3_bucket_policy" "public_read" {
  bucket = aws_s3_bucket.app_bucket.id

  depends_on = [aws_s3_bucket_public_access_block.public_access]

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "PublicReadGetObject"
        Effect    = "Allow"
        Principal = "*"
        Action    = "s3:GetObject"
        Resource  = "${aws_s3_bucket.app_bucket.arn}/*"
      }
    ]
  })
}

# -----------------------------------------------------------------------------
# ECR Repositories (Frontend & Backend)
# -----------------------------------------------------------------------------
resource "aws_ecr_repository" "frontend_repo" {
  name                 = "${var.project_name}-frontend"
  image_tag_mutability = "MUTABLE"

  image_scanning_configuration {
    scan_on_push = true
  }

  tags = {
    Environment = var.environment
    ManagedBy   = "Terraform"
    Component   = "frontend"
  }
}

resource "aws_ecr_repository" "backend_repo" {
  name                 = "${var.project_name}-backend"
  image_tag_mutability = "MUTABLE"

  image_scanning_configuration {
    scan_on_push = true
  }

  tags = {
    Environment = var.environment
    ManagedBy   = "Terraform"
    Component   = "backend"
  }
}

# -----------------------------------------------------------------------------
# ECS Configuration (Cluster, Task Definitions, Services)
# -----------------------------------------------------------------------------
locals {
  environments = toset(["dev", "stage", "prod"])
}

resource "aws_ecs_cluster" "app_cluster" {
  name = "${var.project_name}-cluster"

  tags = {
    ManagedBy = "Terraform"
    Project   = var.project_name
  }
}

# Frontend Task Definitions (dev, stage, prod)
resource "aws_ecs_task_definition" "frontend_task" {
  for_each                 = local.environments
  family                   = "frontend-app-task-${each.key}"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "256"
  memory                   = "512"

  container_definitions = jsonencode([
    {
      name      = "frontend-container-${each.key}"
      image     = "localhost:4566/${aws_ecr_repository.frontend_repo.name}:${each.key}"
      essential = true
      portMappings = [
        {
          containerPort = 80
        }
      ]
      environment = [
        {
          name  = "VIRTUAL_HOST"
          value = each.key == "prod" ? "localhost,prod.localhost" : "${each.key}.localhost"
        }
      ]
    }
  ])
}

# Frontend ECS Services
resource "aws_ecs_service" "frontend_service" {
  for_each        = local.environments
  name            = "frontend-service-${each.key}"
  cluster         = aws_ecs_cluster.app_cluster.id
  task_definition = aws_ecs_task_definition.frontend_task[each.key].arn
  desired_count   = 1
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = [aws_subnet.sub1.id, aws_subnet.sub2.id]
    assign_public_ip = true
  }
}

# Backend Task Definitions (dev, stage, prod)
resource "aws_ecs_task_definition" "backend_task" {
  for_each                 = local.environments
  family                   = "backend-app-task-${each.key}"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = "256"
  memory                   = "512"

  container_definitions = jsonencode([
    {
      name      = "backend-container-${each.key}"
      image     = "localhost:4566/${aws_ecr_repository.backend_repo.name}:${each.key}"
      essential = true
      portMappings = [
        {
          containerPort = 3001
        }
      ]
      environment = [
        {
          name  = "PORT"
          value = "3001"
        },
        {
          name  = "VIRTUAL_HOST"
          value = each.key == "prod" ? "api.localhost,api.prod.localhost" : "api.${each.key}.localhost"
        },
        {
          name  = "DB_HOST"
          value = "172.17.0.1"
        },
        {
          name  = "DB_PORT"
          value = "5433"
        },
        {
          name  = "DB_USER"
          value = "postgres"
        },
        {
          name  = "DB_PASSWORD"
          value = "postgres_password"
        },
        {
          name  = "DB_NAME"
          value = "docker_training"
        },
        {
          name  = "REDIS_HOST"
          value = "172.17.0.1"
        },
        {
          name  = "REDIS_PORT"
          value = "6380"
        }
      ]
    }
  ])
}

# Backend ECS Services
resource "aws_ecs_service" "backend_service" {
  for_each        = local.environments
  name            = "backend-service-${each.key}"
  cluster         = aws_ecs_cluster.app_cluster.id
  task_definition = aws_ecs_task_definition.backend_task[each.key].arn
  desired_count   = 1
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = [aws_subnet.sub1.id, aws_subnet.sub2.id]
    assign_public_ip = true
  }
}
