package generator;

import cloudinfragen.*;
import org.junit.jupiter.api.Test;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;
import com.fasterxml.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.*;

/**
 * End-to-end test for CloudInfraGen workflow.
 */
public class EndToEndTest {

    @Test
    public void testEndToEndInfraGeneration() throws Exception {
        // Step 1: Create infrastructure model
        Infrastructure infra = createSimpleInfrastructure();
        
        // Verify model structure
        assertNotNull(infra);
        assertEquals("AWS", infra.getProvider());
        assertEquals(3, infra.getResources().size()); // VPC, SG, DB (subnet is in VPC)
        
        // Step 2: Validate model
        ModelValidator validator = new ModelValidator();
        validator.validate(infra); // Should not throw
        
        // Step 3: Generate Terraform
        TerraformGenerator tfGen = new TerraformGenerator();
        String tfFile = "output/e2e-test.tf";
        tfGen.generate(infra, tfFile);
        
        // Step 4: Verify Terraform file
        assertTrue(Files.exists(Paths.get(tfFile)));
        String terraform = Files.readString(Paths.get(tfFile));
        assertFalse(terraform.isEmpty());
        assertTrue(terraform.contains("aws_vpc"));
        assertTrue(terraform.contains("aws_db_instance"));
    }
    
    @Test
    public void testCompleteWebApplication() throws Exception {
        // Create a complete web app infrastructure
        Infrastructure infra = createWebAppInfrastructure();
        
        // Validate
        assertNotNull(infra);
        assertEquals(6, infra.getResources().size()); // VPC, 2xSG, ComputeInstance, DB, Bucket
        
        ModelValidator validator = new ModelValidator();
        validator.validate(infra);
        
        // Generate Terraform
        TerraformGenerator tfGen = new TerraformGenerator();
        String tfFile = "output/webapp.tf";
        tfGen.generate(infra, tfFile);
        
        // Verify output
        assertTrue(Files.exists(Paths.get(tfFile)));
        String terraform = Files.readString(Paths.get(tfFile));
        assertTrue(terraform.contains("aws_instance"));
        assertTrue(terraform.contains("aws_db_instance"));
        assertTrue(terraform.contains("aws_s3_bucket"));
    }
    
    @Test
    public void testModelValidationCatchesErrors() {
        // Create VPC without subnets
        Map<String, Object> input = new HashMap<>();
        input.put("provider", "AWS");
        
        List<Map<String, Object>> resources = new ArrayList<>();
        Map<String, Object> vpc = new HashMap<>();
        vpc.put("type", "VPC");
        vpc.put("name", "invalid-vpc");
        vpc.put("cidrBlock", "10.0.0.0/16");
        resources.add(vpc);
        
        input.put("resources", resources);
        
        ModelGenerator generator = new ModelGenerator();
        Infrastructure infra = generator.createModel(input);
        
        ModelValidator validator = new ModelValidator();
        
        // Should fail - VPC needs at least one subnet
        assertThrows(IllegalArgumentException.class, () -> validator.validate(infra));
    }
    
    @Test
    public void testJsonFileDemoWorkflow() throws Exception {
        // Use a temporary directory in output folder
        Path tempDir = Paths.get("output", "test-temp-" + System.currentTimeMillis());
        Files.createDirectories(tempDir);
        // Create a test JSON file
        Map<String, Object> inputJson = new HashMap<>();
        inputJson.put("provider", "AWS");
        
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
        sg.put("inboundRules", Arrays.asList("HTTP:80", "HTTPS:443"));
        resources.add(sg);
        
        inputJson.put("resources", resources);
        
        // Write JSON to temporary file
        File inputJsonFile = tempDir.resolve("input.json").toFile();
        ObjectMapper mapper = new ObjectMapper();
        mapper.writerWithDefaultPrettyPrinter().writeValue(inputJsonFile, inputJson);
        
        // Create output file path
        File outputTfFile = tempDir.resolve("output.tf").toFile();
        
        // Simulate JsonFileDemo.main() execution
        // Read JSON
        @SuppressWarnings("unchecked")
        Map<String, Object> inputData = mapper.readValue(inputJsonFile, Map.class);
        
        // Create model
        ModelGenerator modelGen = new ModelGenerator();
        Infrastructure infra = modelGen.createModel(inputData);
        
        // Validate
        ModelValidator validator = new ModelValidator();
        validator.validate(infra);
        
        // Generate Terraform
        TerraformGenerator tfGen = new TerraformGenerator();
        tfGen.generate(infra, outputTfFile.getAbsolutePath());
        
        // Verify output
        assertTrue(Files.exists(outputTfFile.toPath()));
        String terraform = Files.readString(outputTfFile.toPath());
        assertFalse(terraform.isEmpty());
        assertTrue(terraform.contains("aws_vpc"));
        assertTrue(terraform.contains("test-vpc"));
        assertTrue(terraform.contains("aws_subnet"));
        assertTrue(terraform.contains("test-subnet"));
    }
    
