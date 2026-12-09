import { buildHelloMessage } from './hello.dto';
import { isDeployEnvironment } from './environment';

describe('buildHelloMessage', () => {
  it('defaults to world', () => {
    expect(buildHelloMessage()).toBe('Hello, world!');
    expect(buildHelloMessage('   ')).toBe('Hello, world!');
  });

  it('greets by name', () => {
    expect(buildHelloMessage('Ada')).toBe('Hello, Ada!');
  });
});

describe('isDeployEnvironment', () => {
  it('narrows known environments', () => {
    expect(isDeployEnvironment('staging')).toBe(true);
    expect(isDeployEnvironment('qa')).toBe(false);
  });
});
