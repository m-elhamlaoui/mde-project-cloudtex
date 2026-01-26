# CloudInfraGen 🏗️

**Transform your cloud infrastructure ideas into real Terraform code**

[![Tests](https://img.shields.io/badge/tests-16%20passing-brightgreen)](https://github.com/m-elhamlaoui/mde-project-cloudtex)
[![Java](https://img.shields.io/badge/Java-17-blue)](https://adoptium.net/)
[![Maven](https://img.shields.io/badge/Maven-3.6+-blue)](https://maven.apache.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-4.9+-blue)](https://www.typescriptlang.org/)
[![Python](https://img.shields.io/badge/Python-3.11+-blue)](https://www.python.org/)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

## 🌟 Overview

CloudInfraGen is a **Model-Driven Engineering (MDE) platform** that automatically generates Terraform infrastructure code from high-level descriptions. Instead of writing complex Terraform HCL manually, describe your infrastructure in **natural language** or **structured JSON**, and CloudInfraGen generates validated EMF models and production-ready Terraform code.

### Key Features

- ✅ **Natural Language Processing**: Describe infrastructure in plain language (French/English)
- ✅ **EMF Metamodel**: Professional-grade Eclipse EMF modeling framework
- ✅ **Automatic Validation**: Enforces cloud best practices and constraints
- ✅ **VS Code Integration**: Modern IDE extension with syntax highlighting and CodeLens
- ✅ **LLM-Powered**: Uses Ollama for intelligent NLP-to-JSON conversion
- ✅ **Multi-Resource Support**: 12+ cloud resource types (VPC, EC2, RDS, S3, etc.)
- ✅ **End-to-End Testing**: 16 automated tests ensuring reliability

### Transformation Pipeline

```
🗣️ Natural Language (.nlp) or JSON
    ↓
🤖 LLM Service (Python/FastAPI) - Optional
    ↓
📋 Structured JSON
    ↓
🏗️ EMF Model (Java/Eclipse EMF)
    ↓
✅ Validation (Ecore Constraints)
    ↓
🔧 Terraform HCL Code
    ↓
🚀 Cloud Deployment
```

## 🏛️ Architecture

CloudInfraGen is built on **three complementary layers**:

### 1. **Java Backend** (`src/main/java/`)
The core engine that handles model generation and Terraform code generation.

- **Eclipse EMF**: Professional modeling framework for metamodel definition
- **Model Generator**: Creates EMF models from JSON input
- **Model Validator**: Enforces Ecore constraints (cardinalities, required fields)
- **Terraform Generator**: Transforms EMF models into Terraform HCL code
- **Technologies**: Java 17, Eclipse EMF 2.25, Jackson 2.15, JUnit 5

### 2. **VS Code Extension** (`vscode-extension/`)
Modern IDE integration providing an intuitive user experience.

- **Language Support**: Syntax highlighting for `.nlp` files
- **CodeLens**: Interactive "Generate Terraform" buttons
- **Autocompletion**: Smart suggestions for resource types and attributes
- **Real-time Validation**: Diagnostics and error detection
- **Java Backend Integration**: Seamless communication with the core engine
- **Technologies**: TypeScript 4.9+, VS Code API

### 3. **LLM Server** (`llm-server/`)
Optional AI service for natural language to JSON conversion.

- **FastAPI Server**: Asynchronous Python web server
- **Ollama Integration**: Uses local LLM models (default: llama3)
- **JSON Generation**: Converts natural language descriptions to structured JSON
- **Validation**: Ensures generated JSON matches CloudInfraGen schema
- **Technologies**: Python 3.11+, FastAPI 0.104, Ollama

## 🚀 Quick Start

### Prerequisites

- **Java 17+** (JDK)
- **Maven 3.6+**
- **Node.js 18+** (for VS Code extension)
- **Python 3.11+** (for LLM server - optional)
- **Ollama** (for LLM server - optional, install from [ollama.ai](https://ollama.ai))

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/m-elhamlaoui/mde-project-cloudtex.git
cd mde-project-cloudtex

# 2. Build the Java backend
mvn clean compile

# 3. Run tests
mvn test

# 4. Install VS Code extension dependencies
cd vscode-extension
npm install
npm run compile

# 5. (Optional) Set up LLM server
cd ../llm-server
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### Running the Components

#### Java Backend (Standalone)
```bash
# Generate from JSON file
mvn exec:java -Dexec.mainClass="generator.JsonFileDemo" \
  -Dexec.args="input.json output.tf"
```

#### VS Code Extension
1. Open the `vscode-extension` folder in VS Code
2. Press `F5` to launch extension development host
3. Create a `.nlp` file and use CodeLens to generate Terraform

#### LLM Server (Optional)
```bash
cd llm-server
# Make sure Ollama is running: ollama serve
python server.py
# Server runs on http://127.0.0.1:8000
```

## 📖 Usage Guide

### Method 1: Natural Language (Recommended)

Create a file `infrastructure.nlp`:

```nlp
Create an AWS infrastructure:

Main VPC with CIDR 10.0.0.0/16 and DNS enabled
Public subnet in us-east-1a for web servers
Private subnet in us-east-1b for applications
Security group allowing HTTP/HTTPS from internet
EC2 instance t3.medium with Amazon Linux 2
RDS MySQL database in multi-AZ
Application load balancer with health checks
S3 bucket for logs with versioning
```

Then use the VS Code extension's CodeLens button to generate Terraform.

### Method 2: Structured JSON

Create a JSON file following the CloudInfraGen schema:

```json
{
  "provider": "AWS",
  "resources": [
    {
      "type": "VPC",
      "name": "main-vpc",
      "cidrBlock": "10.0.0.0/16",
      "enableDnsSupport": true,
      "enableDnsHostnames": true
    },
    {
      "type": "Subnet",
      "name": "public-subnet",
      "cidr": "10.0.1.0/24",
      "typeSubnet": "public",
      "vpc": "main-vpc",
      "availabilityZone": "us-east-1a"
    },
    {
      "type": "SecurityGroup",
      "name": "web-sg",
      "vpc": "main-vpc",
      "inboundRules": ["HTTP:80", "HTTPS:443"],
      "outboundRules": ["All"]
    },
    {
      "type": "ComputeInstance",
      "name": "web-server",
      "os": "linux",
      "subnet": "public-subnet",
      "securityGroups": ["web-sg"]
    },
    {
      "type": "DatabaseInstance",
      "name": "app-db",
      "engine": "mysql",
      "storageSize": 100,
      "subnet": "private-subnet",
      "securityGroups": ["db-sg"],
      "multiAZ": true
    }
  ]
}
```

Generate Terraform:
```bash
mvn exec:java -Dexec.mainClass="generator.JsonFileDemo" \
  -Dexec.args="input.json output.tf"
```

### Method 3: Programmatic API

```java
import generator.*;
import java.util.*;

Map<String, Object> input = new HashMap<>();
input.put("provider", "AWS");

List<Map<String, Object>> resources = new ArrayList<>();
// ... add resources ...

input.put("resources", resources);

ModelGenerator gen = new ModelGenerator();
Infrastructure infra = gen.createModel(input);

ModelValidator validator = new ModelValidator();
validator.validate(infra);

TerraformGenerator tfGen = new TerraformGenerator();
tfGen.generate(infra, "output.tf");
```

## 🏗️ Supported Cloud Resources

### Networking
- **VPC**: Virtual Private Cloud with DNS configuration
- **Subnet**: Public/private subnets with availability zones
- **SecurityGroup**: Inbound/outbound rules
- **RouteTable**: Custom routing tables
- **LoadBalancer**: Application, Network, or Gateway load balancers

### Compute
- **ComputeInstance**: EC2 instances with OS and keypair configuration
- **AutoScalingGroup**: Auto-scaling groups with min/max/desired capacity

### Storage & Databases
- **StorageBucket**: S3 buckets with versioning and encryption
- **Volume**: EBS volumes with encryption and attachment
- **DatabaseInstance**: RDS instances with engine, version, and multi-AZ support

### Monitoring
- **MonitoringService**: CloudWatch integration (partial)

## 🔧 Project Structure

```
mde-project-cloudtex/
├── model/                      # EMF Metamodel (.ecore, .genmodel)
│   └── metamodel.ecore        # Core metamodel definition
├── src/
│   ├── main/java/
│   │   ├── cloudinfragen/      # EMF-generated model classes
│   │   │   ├── impl/          # Implementation classes
│   │   │   └── util/          # Utility classes
│   │   └── generator/         # Core generation logic
│   │       ├── ModelGenerator.java
│   │       ├── ModelValidator.java
│   │       └── TerraformGenerator.java
│   └── test/java/
│       └── generator/         # Test suites
│           ├── ModelGeneratorTest.java
│           └── EndToEndTest.java
├── vscode-extension/          # VS Code extension
│   ├── src/
│   │   ├── extension.ts       # Main extension entry
│   │   ├── javaBackend.ts     # Java integration
│   │   ├── llmClient.ts       # LLM service client
│   │   └── codeLensProvider.ts
│   ├── syntaxes/             # NLP language grammar
│   └── snippets/             # Code snippets
├── llm-server/                # LLM service (optional)
│   ├── server.py             # FastAPI server
│   └── requirements.txt
├── output/                   # Generated Terraform files
├── docs/                     # Documentation and examples
└── pom.xml                   # Maven configuration
```

## 🧪 Testing

Run the test suite:

```bash
# Run all tests
mvn test

# Run specific test class
mvn test -Dtest=EndToEndTest

# Run with verbose output
mvn test -X
```

The test suite includes:
- **Model Generation Tests**: Verify correct EMF model creation
- **Validation Tests**: Ensure constraints are enforced
- **Terraform Generation Tests**: Validate output correctness
- **End-to-End Tests**: Complete workflow validation

## 🔍 Validation Rules

CloudInfraGen enforces strict validation based on the EMF metamodel:

### VPC Constraints
- Must have a CIDR block
- Must contain at least one subnet

### Subnet Constraints
- Must have a CIDR block
- Must have a type (public/private)
- Must belong to a VPC

### ComputeInstance Constraints
- Must have a subnet
- Must have at least one security group

### AutoScalingGroup Constraints
- Must have a template (ComputeInstance)
- Must have at least one subnet
- Must have at least one security group
- minSize ≤ maxSize

### LoadBalancer Constraints
- Must have a type (application/network/gateway)
- Must belong to a VPC
- Must have at least one subnet

### DatabaseInstance Constraints
- Must have an engine
- Must have storageSize ≥ 1

## 🛠️ Development

### Building from Source

```bash
# Compile Java code
mvn clean compile

# Generate EMF model classes (if metamodel changed)
mvn clean generate-sources

# Package as JAR
mvn clean package
```

### VS Code Extension Development

```bash
cd vscode-extension

# Install dependencies
npm install

# Compile TypeScript
npm run compile

# Watch mode (auto-compile on changes)
npm run watch

# Run tests
npm test
```

### LLM Server Development

```bash
cd llm-server

# Activate virtual environment
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run server
python server.py

# Test health endpoint
curl http://127.0.0.1:8000/health
```

## 📊 Technologies & Dependencies

| Component | Technology | Version | Purpose |
|-----------|------------|---------|---------|
| **Backend** | Java | 17 | Core engine |
| **Modeling** | Eclipse EMF | 2.25.0 | Metamodel framework |
| **JSON** | Jackson | 2.15.2 | JSON parsing |
| **Testing** | JUnit 5 | 5.10.0 | Unit tests |
| **Build** | Maven | 3.6+ | Build tool |
| **Extension** | TypeScript | 4.9+ | VS Code extension |
| **LLM Server** | Python | 3.11+ | NLP service |
| **API Framework** | FastAPI | 0.104.1 | REST API |
| **LLM** | Ollama | Latest | Language model |

## 🎯 Use Cases

### For Developers
- **Rapid Prototyping**: Generate infrastructure code in minutes
- **Learning Tool**: Understand Terraform patterns and best practices
- **Code Generation**: Automate repetitive infrastructure definitions

### For DevOps Teams
- **Standardization**: Enforce consistent infrastructure patterns
- **Validation**: Catch configuration errors before deployment
- **Documentation**: Natural language serves as living documentation

### For Organizations
- **Reduced Errors**: Automated validation prevents misconfigurations
- **Faster Onboarding**: New team members can contribute quickly
- **Compliance**: Built-in best practices and validation rules

## 🐛 Troubleshooting

### Java Backend Issues

**Problem**: `ClassNotFoundException` for EMF classes
```bash
# Solution: Regenerate EMF model classes
mvn clean generate-sources compile
```

**Problem**: Validation errors
- Check that all required fields are provided
- Verify resource references (e.g., subnet → VPC) use correct names
- Ensure cardinality constraints are met (e.g., VPC must have ≥1 subnet)

### VS Code Extension Issues

**Problem**: Extension not activating
- Check VS Code version (requires 1.74+)
- Verify TypeScript compilation: `cd vscode-extension && npm run compile`
- Check Developer Console for errors: `Help > Toggle Developer Tools`

**Problem**: Java backend not found
- Configure `cloudinfragen.projectPath` in VS Code settings
- Ensure `pom.xml` exists at the configured path
- Check Java and Maven are in PATH

### LLM Server Issues

**Problem**: Connection refused
- Ensure Ollama is running: `ollama serve`
- Check LLM server is running: `python server.py`
- Verify URL in VS Code settings: `cloudinfragen.llmUrl`

**Problem**: Invalid JSON from LLM
- Check Ollama model is installed: `ollama list`
- Try a different model: `ollama pull llama3`
- Increase timeout: `cloudinfragen.llmTimeoutMs`

## 📝 Examples

See the `docs/examples/` directory for complete examples:
- `example1.json`: Basic VPC with subnet and security group
- `production-infra.json`: Production-ready multi-tier architecture

Generated Terraform examples in `output/`:
- `ecommerce-infrastructure.tf`: Complete e-commerce setup
- `webapp.tf`: Web application infrastructure

## 👥 Team

This project was developed by:

- **Abdelouahed AKABBAB**
- **Wiam YOUSFFI**
- **Nisrine BAKHOUCH**
- **Hiba ALAOUI**
- **Asma AT NASSER**
- **Khadija TAGHRI**

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass: `mvn test`
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- **Eclipse EMF**: Modeling framework
- **Ollama**: Local LLM infrastructure
- **VS Code**: Extension platform
- **Terraform**: Infrastructure as Code tool

## 📚 Additional Resources

- [Eclipse EMF Documentation](https://www.eclipse.org/modeling/emf/)
- [Terraform AWS Provider](https://registry.terraform.io/providers/hashicorp/aws/latest/docs)
- [Ollama Documentation](https://github.com/ollama/ollama)
- [VS Code Extension API](https://code.visualstudio.com/api)

## 🧪 User Testing

CloudInfraGen has been evaluated by external users to objectively assess its advantages. See the user testing documentation:

- **[User Testing Form](docs/USER_TESTING.md)**: Test form for external evaluators
- **[Testing Guide](docs/USER_TESTING_GUIDE.md)**: Guide for organizing user tests
- **[Test Results](docs/USER_TESTING_REPORT.md)**: Summary of test results (to be completed)

The user testing process involves 3 external evaluators testing CloudInfraGen against manual Terraform writing to measure:
- Time savings
- Error reduction
- Learning curve
- Overall satisfaction

---

**Made with ❤️ using Model-Driven Engineering**
