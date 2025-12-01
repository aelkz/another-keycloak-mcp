# AKC-MCP Setup Guide

Complete installation, configuration, and usage instructions for Another Keycloak MCP.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Installation](#installation)
3. [Configuration](#configuration)
4. [Running the Server](#running-the-server)
5. [Integration with Claude Desktop](#integration-with-claude-desktop)
6. [Development Setup](#development-setup)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required

- **Node.js**: Version 18 or higher
- **Keycloak Server**: Version 26.4.5 recommended (running locally or remotely)
- **Keycloak Admin Access**: Admin credentials or client credentials

### Recommended

- **Local Keycloak Instance**: Running at `http://0.0.0.0:8082`
  - Default admin credentials: `admin` / `admin`
  - Can be any Keycloak instance accessible via network

---

## Installation

### Option 1: From NPM (When Published)

```bash
npm install -g another-keycloak-mcp
```

### Option 2: From Source

```bash
# Clone the repository
git clone <repository-url>
cd another-keycloak-mcp

# Install dependencies
npm install

# Build the project
npm run build
```

### Option 3: Using Smithery

```bash
npx @smithery/cli install another-keycloak-mcp
```

---

## Configuration

### Environment Variables

Create a `.env` file in your project root or set environment variables:

```bash
# Keycloak Server Configuration
# IMPORTANT: Use localhost or 127.0.0.1, not 0.0.0.0
# For legacy Keycloak (<17): http://localhost:8082/auth
# For modern Keycloak (>=17): http://localhost:8082
KEYCLOAK_URL=http://localhost:8082/auth
KEYCLOAK_REALM=my-realm

# Authentication Method 1 (Recommended): Client Credentials
# Create a dedicated OIDC client with Service Accounts enabled
# and assign realm-management roles to the service account
KEYCLOAK_CLIENT_ID=sso-admin-mcp
KEYCLOAK_CLIENT_SECRET=test12345

# Authentication Method 2 (Alternative): Admin User Credentials
# Note: May not work if password grant type is disabled
# KEYCLOAK_ADMIN_USERNAME=admin
# KEYCLOAK_ADMIN_PASSWORD=admin

# Operation Mode: development | production
OPERATION_MODE=development

# Read-Only Mode: true | false
READ_ONLY_MODE=false

# Transport: stdio | http
TRANSPORT=stdio

# HTTP Transport Settings (only used when TRANSPORT=http)
HTTP_PORT=3000
HTTP_HOST=0.0.0.0

# Logging: error | warn | info | debug
LOG_LEVEL=info
```

### Configuration File

Copy the example configuration:

```bash
cp .env.example .env
# Edit .env with your settings
```

### Configuration Options Explained

#### Keycloak Connection

- **KEYCLOAK_URL**: Full URL to your Keycloak server (default: `http://0.0.0.0:8082`)
- **KEYCLOAK_REALM**: Realm to connect to (default: `master`)

#### Authentication Methods

**Option A: Admin Username/Password**
```bash
KEYCLOAK_ADMIN_USERNAME=admin
KEYCLOAK_ADMIN_PASSWORD=admin
```

**Option B: Client Credentials**
```bash
KEYCLOAK_CLIENT_ID=your-client-id
KEYCLOAK_CLIENT_SECRET=your-client-secret
```

#### Operation Modes

**Development Mode** (default)
- Write operations allowed with warnings
- Full error stack traces
- Verbose logging available

**Production Mode**
- Additional confirmations for write operations
- Extra warnings for destructive operations
- Sanitized error messages

```bash
OPERATION_MODE=production
```

#### Read-Only Mode

When enabled, all write operations (create, update, delete) are blocked:

```bash
READ_ONLY_MODE=true
```

Ideal for:
- Auditing and inspection
- Production environments where changes should be prevented
- Safe exploration of Keycloak data

#### Transport Options

**Stdio** (default) - For MCP integration:
```bash
TRANSPORT=stdio
```

**HTTP** - For direct API access:
```bash
TRANSPORT=http
HTTP_PORT=3000
HTTP_HOST=0.0.0.0
```

---

## Running the Server

### From NPM Package

```bash
akc-mcp
```

### From Source

```bash
# Build first
npm run build

# Run
node dist/index.js
```

### Development Mode

```bash
# Watch for changes and rebuild
npm run dev
```

### Type Checking

```bash
npm run type-check
```

### Linting

```bash
npm run lint
npm run lint:fix
```

---

## Integration with Claude Desktop

### Configuration

Add to your `claude_desktop_config.json`:

**Location:**
- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
- **Linux**: `~/.config/Claude/claude_desktop_config.json`

### Development Setup

```json
{
  "mcpServers": {
    "keycloak": {
      "command": "node",
      "args": ["/absolute/path/to/another-keycloak-mcp/dist/index.js"],
      "env": {
        "KEYCLOAK_URL": "http://0.0.0.0:8082",
        "KEYCLOAK_REALM": "master",
        "KEYCLOAK_ADMIN_USERNAME": "admin",
        "KEYCLOAK_ADMIN_PASSWORD": "admin",
        "OPERATION_MODE": "development",
        "READ_ONLY_MODE": "false",
        "LOG_LEVEL": "debug"
      }
    }
  }
}
```

### NPM Package (When Published)

```json
{
  "mcpServers": {
    "keycloak": {
      "command": "npx",
      "args": ["-y", "another-keycloak-mcp"],
      "env": {
        "KEYCLOAK_URL": "http://0.0.0.0:8082",
        "KEYCLOAK_REALM": "master",
        "KEYCLOAK_ADMIN_USERNAME": "admin",
        "KEYCLOAK_ADMIN_PASSWORD": "admin"
      }
    }
  }
}
```

### Production with Read-Only

```json
{
  "mcpServers": {
    "keycloak-prod": {
      "command": "npx",
      "args": ["-y", "another-keycloak-mcp"],
      "env": {
        "KEYCLOAK_URL": "https://keycloak.example.com",
        "KEYCLOAK_REALM": "production",
        "KEYCLOAK_ADMIN_USERNAME": "readonly-user",
        "KEYCLOAK_ADMIN_PASSWORD": "secure-password",
        "OPERATION_MODE": "production",
        "READ_ONLY_MODE": "true",
        "LOG_LEVEL": "warn"
      }
    }
  }
}
```

### Multiple Instances

You can configure multiple Keycloak instances:

```json
{
  "mcpServers": {
    "keycloak-dev": {
      "command": "npx",
      "args": ["-y", "another-keycloak-mcp"],
      "env": {
        "KEYCLOAK_URL": "http://0.0.0.0:8082",
        "KEYCLOAK_REALM": "master",
        "KEYCLOAK_ADMIN_USERNAME": "admin",
        "KEYCLOAK_ADMIN_PASSWORD": "admin",
        "OPERATION_MODE": "development"
      }
    },
    "keycloak-staging": {
      "command": "npx",
      "args": ["-y", "another-keycloak-mcp"],
      "env": {
        "KEYCLOAK_URL": "https://keycloak-staging.example.com",
        "KEYCLOAK_REALM": "staging",
        "KEYCLOAK_ADMIN_USERNAME": "admin",
        "KEYCLOAK_ADMIN_PASSWORD": "staging-password",
        "OPERATION_MODE": "production",
        "READ_ONLY_MODE": "true"
      }
    }
  }
}
```

---

## Development Setup

### Clone and Install

```bash
git clone <repository-url>
cd another-keycloak-mcp
npm install
```

### Project Structure

```
another-keycloak-mcp/
├── src/
│   ├── common/            # Constants, server setup
│   ├── config/            # Configuration management
│   ├── schemas/           # Zod validation schemas
│   ├── services/          # Keycloak client wrapper
│   ├── tools/             # MCP tool implementations
│   │   ├── user-tools.ts
│   │   ├── group-tools.ts
│   │   ├── realm-operations.ts
│   │   ├── realm-tools.ts
│   │   ├── authentication-tools.ts
│   │   └── client-scope-tools.ts
│   ├── types/             # TypeScript definitions
│   ├── utils/             # Logger, safety checks
│   └── index.ts           # Main entry point
├── tests/                 # Test suites
├── examples/              # Example configurations
└── dist/                  # Compiled output
```

### Development Workflow

1. **Make changes** in `src/`
2. **Build**: `npm run build`
3. **Type check**: `npm run type-check`
4. **Lint**: `npm run lint:fix`
5. **Test**: `npm test`

### Running Tests

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

### Building

```bash
# Clean build
npm run clean && npm run build

# Development build with watch
npm run dev
```

---

## Troubleshooting

### Connection Issues

**Problem**: Cannot connect to Keycloak

**Solutions**:
1. Verify Keycloak is running:
   ```bash
   curl http://0.0.0.0:8082
   ```

2. Check firewall settings

3. Verify URL in configuration:
   ```bash
   echo $KEYCLOAK_URL
   ```

4. Test admin credentials:
   ```bash
   curl -X POST http://0.0.0.0:8082/realms/master/protocol/openid-connect/token \
     -H "Content-Type: application/x-www-form-urlencoded" \
     -d "username=admin" \
     -d "password=admin" \
     -d "grant_type=password" \
     -d "client_id=admin-cli"
   ```

### Authentication Failures

**Problem**: Failed to authenticate with Keycloak

**Solutions**:
1. Verify credentials in `.env`
2. Ensure realm exists
3. Check admin-cli client is enabled
4. Verify admin user has proper permissions

### Version Mismatch

**Problem**: Warning about Keycloak version mismatch

**Solution**: This server is tested with Keycloak 26.4.5. While other versions may work, some features might behave differently. Consider using the recommended version for best compatibility.

### Read-Only Mode Issues

**Problem**: Operations failing in read-only mode

**Solution**: This is expected behavior. Set `READ_ONLY_MODE=false` to enable write operations.

### Type Errors During Build

**Problem**: TypeScript compilation errors

**Solutions**:
1. Clean and rebuild:
   ```bash
   npm run clean && npm install && npm run build
   ```

2. Check Node.js version:
   ```bash
   node --version  # Should be 18+
   ```

3. Update dependencies:
   ```bash
   npm update
   ```

### MCP Integration Issues

**Problem**: Claude Desktop not detecting the server

**Solutions**:
1. Verify `claude_desktop_config.json` location
2. Check JSON syntax validity
3. Ensure absolute paths in `command` or `args`
4. Restart Claude Desktop after configuration changes
5. Check Claude Desktop logs

### Logging and Debugging

**Enable debug logging**:
```bash
LOG_LEVEL=debug
```

**Check server output**:
- Logs appear in stderr
- Look for connection confirmations
- Verify realm detection

**Common log messages**:
- ✅ `Successfully authenticated with Keycloak`
- ✅ `Connected to Keycloak version: X.X.X`
- ⚠️ `Version mismatch: This server is tested with...`
- ❌ `Failed to authenticate with Keycloak`
- ❌ `Failed to connect to Keycloak server`

---

## Security Considerations

### Credentials Management

- **Never commit** `.env` files to version control
- Use **environment variables** in production
- Rotate credentials regularly
- Use **client credentials** for service accounts

### Read-Only Mode

- Enable `READ_ONLY_MODE=true` for:
  - Production auditing
  - Untrusted environments
  - Learning/exploration

### Network Security

- Use HTTPS in production (`KEYCLOAK_URL=https://...`)
- Limit network access to Keycloak server
- Use VPNs or private networks for sensitive environments

### Logging

- Be cautious with `LOG_LEVEL=debug` in production (may log sensitive data)
- Use `LOG_LEVEL=warn` or `LOG_LEVEL=error` in production
- Regularly review logs for security events

---

## Support

For issues, questions, or feature requests:
- Open an issue on GitHub
- Check existing documentation
- Review CHANGELOG.md for recent changes

---

## Next Steps

After setup:
1. See [README.md](README.md) for available tools
2. Review [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines
3. Check [CHANGELOG.md](CHANGELOG.md) for version history
4. Explore example configurations in `examples/`
