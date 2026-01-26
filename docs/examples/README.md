# Infrastructure Examples

This directory contains example cloud infrastructure definitions for testing CloudInfraGen.

## Files

- **example1.json**: Simple infrastructure with VPC, subnet, web server, database, and S3 bucket
- **example1.tf**: Corresponding generated Terraform code
- **production-infra.json**: Production-ready infrastructure with high availability

## Usage

### Method 1: Using JsonFileDemo (Recommended)

1. Use an example JSON file (e.g., `docs/examples/example1.json`)
2. Run:
   ```bash
   mvn exec:java -Dexec.mainClass="generator.JsonFileDemo" \
     -Dexec.args="docs/examples/example1.json output/example1.tf"
   ```
3. The Terraform file will be generated in `output/example1.tf`

### Method 2: Create a JUnit Test

```java
@Test
public void testProductionInfra() throws Exception {
    ObjectMapper mapper = new ObjectMapper();
    Map<String, Object> inputJson = mapper.readValue(
        new File("docs/examples/production-infra.json"),
        Map.class
    );
    
    ModelGenerator modelGen = new ModelGenerator();
    Infrastructure infra = modelGen.createModel(inputJson);
    
    ModelValidator validator = new ModelValidator();
    validator.validate(infra);
    
    TerraformGenerator tfGen = new TerraformGenerator();
    tfGen.generate(infra, "output/production.tf");
}
```

### Method 3: Using VS Code Extension

1. Create a `.nlp` file with your infrastructure description
2. Use the VS Code extension CodeLens button to generate Terraform automatically
3. The extension calls the LLM server to convert NLP to JSON, then generates Terraform

## JSON Structure

Each example JSON follows this structure:

```json
{
  "provider": "AWS",
  "resources": [
    {
      "type": "ResourceType",
      "name": "resource-name",
      // Type-specific properties
    }
  ]
}
```

## Supported Resource Types

- **VPC**: Virtual Private Cloud
- **Subnet**: Public/private subnets
- **SecurityGroup**: Security groups with inbound/outbound rules
- **ComputeInstance**: EC2 instances
- **AutoScalingGroup**: Auto-scaling groups
- **LoadBalancer**: Application/Network/Gateway load balancers
- **DatabaseInstance**: RDS databases
- **StorageBucket**: S3 buckets
- **Volume**: EBS volumes
- **RouteTable**: Route tables

## Validation

Before using the generated Terraform code:

1. **Check syntax**: `terraform fmt`
2. **Validate code**: `terraform validate`
3. **Plan infrastructure**: `terraform plan`
4. **Apply carefully**: `terraform apply`

**⚠️ Warning:** These examples are for demonstration purposes. Adapt them to your needs before using in production.

## Example: Basic Web Application

See `example1.json` for a complete example including:
- VPC with public subnet
- Security group for web access
- EC2 instance
- RDS database
- S3 bucket for static assets

## Example: Production Infrastructure

See `production-infra.json` for a production-ready setup with:
- Multi-AZ deployment
- Load balancer
- Auto-scaling groups
- Database with backup
- Monitoring and logging