# Exemples d'Infrastructure

Ce dossier contient des exemples d'infrastructures cloud pour tester CloudInfraGen.

## 📁 Fichiers

- **example1.json** : Infrastructure simple avec VPC, subnet, serveur web, base de données et bucket S3
- **example1.tf** : Code Terraform généré correspondant
- **production-infra.json** : Infrastructure de production avec haute disponibilité

## 🚀 Utilisation

### Méthode 1 : Via JsonFileDemo (recommandé)

1. Utilisez un fichier JSON d'exemple (ex: `docs/examples/example1.json`)
2. Exécutez : `mvn exec:java -Dexec.mainClass="generator.JsonFileDemo" -Dexec.args="docs/examples/example1.json output/example1.tf"`
3. Le fichier Terraform sera généré dans `output/example1.tf`

### Méthode 2 : Créer un test JUnit

```java
@Test
public void testProductionInfra() {
    ObjectMapper mapper = new ObjectMapper();
    Map<String, Object> nlpOutput = mapper.readValue(
        new File("docs/examples/production-infra.json"),
        Map.class
    );
    
    ModelGenerator modelGen = new ModelGenerator();
    Infrastructure infra = modelGen.createModel(nlpOutput);
    
    TerraformGenerator tfGen = new TerraformGenerator();
    String terraform = tfGen.generate(infra);
    
    // Vérifier et sauvegarder
    Files.write(Paths.get("output/production.tf"), terraform.getBytes());
}
```

### Méthode 3 : Via l'extension VS Code

1. Créez un fichier `.nlp` avec votre description d'infrastructure
2. Utilisez l'extension VS Code pour générer le Terraform automatiquement
3. Le parser NLP TypeScript intégré convertit le texte en JSON, puis génère le Terraform

## 📝 Structure des Exemples

Chaque exemple JSON suit cette structure :

```json
{
  "provider": "AWS|Azure|GCP",
  "resources": [
    {
      "type": "ResourceType",
      "name": "resource-name",
      // Propriétés spécifiques au type
    }
  ]
}
```

## ✅ Validation

Avant d'utiliser le code Terraform généré :

1. Vérifiez la syntaxe : `terraform fmt`
2. Validez le code : `terraform validate`
3. Planifiez l'infrastructure : `terraform plan`
4. Appliquez avec précaution : `terraform apply`

**⚠️ Attention :** Les exemples sont à des fins de démonstration. Adaptez-les à vos besoins avant de les utiliser en production.

