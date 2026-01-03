package generator;

import cloudinfragen.Infrastructure;
import java.io.File;
import java.io.FileWriter;
import java.io.IOException;
import java.util.*;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Demo that takes JSON file input and generates Terraform
 * Usage: java JsonFileDemo <input.json> <output.tf>
 */
public class JsonFileDemo {
    
    public static void main(String[] args) {
        if (args.length < 2) {
            System.err.println("Usage: java JsonFileDemo <input.json> <output.tf>");
            System.exit(1);
        }
        
        String inputJsonPath = args[0];
        String outputTfPath = args[1];
        
        try {
            System.out.println("=".repeat(80));
            System.out.println("CloudInfraGen - JSON File Demo");
            System.out.println("=".repeat(80));
            
            // Read JSON file
            System.out.println("\n[Step 1] Reading JSON file: " + inputJsonPath);
            ObjectMapper mapper = new ObjectMapper();
            @SuppressWarnings("unchecked")
            Map<String, Object> nlpOutput = mapper.readValue(new File(inputJsonPath), Map.class);
            System.out.println("✓ JSON file loaded successfully");
            
            // Generate EMF Model
            System.out.println("\n[Step 2] Generating EMF Model from JSON...");
            ModelGenerator modelGen = new ModelGenerator();
            Infrastructure infra = modelGen.createModel(nlpOutput);
            
            System.out.println("✓ Model created:");
            System.out.println("  Provider: " + infra.getProvider());
            System.out.println("  Resources: " + infra.getResources().size());
            System.out.println("  Note: Model validation was performed during creation (fail-fast)");
            
            // Generate Terraform
            System.out.println("\n[Step 3] Generating Terraform Code...");
            TerraformGenerator tfGen = new TerraformGenerator();
            String terraformCode = tfGen.generate(infra);
            
            // Write Terraform to file
            System.out.println("\n[Step 4] Writing Terraform to: " + outputTfPath);
            try (FileWriter writer = new FileWriter(outputTfPath)) {
                writer.write(terraformCode);
            }
            System.out.println("✓ Terraform file created successfully");
            
            // Save model to XMI (optional)
            String modelPath = outputTfPath.replace(".tf", ".xmi");
            try {
                modelGen.saveModel(infra, modelPath);
                System.out.println("✓ Model saved to: " + modelPath);
            } catch (Exception e) {
                System.out.println("⚠ Warning: Could not save model: " + e.getMessage());
            }
            
            System.out.println("\n" + "=".repeat(80));
            System.out.println("✓ Generation completed successfully!");
            System.out.println("  Provider: " + infra.getProvider());
            System.out.println("  Resources: " + infra.getResources().size());
            System.out.println("  Output: " + outputTfPath);
            System.out.println("=".repeat(80));
            
        } catch (IOException e) {
            System.err.println("\n❌ Error reading/writing files: " + e.getMessage());
            e.printStackTrace();
            System.exit(1);
        } catch (Exception e) {
            System.err.println("\n❌ Error during generation: " + e.getMessage());
            e.printStackTrace();
            System.exit(1);
        }
    }
}
