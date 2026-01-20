package generator;

import cloudinfragen.*;
import java.util.*;

/**
 * Demo application showing CloudInfraGen usage.
 * Creates a complete infrastructure with VPC, subnets, instances, and database.
 */
public class CloudInfraGenDemo {
    
    public static void main(String[] args) {
        try {
            System.out.println("=== CloudInfraGen Demo ===\n");
            
            // Create a comprehensive infrastructure
            Infrastructure infra = createECommerceInfrastructure();
            
            System.out.println("Step 1: Infrastructure model created");
            System.out.println("  Provider: " + infra.getProvider());
            System.out.println("  Total resources: " + infra.getResources().size());
            
            // Validate the model
            ModelValidator validator = new ModelValidator();
            validator.validate(infra);
            System.out.println("Step 2: Model validation passed");
            
            // Save the model
            ModelGenerator generator = new ModelGenerator();
            generator.saveModel(infra, "output/ecommerce-model.xmi");
            System.out.println("Step 3: Model saved to output/ecommerce-model.xmi");
            
            // Generate Terraform
            TerraformGenerator tfGen = new TerraformGenerator();
            tfGen.generate(infra, "output/ecommerce-infrastructure.tf");
            System.out.println("Step 4: Terraform generated to output/ecommerce-infrastructure.tf");
            
            System.out.println("\n=== Generation Complete ===");
            System.out.println("Review the generated files in the output/ directory");
            
        } catch (Exception e) {
            System.err.println("Error: " + e.getMessage());
            e.printStackTrace();
        }
    }
    
    /**
     * Creates a sample e-commerce infrastructure with:
     * - VPC with public and private subnets
     * - Web servers in public subnet
     * - Database in private subnet
     * - Security groups for web and database tiers
     */
    private static Infrastructure createECommerceInfrastructure() {
        Map<String, Object> input = new HashMap<>();
        input.put("provider", "AWS");
        
        List<Map<String, Object>> resources = new ArrayList<>();
        
        // VPC
        Map<String, Object> vpc = new HashMap<>();
        vpc.put("type", "VPC");
        vpc.put("name", "ecommerce-vpc");
        vpc.put("cidrBlock", "10.0.0.0/16");
        vpc.put("tags", Arrays.asList("Environment=Production", "Project=ECommerce"));
        resources.add(vpc);
        
        // Public Subnet
        Map<String, Object> publicSubnet = new HashMap<>();
        publicSubnet.put("type", "Subnet");
        publicSubnet.put("name", "public-subnet-1");
        publicSubnet.put("cidr", "10.0.1.0/24");
        publicSubnet.put("typeSubnet", "public");
        publicSubnet.put("availabilityZone", "us-east-1a");
        publicSubnet.put("vpc", "ecommerce-vpc");
        publicSubnet.put("tags", Arrays.asList("Tier=Public"));
        resources.add(publicSubnet);
        
        // Private Subnet 1
        Map<String, Object> privateSubnet1 = new HashMap<>();
        privateSubnet1.put("type", "Subnet");
        privateSubnet1.put("name", "private-subnet-1");
        privateSubnet1.put("cidr", "10.0.10.0/24");
        privateSubnet1.put("typeSubnet", "private");
        privateSubnet1.put("availabilityZone", "us-east-1a");
        privateSubnet1.put("vpc", "ecommerce-vpc");
        privateSubnet1.put("tags", Arrays.asList("Tier=Private", "AZ=us-east-1a"));
        resources.add(privateSubnet1);
        
        // Private Subnet 2 (Required for Multi-AZ RDS)
        Map<String, Object> privateSubnet2 = new HashMap<>();
        privateSubnet2.put("type", "Subnet");
        privateSubnet2.put("name", "private-subnet-2");
        privateSubnet2.put("cidr", "10.0.11.0/24");
        privateSubnet2.put("typeSubnet", "private");
        privateSubnet2.put("availabilityZone", "us-east-1b");
        privateSubnet2.put("vpc", "ecommerce-vpc");
        privateSubnet2.put("tags", Arrays.asList("Tier=Private", "AZ=us-east-1b"));
        resources.add(privateSubnet2);
        
        // Web Security Group
        Map<String, Object> webSg = new HashMap<>();
        webSg.put("type", "SecurityGroup");
        webSg.put("name", "web-sg");
        webSg.put("vpc", "ecommerce-vpc");
        webSg.put("inboundRules", Arrays.asList("HTTP:80", "HTTPS:443", "SSH:22"));
        webSg.put("outboundRules", Arrays.asList("All:0-65535"));
        resources.add(webSg);
        
        // Database Security Group
        Map<String, Object> dbSg = new HashMap<>();
        dbSg.put("type", "SecurityGroup");
        dbSg.put("name", "db-sg");
        dbSg.put("vpc", "ecommerce-vpc");
        dbSg.put("inboundRules", Arrays.asList("MySQL:3306"));
        dbSg.put("outboundRules", Arrays.asList("All:0-65535"));
        resources.add(dbSg);
        
        // Web Server
        Map<String, Object> webServer = new HashMap<>();
        webServer.put("type", "ComputeInstance");
        webServer.put("name", "web-server-1");
        webServer.put("os", "linux");
        webServer.put("keypair", "prod-key");
        webServer.put("subnet", "public-subnet-1");
        webServer.put("securityGroups", Arrays.asList("web-sg"));
        webServer.put("tags", Arrays.asList("Role=WebServer", "Environment=Production"));
        resources.add(webServer);
        
        // Database Instance
        Map<String, Object> database = new HashMap<>();
        database.put("type", "DatabaseInstance");
        database.put("name", "ecommerce-db");
        database.put("engine", "mysql");
        database.put("version", "8.0.35");
        database.put("storageSize", 100);
        database.put("multiAZ", true);
        database.put("subnet", "private-subnet-1");
        database.put("subnets", Arrays.asList("private-subnet-1", "private-subnet-2")); // Multiple subnets for Multi-AZ
        database.put("securityGroups", Arrays.asList("db-sg"));
        database.put("tags", Arrays.asList("Role=Database", "Environment=Production"));
        resources.add(database);
        
        // Storage Bucket
        Map<String, Object> bucket = new HashMap<>();
        bucket.put("type", "StorageBucket");
        bucket.put("name", "ecommerce-assets-bucket");
        bucket.put("versioning", true);
        bucket.put("publicAccess", false);
        bucket.put("encrypted", true);
        bucket.put("tags", Arrays.asList("Purpose=StaticAssets"));
        resources.add(bucket);
        
        input.put("resources", resources);
        
        ModelGenerator generator = new ModelGenerator();
        return generator.createModel(input);
    }
    
