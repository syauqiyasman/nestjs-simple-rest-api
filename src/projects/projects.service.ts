import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateProjectDto } from './create-project.dto';
import { Project } from './project.entity';
import { UpdateProjectDto } from './update-project.dto';

@Injectable()
export class ProjectsService {
  constructor(@InjectRepository(Project) private readonly projectsRepo: Repository<Project>) {}

  create(ownerId: number, dto: CreateProjectDto) {
    const project = this.projectsRepo.create({ ...dto, ownerId });
    return this.projectsRepo.save(project);
  }

  findAll(ownerId: number) {
    return this.projectsRepo.find({ where: { ownerId }, relations: { tasks: true } });
  }

  async findOne(ownerId: number, id: number) {
    const project = await this.projectsRepo.findOne({ where: { id }, relations: { tasks: true } });
    if (!project) throw new NotFoundException('Project not found');
    if (project.ownerId !== ownerId) throw new ForbiddenException('You do not own this project');
    return project;
  }

  async update(ownerId: number, id: number, dto: UpdateProjectDto) {
    const project = await this.findOne(ownerId, id);
    Object.assign(project, dto);
    return this.projectsRepo.save(project);
  }

  async remove(ownerId: number, id: number) {
    const project = await this.findOne(ownerId, id);
    await this.projectsRepo.remove(project);
    return { message: 'Project deleted' };
  }
}
