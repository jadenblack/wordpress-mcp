# WordPress MCP Server Tests

This directory contains tests for the WordPress MCP Server. The tests are organized by module and use Jest as the testing framework.

## Testing Approach

The WordPress MCP Server uses a comprehensive testing approach that includes:

- **Unit Tests**: Test individual components in isolation
- **Integration Tests**: Test the interaction between components
- **End-to-End Tests**: Test complete workflows

### Test Organization

Tests are organized by module, following the same structure as the source code:

- `wordpress/`: Tests for the WordPress API client
  - `auth.test.js`: Tests for the authentication module
  - `client.test.js`: Tests for the base REST client
  - `index.test.js`: Tests for the main WordPress client
- `sites/`: Tests for the site management functionality
  - `storage.test.js`: Tests for the site storage module
  - `index.test.js`: Tests for the site manager
- `tools/`: Tests for the MCP tools
  - `site-tools.test.js`: Tests for the site management tools

### Test Fixtures

Test fixtures and mocks are defined in the `jest.setup.js` file, which is executed before each test file. This file includes:

- Mock for `fetch` to simulate HTTP requests
- Helper functions for creating mock responses
- Helper functions for creating mock WordPress sites, users, and site info

## Running Tests

### Prerequisites

- Node.js 16 or higher
- npm or yarn

### Installing Dependencies

```bash
# Install dependencies
npm install
```

### Running All Tests

```bash
# Run all tests
npm test
```

### Running Tests with Coverage

```bash
# Run tests with coverage
npm run test:coverage
```

### Running Tests in Watch Mode

```bash
# Run tests in watch mode
npm run test:watch
```

### Running Specific Tests

```bash
# Run tests for a specific file
npm test -- wordpress/auth.test.js

# Run tests matching a pattern
npm test -- -t "WordPress Authentication Module"
```

## Test Configuration

The Jest configuration is defined in `jest.config.js` in the project root. Key configuration options include:

- **collectCoverage**: Whether to collect coverage information
- **collectCoverageFrom**: Files to include in coverage
- **coverageDirectory**: Directory for coverage reports
- **testMatch**: Patterns to match test files
- **setupFiles**: Files to run before tests

## Writing Tests

### Test Structure

Tests follow the Arrange-Act-Assert (AAA) pattern:

```javascript
it('should do something', () => {
  // Arrange
  const input = 'test';
  
  // Act
  const result = doSomething(input);
  
  // Assert
  expect(result).toBe('expected result');
});
```

### Mocking

Jest's mocking capabilities are used extensively to isolate components for testing:

```javascript
// Mock a module
jest.mock('./module.js', () => ({
  function1: jest.fn().mockReturnValue('mocked result'),
  function2: jest.fn().mockImplementation(() => 'mocked implementation')
}));

// Mock a function
const mockFn = jest.fn().mockReturnValue('mocked result');

// Spy on a method
jest.spyOn(object, 'method').mockImplementation(() => 'mocked implementation');
```

### Async Tests

Async tests use Jest's async/await support:

```javascript
it('should do something asynchronously', async () => {
  // Arrange
  const input = 'test';
  
  // Act
  const result = await doSomethingAsync(input);
  
  // Assert
  expect(result).toBe('expected result');
});
```

## Coverage Goals

The project aims for >80% code coverage, with a focus on:

- Core server functionality
- Transport layer
- WordPress API client
- Tool implementations

## Continuous Integration

Tests are run automatically on each commit and pull request using GitHub Actions. The CI pipeline includes:

- Running all tests
- Generating coverage reports
- Linting the code