    @Test
    public void testJsonFileDemoWithCidrAlias() throws Exception {
        // Test that ModelGenerator accepts both "cidr" and "cidrBlock" for VPC
        Map<String, Object> inputJson = new HashMap<>();
        inputJson.put("provider", "AWS");
        
        List<Map<String, Object>> resources = new ArrayList<>();
        
        // VPC with "cidr" instead of "cidrBlock" (for backward compatibility)
        Map<String, Object> vpc = new HashMap<>();
        vpc.put("type", "VPC");
        vpc.put("name", "test-vpc-alt");
        vpc.put("cidr", "10.1.0.0/16");  // Using "cidr" instead of "cidrBlock"
        resources.add(vpc);
        
        // Subnet
        Map<String, Object> subnet = new HashMap<>();
        subnet.put("type", "Subnet");
        subnet.put("name", "test-subnet-alt");
        subnet.put("cidr", "10.1.1.0/24");
        subnet.put("typeSubnet", "private");
        subnet.put("vpc", "test-vpc-alt");
        resources.add(subnet);
        
        inputJson.put("resources", resources);
        
        // Create model
        ModelGenerator modelGen = new ModelGenerator();
        Infrastructure infra = modelGen.createModel(inputJson);
        
        // Verify VPC has correct CIDR block
        VPC createdVpc = (VPC) infra.getResources().stream()
            .filter(r -> r instanceof VPC)
            .findFirst()
            .orElseThrow();
        
        assertEquals("10.1.0.0/16", createdVpc.getCidrBlock());
    }

    // Helper: Create simple infrastructure with database
    private Infrastructure createSimpleInfrastructure() {
        Map<String, Object> input = new HashMap<>();
        input.put("provider", "AWS");
        
        List<Map<String, Object>> resources = new ArrayList<>();
        
        // VPC
        Map<String, Object> vpc = new HashMap<>();
        vpc.put("type", "VPC");
        vpc.put("name", "simple-vpc");
        vpc.put("cidrBlock", "10.0.0.0/16");
        resources.add(vpc);
        
        // Subnet
        Map<String, Object> subnet = new HashMap<>();
        subnet.put("type", "Subnet");
        subnet.put("name", "simple-subnet");
        subnet.put("cidr", "10.0.1.0/24");
        subnet.put("typeSubnet", "private");
        subnet.put("vpc", "simple-vpc");
        resources.add(subnet);
        
        // Security Group
        Map<String, Object> sg = new HashMap<>();
        sg.put("type", "SecurityGroup");
        sg.put("name", "simple-sg");
        sg.put("vpc", "simple-vpc");
        resources.add(sg);
        
        // Database
        Map<String, Object> db = new HashMap<>();
        db.put("type", "DatabaseInstance");
        db.put("name", "simple-db");
        db.put("engine", "postgres");
        db.put("storageSize", 50);
        db.put("subnet", "simple-subnet");
        db.put("securityGroups", Arrays.asList("simple-sg"));
        resources.add(db);
        
        input.put("resources", resources);
        
        ModelGenerator generator = new ModelGenerator();
        return generator.createModel(input);
    }
    
    // Helper: Create web application infrastructure
    private Infrastructure createWebAppInfrastructure() {
        Map<String, Object> input = new HashMap<>();
        input.put("provider", "AWS");
        
        List<Map<String, Object>> resources = new ArrayList<>();
        
        // VPC
        Map<String, Object> vpc = new HashMap<>();
        vpc.put("type", "VPC");
        vpc.put("name", "webapp-vpc");
        vpc.put("cidrBlock", "10.0.0.0/16");
        resources.add(vpc);
        
        // Public Subnet
        Map<String, Object> publicSubnet = new HashMap<>();
        publicSubnet.put("type", "Subnet");
        publicSubnet.put("name", "public-subnet");
        publicSubnet.put("cidr", "10.0.1.0/24");
        publicSubnet.put("typeSubnet", "public");
        publicSubnet.put("vpc", "webapp-vpc");
        resources.add(publicSubnet);
        
        // Private Subnet
        Map<String, Object> privateSubnet = new HashMap<>();
        privateSubnet.put("type", "Subnet");
        privateSubnet.put("name", "private-subnet");
        privateSubnet.put("cidr", "10.0.10.0/24");
        privateSubnet.put("typeSubnet", "private");
        privateSubnet.put("vpc", "webapp-vpc");
        resources.add(privateSubnet);
        
        // Web Security Group
        Map<String, Object> webSg = new HashMap<>();
        webSg.put("type", "SecurityGroup");
        webSg.put("name", "web-sg");
        webSg.put("vpc", "webapp-vpc");
        resources.add(webSg);
        
        // DB Security Group
        Map<String, Object> dbSg = new HashMap<>();
        dbSg.put("type", "SecurityGroup");
        dbSg.put("name", "db-sg");
        dbSg.put("vpc", "webapp-vpc");
        resources.add(dbSg);
        
        // Web Server
        Map<String, Object> webServer = new HashMap<>();
        webServer.put("type", "ComputeInstance");
        webServer.put("name", "web-server");
        webServer.put("os", "linux");
        webServer.put("subnet", "public-subnet");
        webServer.put("securityGroups", Arrays.asList("web-sg"));
        resources.add(webServer);
        
        // Database
        Map<String, Object> db = new HashMap<>();
        db.put("type", "DatabaseInstance");
        db.put("name", "webapp-db");
        db.put("engine", "mysql");
        db.put("storageSize", 100);
        db.put("subnet", "private-subnet");
        db.put("securityGroups", Arrays.asList("db-sg"));
        resources.add(db);
        
        // Storage Bucket
        Map<String, Object> bucket = new HashMap<>();
        bucket.put("type", "StorageBucket");
        bucket.put("name", "webapp-assets");
        bucket.put("versioning", true);
        resources.add(bucket);
        
        input.put("resources", resources);
        
        ModelGenerator generator = new ModelGenerator();
        return generator.createModel(input);
    }
}