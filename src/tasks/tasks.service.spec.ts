import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { TasksService } from './tasks.service';

describe('TasksService', () => {
  const repo = {
    create: jest.fn((data) => data),
    save: jest.fn(async (data) => ({ id: 1, ...data })),
    find: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
  };
  const projectsService = { findOne: jest.fn() };
  let service: TasksService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new TasksService(repo as any, projectsService as any);
  });

  it('creates task only after checking project ownership', async () => {
    projectsService.findOne.mockResolvedValue({ id: 10, ownerId: 7 });
    const result = await service.create(7, { title: 'Write docs', projectId: 10 });
    expect(projectsService.findOne).toHaveBeenCalledWith(7, 10);
    expect(result).toEqual(expect.objectContaining({ title: 'Write docs', projectId: 10 }));
  });

  it('returns task when owner is correct', async () => {
    repo.findOne.mockResolvedValue({ id: 1, title: 'Task', project: { ownerId: 7 } });
    const result = await service.findOne(7, 1);
    expect(result.title).toBe('Task');
  });

  it('throws not found when task missing', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.findOne(7, 99)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('throws forbidden when task project belongs to another user', async () => {
    repo.findOne.mockResolvedValue({ id: 1, project: { ownerId: 99 } });
    await expect(service.findOne(7, 1)).rejects.toBeInstanceOf(ForbiddenException);
  });
});