    /**
     * Creates a simple test infrastructure for unit testing
     */
    public static Infrastructure createSimpleInfrastructure() {
        Map<String, Object> input = new HashMap<>();
        input.put("provider", "AWS");
        
        List<Map<String, Object>> resources = new ArrayList<>();
        
        // VPC
        Map<String, Object> vpc = new HashMap<>();
        vpc.put("type", "VPC");
        vpc.put("name", "test-vpc");
        vpc.put("cidrBlock", "10.0.0.0/16");
        resources.add(vpc);
        
        // Subnet
        Map<String, Object> subnet = new HashMap<>();
        subnet.put("type", "Subnet");
        subnet.put("name", "test-subnet");
        subnet.put("cidr", "10.0.1.0/24");
        subnet.put("typeSubnet", "public");
        subnet.put("vpc", "test-vpc");
        resources.add(subnet);
        
        // Security Group
        Map<String, Object> sg = new HashMap<>();
        sg.put("type", "SecurityGroup");
        sg.put("name", "test-sg");
        sg.put("vpc", "test-vpc");
        resources.add(sg);
        
        // Compute Instance
        Map<String, Object> instance = new HashMap<>();
        instance.put("type", "ComputeInstance");
        instance.put("name", "test-instance");
        instance.put("os", "linux");
        instance.put("subnet", "test-subnet");
        instance.put("securityGroups", Arrays.asList("test-sg"));
        resources.add(instance);
        
        input.put("resources", resources);
        
        ModelGenerator generator = new ModelGenerator();
        return generator.createModel(input);
    }
}