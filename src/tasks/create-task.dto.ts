import { IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { TaskStatus } from './task.entity';

export class CreateTaskDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsInt()
  projectId: number;

  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;
}
