# -----------------------------------------------------------------------------
# ECS Service Auto Scaling (Target Tracking on CPU Utilization 70%)
# -----------------------------------------------------------------------------
resource "aws_appautoscaling_target" "backend" {
  for_each           = local.environments
  max_capacity       = var.ecs_max_capacity
  min_capacity       = var.ecs_min_capacity
  resource_id        = "service/${aws_ecs_cluster.app_cluster.name}/${aws_ecs_service.backend_service[each.key].name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "backend_cpu" {
  for_each           = local.environments
  name               = "${var.project_name}-backend-cpu-scaling-${each.key}"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.backend[each.key].resource_id
  scalable_dimension = aws_appautoscaling_target.backend[each.key].scalable_dimension
  service_namespace  = aws_appautoscaling_target.backend[each.key].service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value       = 70.0
    scale_in_cooldown  = 300
    scale_out_cooldown = 60
  }
}

resource "aws_appautoscaling_target" "frontend" {
  for_each           = local.environments
  max_capacity       = var.ecs_max_capacity
  min_capacity       = var.ecs_min_capacity
  resource_id        = "service/${aws_ecs_cluster.app_cluster.name}/${aws_ecs_service.frontend_service[each.key].name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "frontend_cpu" {
  for_each           = local.environments
  name               = "${var.project_name}-frontend-cpu-scaling-${each.key}"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.frontend[each.key].resource_id
  scalable_dimension = aws_appautoscaling_target.frontend[each.key].scalable_dimension
  service_namespace  = aws_appautoscaling_target.frontend[each.key].service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value       = 70.0
    scale_in_cooldown  = 300
    scale_out_cooldown = 60
  }
}
