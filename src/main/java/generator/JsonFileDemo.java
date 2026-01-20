package generator;

import cloudinfragen.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.Map;

/**
 * Entry point for JSON file-based infrastructure generation.
 * Reads JSON file, creates EMF model, validates, and generates Terraform.
 * 
 * Usage: java -cp ... generator.JsonFileDemo <input.json> <output.tf> [output.xmi]
 */
public class JsonFileDemo {
    
    public static void main(String[] args) {
        if (args.length < 2) {
            System.err.println("Usage: JsonFileDemo <input.json> <output.tf> [output.xmi]");
            System.err.println("  input.json: Path to JSON infrastructure definition");
            System.err.println("  output.tf:  Path to output Terraform file");
            System.err.println("  output.xmi: (Optional) Path to output XMI model file");
            System.exit(1);
        }
        
        String inputJsonPath = args[0];
        String outputTfPath = args[1];
        String outputXmiPath = args.length > 2 ? args[2] : null;
        
        try {
            System.out.println("=== CloudInfraGen JSON File Demo ===\n");
            System.out.println("Input JSON:  " + inputJsonPath);
            System.out.println("Output TF:   " + outputTfPath);
            if (outputXmiPath != null) {
                System.out.println("Output XMI:  " + outputXmiPath);
            }
            System.out.println();
            
            // Step 1: Read and parse JSON file
            System.out.println("Step 1: Reading JSON file...");
            ObjectMapper mapper = new ObjectMapper();
            @SuppressWarnings("unchecked")
            Map<String, Object> inputData = mapper.readValue(new File(inputJsonPath), Map.class);
            System.out.println("  ✓ JSON file parsed successfully");
            System.out.println("  Provider: " + inputData.getOrDefault("provider", "AWS"));
            
            @SuppressWarnings("unchecked")
            java.util.List<Map<String, Object>> resources = (java.util.List<Map<String, Object>>) inputData.get("resources");
            int resourceCount = resources != null ? resources.size() : 0;
            System.out.println("  Resources: " + resourceCount);
            
            // Step 2: Create Infrastructure model
            System.out.println("\nStep 2: Creating EMF model...");
            ModelGenerator modelGen = new ModelGenerator();
            Infrastructure infra = modelGen.createModel(inputData);
            System.out.println("  ✓ Model created successfully");
            System.out.println("  Provider: " + infra.getProvider());
            System.out.println("  Top-level resources: " + infra.getResources().size());
            
            // Step 3: Validate model
            System.out.println("\nStep 3: Validating model...");
            ModelValidator validator = new ModelValidator();
            validator.validate(infra);
            System.out.println("  ✓ Model validation passed");
            
            // Step 4: Save XMI model (if requested)
            if (outputXmiPath != null) {
                System.out.println("\nStep 4: Saving XMI model...");
                // Ensure output directory exists
                Files.createDirectories(Paths.get(outputXmiPath).getParent());
                modelGen.saveModel(infra, outputXmiPath);
                System.out.println("  ✓ XMI model saved to: " + outputXmiPath);
            }
            
            // Step 5: Generate Terraform
            System.out.println("\nStep 5: Generating Terraform...");
            // Ensure output directory exists
            Files.createDirectories(Paths.get(outputTfPath).getParent());
            TerraformGenerator tfGen = new TerraformGenerator();
            tfGen.generate(infra, outputTfPath);
            System.out.println("  ✓ Terraform generated successfully");
            
            // Step 6: Count generated resources
            long tfContent = Files.readString(Paths.get(outputTfPath)).lines().count();
            System.out.println("  Terraform file lines: " + tfContent);
            
            System.out.println("\n=== Generation Complete ===");
            System.out.println("✓ Terraform file: " + outputTfPath);
            if (outputXmiPath != null) {
                System.out.println("✓ XMI model file: " + outputXmiPath);
            }
            System.out.println("\nProvider: " + infra.getProvider());
            System.out.println("Resources: " + resourceCount);
            
        } catch (IOException e) {
            System.err.println("❌ I/O Error: " + e.getMessage());
            e.printStackTrace();
            System.exit(1);
        } catch (IllegalArgumentException e) {
            System.err.println("❌ Validation Error: " + e.getMessage());
            e.printStackTrace();
            System.exit(1);
        } catch (Exception e) {
            System.err.println("❌ Error: " + e.getMessage());
            e.printStackTrace();
            System.exit(1);
        }
    }
}
