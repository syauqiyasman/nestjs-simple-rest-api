import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ProjectsService } from '../projects/projects.service';
import { Repository } from 'typeorm';
import { CreateTaskDto } from './create-task.dto';
import { Task } from './task.entity';
import { UpdateTaskDto } from './update-task.dto';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly tasksRepo: Repository<Task>,
    private readonly projectsService: ProjectsService,
  ) {}

  async create(ownerId: number, dto: CreateTaskDto) {
    await this.projectsService.findOne(ownerId, dto.projectId);
    const task = this.tasksRepo.create(dto);
    return this.tasksRepo.save(task);
  }

  findAll(ownerId: number) {
    return this.tasksRepo.find({
      where: { project: { ownerId } },
      relations: { project: true },
    });
  }

  async findOne(ownerId: number, id: number) {
    const task = await this.tasksRepo.findOne({ where: { id }, relations: { project: true } });
    if (!task) throw new NotFoundException('Task not found');
    if (task.project.ownerId !== ownerId) throw new ForbiddenException('You do not own this task');
    return task;
  }

  async update(ownerId: number, id: number, dto: UpdateTaskDto) {
    const task = await this.findOne(ownerId, id);
    if (dto.projectId) await this.projectsService.findOne(ownerId, dto.projectId);
    Object.assign(task, dto);
    return this.tasksRepo.save(task);
  }

  async remove(ownerId: number, id: number) {
    const task = await this.findOne(ownerId, id);
    await this.tasksRepo.remove(task);
    return { message: 'Task deleted' };
  }
}
