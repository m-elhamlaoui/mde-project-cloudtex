# CloudInfraGen VS Code Extension

**Modern IDE integration that transforms your infrastructure ideas into Terraform code**

[![VS Code](https://img.shields.io/badge/VS%20Code-1.74.0+-green?style=flat-square)](https://code.visualstudio.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-4.9+-blue?style=flat-square)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

## Overview

The CloudInfraGen VS Code extension provides a seamless interface for generating cloud infrastructure code from natural language descriptions or structured JSON. It integrates with the Java backend and optional LLM server to provide a complete MDE (Model-Driven Engineering) experience.

### Key Features

- **🧠 Intelligent Editor**: Syntax highlighting, autocompletion, and real-time validation for `.nlp` files
- **⚡ CodeLens Integration**: Interactive "Generate Terraform" button directly in the editor
- **🔍 Real-time Diagnostics**: Validation with contextual suggestions
- **📚 Code Snippets**: Predefined templates for common architectures
- **🔗 Java Backend Integration**: Seamless communication with the core generation engine
- **🤖 LLM Support**: Optional integration with Ollama for NLP-to-JSON conversion

## Architecture

### Component Structure

```
vscode-extension/
├── src/
│   ├── extension.ts          # Main extension entry point
│   ├── javaBackend.ts         # Java backend integration
│   ├── codeLensProvider.ts    # CodeLens button provider
│   ├── statusBar.ts           # Status bar manager
│   ├── llmClient.ts           # LLM service client
│   ├── jsonValidator.ts       # JSON structure validation
│   ├── nlpParser.ts           # NLP parsing utilities
│   └── validator.ts           # Document validation
├── syntaxes/
│   └── nlp.tmLanguage.json    # TextMate grammar for NLP
├── snippets/
│   └── nlp.json               # Code snippets
└── examples/
    ├── exemple.nlp            # Example NLP file
    └── exemple.json            # Example JSON file
```

### Core Components

#### `extension.ts` - Main Entry Point

Registers all providers and commands:

- Language provider for `.nlp` files
- CodeLens provider for interactive buttons
- Completion provider for autocompletion
- Diagnostic provider for validation
- Commands: `cloudinfragen.generate`, `cloudinfragen.generateFromNLP`, `cloudinfragen.showOutput`

#### `javaBackend.ts` - Java Integration

Manages communication with the Java backend:

- Resolves project path automatically
- Executes Maven commands
- Compiles Java project if needed
- Calls generation classes
- Parses output and errors

#### `codeLensProvider.ts` - Interactive Buttons

Provides CodeLens buttons in `.nlp` files:

- "Generate Terraform" button at the top of NLP files
- Triggers generation workflow on click

#### `statusBar.ts` - Status Feedback

Shows real-time status in VS Code status bar:

- Ready state
- Generating state
- Success with resource count
- Error messages

#### `llmClient.ts` - LLM Service Client

Communicates with the optional LLM server:

- Sends NLP text to `/generate-json` endpoint
- Handles timeouts and errors
- Validates responses

#### `jsonValidator.ts` - JSON Validation

Validates JSON structure before sending to Java backend:

- Checks required fields (provider, resources)
- Validates resource structure
- Normalizes data format

## Installation

### From Source

```bash
# 1. Clone the repository
git clone https://github.com/m-elhamlaoui/mde-project-cloudtex.git
cd mde-project-cloudtex/vscode-extension

# 2. Install dependencies
npm install

# 3. Compile TypeScript
npm run compile

# 4. Press F5 in VS Code to launch extension development host
```

### Configuration

Add to VS Code `settings.json`:

```json
{
  "cloudinfragen.javaPath": "java",
  "cloudinfragen.mavenPath": "mvn",
  "cloudinfragen.projectPath": "${workspaceFolder}/..",
  "cloudinfragen.enableDebugLogging": false,
  "cloudinfragen.llmUrl": "http://127.0.0.1:8000",
  "cloudinfragen.llmTimeoutMs": 15000
}
```

## Usage

### Method 1: Natural Language (NLP)

1. Create a file `infrastructure.nlp`
2. Write your infrastructure description in natural language
3. Click the "Generate Terraform" CodeLens button
4. The extension will:
   - Call LLM server to convert NLP to JSON (if LLM server is running)
   - Validate the JSON structure
   - Call Java backend to generate Terraform
   - Show the result in a notification

### Method 2: Structured JSON

1. Create a JSON file with infrastructure definition
2. Use Command Palette: `CloudInfraGen: Generate Infrastructure from JSON`
3. Paste or select your JSON
4. Select output directory
5. Terraform will be generated

### Example NLP File

```nlp
Create AWS infrastructure:

Main VPC with CIDR 10.0.0.0/16 and DNS enabled
Public subnet in us-east-1a for web servers
Security group allowing HTTP/HTTPS from internet
EC2 instance t3.medium with Amazon Linux 2
RDS MySQL database in multi-AZ
S3 bucket for logs with versioning
```

## Language Support

### NLP File Format

The extension recognizes `.nlp` files and provides:

- **Syntax Highlighting**: Resource types, keywords, and attributes
- **Autocompletion**: Suggestions for resource types and properties
- **Validation**: Real-time diagnostics for common issues
- **Snippets**: Quick templates for common architectures

### Supported Resource Types

- VPC, Subnet, SecurityGroup
- ComputeInstance, AutoScalingGroup
- LoadBalancer, RouteTable
- DatabaseInstance, StorageBucket, Volume

### Keywords

- `create`, `add`, `deploy`, `configure`
- `with`, `in`, `on`, `for`
- `allow`, `enable`, `disable`

## Commands

### `cloudinfragen.generate`

Generate infrastructure from JSON input via command palette.

### `cloudinfragen.generateFromNLP`

Generate infrastructure from `.nlp` file. Can be triggered via:
- CodeLens button
- Command palette
- Programmatically

### `cloudinfragen.showOutput`

Show the CloudInfraGen output channel with detailed logs.

## Development

### Building

```bash
npm run compile      # Compile TypeScript
npm run watch        # Watch mode for development
npm test             # Run tests
```

### Testing

```bash
# Run unit tests
npm test

# Run extension tests
npm run test:unit
```

### Debugging

1. Open `vscode-extension` folder in VS Code
2. Press `F5` to launch extension development host
3. Set breakpoints in TypeScript files
4. Use Developer Tools: `Help > Toggle Developer Tools`

## Troubleshooting

### Extension Not Activating

- Check VS Code version (requires 1.74+)
- Verify TypeScript compilation: `npm run compile`
- Check Developer Console for errors

### Java Backend Not Found

- Configure `cloudinfragen.projectPath` in settings
- Ensure `pom.xml` exists at the configured path
- Verify Java and Maven are in PATH

### LLM Server Connection Issues

- Ensure LLM server is running: `python server.py` (in `llm-server/`)
- Check `cloudinfragen.llmUrl` setting
- Verify Ollama is running if using LLM server
- Increase timeout: `cloudinfragen.llmTimeoutMs`

### Generation Errors

- Check output channel: `CloudInfraGen: Show Output Channel`
- Verify JSON structure is valid
- Ensure all required fields are present
- Check Java backend logs

## Features in Detail

### Syntax Highlighting

The `nlp.tmLanguage.json` file defines syntax rules for:
- Resource types (VPC, EC2, RDS, etc.)
- Keywords (create, deploy, configure)
- Attributes (name, cidr, region)
- Comments (# and //)

### Autocompletion

Provides suggestions for:
- Resource types
- Cloud providers (AWS, Azure, GCP)
- Attributes and properties
- Common keywords

### Code Snippets

Predefined snippets for:
- Basic VPC setup
- Web application infrastructure
- Database setup
- Load balancer configuration

### Real-time Validation

Checks for:
- Invalid resource references
- Missing required attributes
- Syntax errors
- Best practice violations

## Integration Points

### Java Backend

- Automatically finds project path
- Compiles if needed
- Executes `JsonFileDemo` or similar classes
- Parses output and errors

### LLM Server (Optional)

- Calls `/generate-json` endpoint
- Sends NLP text
- Receives structured JSON
- Validates response

## Best Practices

1. **Use NLP for prototyping**: Fast iteration with natural language
2. **Use JSON for production**: More precise and version-controllable
3. **Validate before generating**: Check JSON structure
4. **Review generated Terraform**: Always review before applying
5. **Use snippets**: Speed up common patterns

## Team

This extension was developed as part of the CloudInfraGen project by:
- Abdelouahed AKABBAB
- Wiam YOUSFFI
- Nisrine BAKHOUCH
- Hiba ALAOUI
- Asma AT NASSER
- Khadija TAGHRI

---

**Transform VS Code into a specialized cloud infrastructure IDE!** 🚀
