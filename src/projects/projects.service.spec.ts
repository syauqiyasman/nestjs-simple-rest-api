import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ProjectsService } from './projects.service';

describe('ProjectsService', () => {
  let service: ProjectsService;
  const repo = {
    create: jest.fn((data) => data),
    save: jest.fn(async (data) => ({ id: 1, ...data })),
    find: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ProjectsService(repo as any);
  });

  it('creates project owned by current user', async () => {
    const result = await service.create(7, { name: 'API Project' });
    expect(result).toEqual(expect.objectContaining({ ownerId: 7, name: 'API Project' }));
  });

  it('returns project when owner is correct', async () => {
    repo.findOne.mockResolvedValue({ id: 1, ownerId: 7, name: 'API Project' });
    const result = await service.findOne(7, 1);
    expect(result.name).toBe('API Project');
  });

  it('throws not found when project missing', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.findOne(7, 99)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('throws forbidden when project belongs to another user', async () => {
    repo.findOne.mockResolvedValue({ id: 1, ownerId: 99 });
    await expect(service.findOne(7, 1)).rejects.toBeInstanceOf(ForbiddenException);
  });
});
