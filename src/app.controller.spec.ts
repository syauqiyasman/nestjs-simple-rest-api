import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

describe('App smoke test', () => {
  it('should run tests', () => {
    expect(true).toBe(true);
  });

  it('should include static UI file', () => {
    const indexPath = join(process.cwd(), 'public', 'index.html');
    expect(existsSync(indexPath)).toBe(true);
    expect(readFileSync(indexPath, 'utf8')).toContain('Project Task App');
  });
});
