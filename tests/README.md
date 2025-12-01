# Tests

This directory contains the test suite for AKC-MCP.

## Structure

```
tests/
├── unit/           # Unit tests for individual modules
│   ├── config.test.ts
│   ├── safety.test.ts
│   └── ...
└── integration/    # Integration tests with Keycloak
    └── (to be added)
```

## Running Tests

### All Tests
```bash
npm test
```

### Watch Mode
```bash
npm run test:watch
```

### Coverage
```bash
npm run test:coverage
```

## Writing Tests

### Unit Tests

Unit tests should:
- Test individual functions in isolation
- Mock external dependencies (Keycloak client, etc.)
- Be fast and deterministic
- Focus on business logic

Example:
```typescript
import { describe, it, expect } from 'vitest';

describe('MyModule', () => {
  it('should do something', () => {
    // Arrange
    const input = 'test';

    // Act
    const result = myFunction(input);

    // Assert
    expect(result).toBe('expected');
  });
});
```

### Integration Tests

Integration tests should:
- Test complete workflows
- Use a real Keycloak instance (via Testcontainers)
- Test actual MCP tool calls
- Verify error handling

## Test Coverage Goals

- **Unit Tests**: 80%+ coverage
- **Integration Tests**: Cover all critical paths
- **Safety Features**: 100% coverage

## Mocking

### Keycloak Client

```typescript
import { vi } from 'vitest';

const mockKeycloakClient = {
  users: {
    find: vi.fn().mockResolvedValue([]),
    create: vi.fn().mockResolvedValue({ id: 'test-id' }),
  },
};
```

### Configuration

```typescript
const testConfig: ServerConfig = {
  keycloak: {
    url: 'http://localhost:8080',
    realm: 'test',
    adminUsername: 'admin',
    adminPassword: 'admin',
  },
  operationMode: 'development',
  readOnlyMode: false,
  transport: 'stdio',
  logging: { level: 'info' },
};
```

## Future Improvements

- [ ] Add integration tests with Testcontainers
- [ ] Add end-to-end MCP protocol tests
- [ ] Add performance benchmarks
- [ ] Add load testing for concurrent operations
- [ ] Add mutation testing
