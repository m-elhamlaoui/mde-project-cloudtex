package generator;

import cloudinfragen.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Unit tests for ModelGenerator and TerraformGenerator.
 */
public class ModelGeneratorTest {

    private ModelGenerator modelGen;
    private TerraformGenerator tfGen;

    @BeforeEach
    public void setUp() {
        modelGen = new ModelGenerator();
        tfGen = new TerraformGenerator();
    }

    @Test
    public void testCreateModelWithComputeInstance() {
        // Arrange
        Map<String, Object> input = new HashMap<>();
        input.put("provider", "AWS");

        List<Map<String, Object>> resources = new ArrayList<>();
        resources.add(createVPC("test-vpc", "10.0.0.0/16"));
        resources.add(createSubnet("test-subnet", "10.0.1.0/24", "test-vpc"));
        resources.add(createSecurityGroup("test-sg", "test-vpc"));
        resources.add(createComputeInstance("test-server", "test-subnet", "test-sg"));

        input.put("resources", resources);

        // Act
        Infrastructure infra = modelGen.createModel(input);

        // Assert
        assertNotNull(infra);
        assertEquals("AWS", infra.getProvider());
        assertEquals(3, infra.getResources().size()); // VPC, SG, ComputeInstance
        
        // Verify ComputeInstance was created
        ComputeInstance ci = (ComputeInstance) infra.getResources().stream()
                .filter(r -> r instanceof ComputeInstance)
                .findFirst()
                .orElseThrow(() -> new AssertionError("ComputeInstance not found"));
        
        assertEquals("test-server", ci.getName());
        assertEquals("linux", ci.getOs());
        assertNotNull(ci.getSubnet());
        assertEquals(1, ci.getSecurityGroups().size());
    }

    @Test
    public void testCreateModelWithDatabase() {
        // Arrange
        Map<String, Object> input = new HashMap<>();
        input.put("provider", "AWS");

        List<Map<String, Object>> resources = new ArrayList<>();
        resources.add(createVPC("db-vpc", "10.0.0.0/16"));
        resources.add(createSubnet("db-subnet", "10.0.10.0/24", "db-vpc"));
        resources.add(createSecurityGroup("db-sg", "db-vpc"));
        resources.add(createDatabase("test-db", "db-subnet", "db-sg"));

        input.put("resources", resources);

        // Act
        Infrastructure infra = modelGen.createModel(input);

        // Assert
        assertNotNull(infra);
        assertEquals(3, infra.getResources().size()); // VPC, SG, DB
        
        // Verify DatabaseInstance was created
        DatabaseInstance db = (DatabaseInstance) infra.getResources().stream()
                .filter(r -> r instanceof DatabaseInstance)
                .findFirst()
                .orElseThrow(() -> new AssertionError("DatabaseInstance not found"));
        
        assertEquals("test-db", db.getName());
        assertEquals("mysql", db.getEngine());
        assertEquals(20, db.getStorageSize());
    }

    @Test
    public void testTerraformGeneration() throws Exception {
        // Arrange
        Map<String, Object> input = new HashMap<>();
        input.put("provider", "AWS");

        List<Map<String, Object>> resources = new ArrayList<>();
        resources.add(createVPC("tf-vpc", "10.0.0.0/16"));
        resources.add(createSubnet("tf-subnet", "10.0.1.0/24", "tf-vpc"));
        resources.add(createSecurityGroup("tf-sg", "tf-vpc"));
        resources.add(createComputeInstance("tf-server", "tf-subnet", "tf-sg"));

        input.put("resources", resources);

        Infrastructure infra = modelGen.createModel(input);

        // Act
        String tfFile = "output/test-terraform.tf";
        tfGen.generate(infra, tfFile);

        // Assert
        assertTrue(Files.exists(Paths.get(tfFile)));
        String content = Files.readString(Paths.get(tfFile));
        
        assertTrue(content.contains("aws_vpc"));
        assertTrue(content.contains("aws_subnet"));
        assertTrue(content.contains("aws_security_group"));
        assertTrue(content.contains("aws_instance"));
    }
    
    @Test
    public void testVPCMustHaveSubnet() {
        // Arrange
        Map<String, Object> input = new HashMap<>();
        input.put("provider", "AWS");

        List<Map<String, Object>> resources = new ArrayList<>();
        resources.add(createVPC("empty-vpc", "10.0.0.0/16"));
        // No subnet added - should fail validation

        input.put("resources", resources);

        Infrastructure infra = modelGen.createModel(input);
        ModelValidator validator = new ModelValidator();

        // Assert - should throw exception
        assertThrows(IllegalArgumentException.class, () -> validator.validate(infra));
    }

    // Helper methods to create resource maps
    private Map<String, Object> createVPC(String name, String cidr) {
        Map<String, Object> vpc = new HashMap<>();
        vpc.put("type", "VPC");
        vpc.put("name", name);
        vpc.put("cidrBlock", cidr);
        return vpc;
    }

    private Map<String, Object> createSubnet(String name, String cidr, String vpcName) {
        Map<String, Object> subnet = new HashMap<>();
        subnet.put("type", "Subnet");
        subnet.put("name", name);
        subnet.put("cidr", cidr);
        subnet.put("typeSubnet", "public");
        subnet.put("vpc", vpcName);
        return subnet;
    }

    private Map<String, Object> createSecurityGroup(String name, String vpcName) {
        Map<String, Object> sg = new HashMap<>();
        sg.put("type", "SecurityGroup");
        sg.put("name", name);
        sg.put("vpc", vpcName);
        return sg;
    }

    private Map<String, Object> createComputeInstance(String name, String subnetName, String sgName) {
        Map<String, Object> instance = new HashMap<>();
        instance.put("type", "ComputeInstance");
        instance.put("name", name);
        instance.put("os", "linux");
        instance.put("subnet", subnetName);
        instance.put("securityGroups", Arrays.asList(sgName));
        return instance;
    }

    private Map<String, Object> createDatabase(String name, String subnetName, String sgName) {
        Map<String, Object> db = new HashMap<>();
        db.put("type", "DatabaseInstance");
        db.put("name", name);
        db.put("engine", "mysql");
        db.put("storageSize", 20);
        db.put("subnet", subnetName);
        db.put("securityGroups", Arrays.asList(sgName));
        return db;
    }
}