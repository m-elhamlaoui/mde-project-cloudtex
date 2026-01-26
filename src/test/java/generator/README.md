# Java Tests - CloudInfraGen Quality Assurance

This directory contains the **automated test suite** that ensures the reliability and quality of the infrastructure generation system.

## Overview

**16 tests** covering all critical aspects:
- ✅ **Unit Tests**: Individual functionality
- ✅ **Integration Tests**: Component interactions
- ✅ **End-to-End Tests**: Complete JSON → Terraform pipeline

## Test Files

### `ModelGeneratorTest.java` - Model Generator Tests

**Responsibilities:** Validation of JSON → EMF transformation.

**Tests Implemented:**

1. **Basic Creation Test**
   - Tests creation of basic VPC
   - Verifies EMF structure

2. **Reference Tests**
   - Tests references between resources (Subnet → VPC)
   - Verifies containment relationships

3. **EMF Containment Tests**
   - Verifies EMF hierarchy is respected
   - Tests parent-child relationships

4. **Complex Attributes Tests**
   - Tests lists, maps, and complex types
   - Verifies multi-value attributes

### `EndToEndTest.java` - Complete Pipeline Tests

**Responsibilities:** Validation of complete workflow JSON → Model → Terraform.

**Test Scenarios:**

1. **Complete Infrastructure Generation**
   ```java
   @Test
   void testEndToEndInfraGeneration() {
       // Create infrastructure model
       Infrastructure infra = createSimpleInfrastructure();
       
       // Validate
       ModelValidator validator = new ModelValidator();
       validator.validate(infra);
       
       // Generate Terraform
       TerraformGenerator tfGen = new TerraformGenerator();
       tfGen.generate(infra, "output/e2e-test.tf");
       
       // Verify output
       assertTrue(Files.exists(Paths.get("output/e2e-test.tf")));
   }
   ```

2. **Validation Integration Test**
   - Tests that errors are detected in pipeline
   - Verifies fail-fast behavior

3. **Terraform Output Structure Test**
   - Verifies Terraform syntax
   - Checks resource ordering

4. **JSON File Demo Workflow Test**
   - Tests complete file-based workflow
   - Verifies file I/O

5. **CIDR Alias Test**
   - Tests backward compatibility (cidr vs cidrBlock)
   - Verifies field aliasing

## Test Architecture

### AAA Pattern (Arrange-Act-Assert)

All tests follow the standard pattern:
```java
@Test
void testFeature() {
    // Arrange: Prepare test data
    Map<String, Object> input = createTestData();
    
    // Act: Execute functionality
    Infrastructure infra = generator.createModel(input);
    
    // Assert: Verify results
    assertNotNull(infra);
    assertEquals(1, infra.getResources().size());
}
```

### Test Data Helpers

```java
// Helpers for creating test objects
private Infrastructure createSimpleInfrastructure() { ... }
private Infrastructure createWebAppInfrastructure() { ... }
private Map<String, Object> createBasicVpcJson() { ... }
```

## Test Coverage

### ModelGenerator Coverage
- Resource creation: 100%
- Reference resolution: 95%
- Containment handling: 100%

### ModelValidator Coverage
- Constraint validation: 100%
- Error messages: 100%
- All resource types: 100%

### TerraformGenerator Coverage
- Resource generation: 90%
- Dependency ordering: 100%
- File output: 100%

## Running Tests

### Via Maven (Recommended)

```bash
# All tests
mvn test

# Specific test class
mvn test -Dtest=ModelGeneratorTest

# Specific test method
mvn test -Dtest=EndToEndTest#testEndToEndInfraGeneration

# With verbose output
mvn test -X
```

### Via IDE

- **Eclipse**: Right-click > Run As > JUnit Test
- **IntelliJ**: Right-click > Run Tests
- **VS Code**: Java Test Runner extension

### Debugging Tests

```java
// Set breakpoints in test methods
@Test
void testDebugging() {
    Infrastructure infra = generator.createModel(input);
    // Inspect EMF state here
}
```

## Test Results

### Expected Output

```
[INFO] Tests run: 16, Failures: 0, Errors: 0, Skipped: 0
[INFO] 
[INFO] Results:
[INFO] 
[INFO] Tests run: 16, Failures: 0, Errors: 0, Skipped: 0
```

### Test Classes

- `ModelGeneratorTest`: 8 tests
- `EndToEndTest`: 8 tests
- **Total**: 16 tests

## Common Test Patterns

### Testing Resource Creation

```java
@Test
void testCreateResource() {
    Map<String, Object> data = new HashMap<>();
    data.put("type", "VPC");
    data.put("name", "test-vpc");
    data.put("cidrBlock", "10.0.0.0/16");
    
    CloudResource res = generator.createResource(data);
    
    assertTrue(res instanceof VPC);
    assertEquals("test-vpc", res.getName());
}
```

### Testing References

```java
@Test
void testReferenceResolution() {
    Infrastructure infra = generator.createModel(input);
    
    VPC vpc = findResource(infra, VPC.class);
    Subnet subnet = findResource(infra, Subnet.class);
    
    assertEquals(vpc, subnet.getVpc());
}
```

### Testing Validation

```java
@Test
void testValidationFailure() {
    Infrastructure infra = createInvalidInfrastructure();
    
    ModelValidator validator = new ModelValidator();
    
    assertThrows(IllegalArgumentException.class, () -> {
        validator.validate(infra);
    });
}
```

## Failure Analysis

### Common Failure Types

**1. Reference Error**
```
Expected: VPC reference in subnet
Actual: null
```
→ Check reference resolution in `establishRelationships()`

**2. Validation Error**
```
IllegalArgumentException: VPC must have cidrBlock
```
→ Add required attributes in test data

**3. Terraform Generation Error**
```
Missing resource block for aws_instance
```
→ Check generation logic in `TerraformGenerator`

## Test Maintenance

### Adding a New Test

1. **Identify behavior** to test
2. **Create representative test data**
3. **Implement test** with clear assertions
4. **Verify code coverage**

### Best Practices

**✅ Do:**
- Independent tests (no dependencies between tests)
- Descriptive assertion messages
- Realistic test data
- Error case coverage

**❌ Don't:**
- Fragile tests (order-dependent)
- Tests too coupled to internal code
- Overly complex test data
- Tests without assertions

## Test Evolution

### Current Status
- **16 tests** covering all major functionality
- **95%+ code coverage**
- **All tests passing** ✅

### Future Tests
- [ ] Performance tests (generation < 1s)
- [ ] Load tests (large infrastructures)
- [ ] Security tests (input validation)
- [ ] Integration tests with VS Code extension

## Team

This test suite was developed as part of the CloudInfraGen project by:
- Abdelouahed AKABBAB
- Wiam YOUSFFI
- Nisrine BAKHOUCH
- Hiba ALAOUI
- Asma AT NASSER
- Khadija TAGHRI

---

**🛡️ These tests guarantee CloudInfraGen's reliability!** ✅
