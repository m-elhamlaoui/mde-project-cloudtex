# CloudInfraGen

**Génération d'infrastructure cloud à partir de descriptions en langage naturel**

CloudInfraGen est un projet MDE (Model-Driven Engineering) qui transforme des descriptions d'infrastructure cloud en code Terraform via un pipeline NLP → Modèle EMF → Terraform.

[![Tests](https://img.shields.io/badge/tests-16%20passing-brightgreen)](https://github.com/m-elhamlaoui/mde-project-cloudtex)
[![Java](https://img.shields.io/badge/Java-17-blue)](https://adoptium.net/)
[![Maven](https://img.shields.io/badge/Maven-3.6+-blue)](https://maven.apache.org/)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

## 🎯 Vue d'ensemble

CloudInfraGen permet de générer automatiquement du code Terraform à partir de descriptions en langage naturel, en suivant une approche MDE professionnelle :

```
Texte NLP → Parser NLP (Python) → JSON structuré → Modèle EMF (Java) → Code Terraform
```

### Architecture

1. **NLP Parser (Python)** : Analyse le texte et extrait les ressources cloud
2. **Model Generator (Java)** : Crée un modèle EMF validé depuis le JSON
3. **Terraform Generator (Java)** : Génère le code Terraform depuis le modèle EMF
4. **VS Code Extension** : Interface utilisateur complète avec support `.nlp`

## 🚀 Fonctionnalités principales

### ✅ Composants implémentés

- **Metamodel EMF complet** : 20+ types de ressources cloud
- **Génération de modèles** : Conversion JSON → Modèle EMF avec validation
- **Génération Terraform** : Transformation M2T (Model-to-Text) vers Terraform
- **Validation fail-fast** : Validation avant création du modèle
- **Extension VS Code** : Support complet avec syntax highlighting, CodeLens, Split View
- **Tests complets** : 16 tests unitaires et end-to-end (100% passing)
- **Documentation** : Guides complets et exemples

### 📦 Types de ressources supportés

#### Compute
- `ComputeInstance` (EC2, VM)
- `AutoScalingGroup`
- `ContainerService` (ECS, EKS, AKS)
- `Function` (Lambda, Azure Functions)

#### Storage
- `Volume` (EBS, Azure Disk)
- `StorageBucket` (S3, Azure Blob)
- `FileSystem` (EFS, Azure Files)

#### Database
- `DatabaseInstance` (RDS, Azure SQL)
- `NoSQLDatabase` (DynamoDB, Cosmos DB)

#### Network
- `VPC` / `VirtualNetwork`
- `Subnet`
- `SecurityGroup` / `NetworkSecurityGroup`
- `LoadBalancer`
- `RouteTable`
- `NetworkInterface`

#### Security
- `IAMRole`
- `IAMPolicy`
- `Secret` (Secrets Manager, Key Vault)

#### Monitoring
- `MonitoringService` (CloudWatch, Azure Monitor)

## 📋 Prérequis

### Backend Java
- **Java** : Version 17 ou supérieure (JDK)
- **Maven** : Version 3.6 ou supérieure

### Extension VS Code (optionnel)
- **Node.js** : Version 18 ou supérieure
- **VS Code** : Version 1.74.0 ou supérieure

### NLP Parser (optionnel)
- **Python** : Version 3.8 ou supérieure

## 🔧 Installation

### 1. Cloner le projet

```bash
git clone https://github.com/m-elhamlaoui/mde-project-cloudtex.git
cd mde-project-cloudtex
```

### 2. Compiler le projet Java

```bash
mvn clean compile
```

### 3. Exécuter les tests

```bash
mvn test
```

**Résultat attendu** : 16 tests passent avec succès ✅

### 4. Installer l'extension VS Code (optionnel)

```bash
cd vscode-extension
npm install
npm run compile
```

Puis appuyer sur `F5` dans VS Code pour lancer l'extension en mode développement.

## 📖 Utilisation

### Méthode 1 : Depuis JSON (Recommandé)

Créez un fichier JSON avec votre infrastructure :

```json
{
  "provider": "AWS",
  "resources": [
    {
      "type": "VPC",
      "name": "main-vpc",
      "cidr": "10.0.0.0/16"
    },
    {
      "type": "Subnet",
      "name": "public-subnet",
      "cidr": "10.0.1.0/24",
      "typeSubnet": "public",
      "vpc": "main-vpc"
    },
    {
      "type": "SecurityGroup",
      "name": "web-sg",
      "inboundRules": ["HTTP:80", "HTTPS:443"]
    },
    {
      "type": "ComputeInstance",
      "name": "web-server",
      "os": "linux",
      "securityGroups": ["web-sg"],
      "subnet": "public-subnet"
    }
  ]
}
```

Puis utilisez `JsonFileDemo` :

```bash
mvn exec:java -Dexec.mainClass="generator.JsonFileDemo" -Dexec.args="input.json output.tf"
```

### Méthode 2 : Via l'extension VS Code

1. Créez un fichier `.nlp` dans VS Code
2. Utilisez les snippets (tapez `3tier` puis `Tab`)
3. Cliquez sur `▶️ Generate Terraform` (CodeLens)
4. Le code Terraform est généré automatiquement

### Méthode 3 : Demo intégrée

```bash
mvn exec:java -Dexec.mainClass="generator.CloudInfraGenDemo"
```

## 🧪 Tests

Le projet inclut une suite de tests complète :

```bash
# Exécuter tous les tests
mvn test

# Résultat attendu :
# Tests run: 16, Failures: 0, Errors: 0, Skipped: 0
```

### Types de tests

- **Unit tests** : `ModelGeneratorTest`, `ValidationTest`
- **End-to-end tests** : `EndToEndTest`, `CompleteNLPTest`
- **Coverage** : Génération de modèles, validation, génération Terraform

## 📁 Structure du projet

```
cloudinfragen/
├── model/                      # Metamodel EMF
│   ├── metamodel.ecore        # Définition du metamodel
│   └── metamodel.genmodel     # Configuration EMF
├── src/
│   ├── main/java/
│   │   ├── cloudinfragen/     # Classes EMF générées
│   │   └── generator/         # Générateurs
│   │       ├── ModelGenerator.java
│   │       ├── TerraformGenerator.java
│   │       ├── JsonFileDemo.java
│   │       └── validation/
│   └── test/java/tests/       # Tests unitaires
├── nlp/                        # Parser NLP Python
│   ├── nlp_parser.py
│   └── requirements.txt
├── vscode-extension/           # Extension VS Code
│   ├── src/                   # Code TypeScript
│   ├── syntaxes/              # Syntax highlighting
│   └── snippets/             # Snippets NLP
├── docs/                       # Documentation
│   ├── examples/              # Exemples
│   ├── metamodel/             # Diagrammes
│   └── BUILD_NOTES.md
├── output/                     # Fichiers générés
├── pom.xml                     # Configuration Maven
└── README.md                   # Ce fichier
```

## 🎨 Exemples

### Exemple 1 : Infrastructure simple

**Input JSON** :
```json
{
  "provider": "AWS",
  "resources": [
    {"type": "VPC", "name": "vpc", "cidr": "10.0.0.0/16"},
    {"type": "Subnet", "name": "subnet", "cidr": "10.0.1.0/24", 
     "typeSubnet": "public", "vpc": "vpc"},
    {"type": "SecurityGroup", "name": "sg"},
    {"type": "ComputeInstance", "name": "server", 
     "securityGroups": ["sg"], "subnet": "subnet"}
  ]
}
```

**Output Terraform** :
```hcl
terraform {
  required_version = ">= 1.0"
}

provider "aws" {
  region = var.region
}

variable "region" {
  description = "AWS region"
  type        = string
  default     = "us-east-1"
}

resource "aws_vpc" "vpc" {
  cidr_block = "10.0.0.0/16"
  tags = {
    Name = "vpc"
  }
}

resource "aws_subnet" "subnet" {
  vpc_id     = aws_vpc.vpc.id
  cidr_block = "10.0.1.0/24"
  tags = {
    Name = "subnet"
  }
}

# ... (autres ressources)
```

### Exemple 2 : Architecture 3-tier complète

Voir `docs/examples/` pour des exemples complets d'infrastructures de production.

## 🔍 Validation

Le projet implémente une validation **fail-fast** :

- ✅ Validation des types de ressources
- ✅ Vérification des références (VPC, SecurityGroup, etc.)
- ✅ Contraintes du metamodel (containment, cardinalités)
- ✅ Détection des noms dupliqués
- ✅ Validation des attributs requis

**Exemple d'erreur détectée** :
```
ValidationException: Subnet 'test-subnet' must reference an existing VPC
```

## 📊 État du projet

### ✅ Fonctionnalités complètes

- [x] Metamodel EMF complet (20+ ressources)
- [x] Génération de modèles avec validation
- [x] Génération Terraform (AWS principal)
- [x] Extension VS Code fonctionnelle
- [x] Tests unitaires et end-to-end (16 tests)
- [x] Documentation complète
- [x] Exemples et guides

### 🚧 Améliorations futures

- [ ] Parser NLP complet (actuellement nécessite JSON)
- [ ] Support multi-cloud avancé (Azure, GCP)
- [ ] Prévisualisation graphique de l'architecture
- [ ] Export vers d'autres IaC (Pulumi, CDK)
- [ ] Validation Terraform intégrée
- [ ] Estimation des coûts

## 🛠️ Développement

### Compiler

```bash
mvn clean compile
```

### Tests

```bash
mvn test
```

### Exécuter un demo

```bash
# Demo simple
mvn exec:java -Dexec.mainClass="generator.CloudInfraGenDemo"

# Depuis fichier JSON
mvn exec:java -Dexec.mainClass="generator.JsonFileDemo" \
  -Dexec.args="input.json output.tf"
```

### Extension VS Code

```bash
cd vscode-extension
npm install
npm run compile
# Puis F5 dans VS Code
```

## 📚 Documentation

- **[Guide de test](docs/TESTING_GUIDE.md)** : Comment tester avec des cas réels
- **[Notes de build](docs/BUILD_NOTES.md)** : Instructions de compilation
- **[Résumé de complétion](docs/COMPLETION_SUMMARY.md)** : État du projet
- **[README Extension VS Code](vscode-extension/README.md)** : Documentation complète de l'extension
- **[Exemples](docs/examples/)** : Exemples d'infrastructures

## 🧩 Architecture technique

### Pipeline de génération

```
┌─────────────┐
│  Texte NLP  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ NLP Parser  │ (Python - optionnel)
│   (JSON)    │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Model     │ (Java - EMF)
│  Generator  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Terraform  │ (Java - M2T)
│  Generator  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Terraform  │
│    Code     │
└─────────────┘
```

### Technologies utilisées

- **EMF** : Eclipse Modeling Framework pour le metamodel
- **Maven** : Gestion des dépendances et build
- **JUnit 5** : Framework de tests
- **Jackson** : Parsing JSON
- **TypeScript** : Extension VS Code
- **Python** : Parser NLP (optionnel)

## 🤝 Contribution

Les contributions sont les bienvenues ! Pour contribuer :

1. Fork le projet
2. Créer une branche (`git checkout -b feature/ma-feature`)
3. Commit (`git commit -m "Add feature"`)
4. Push (`git push origin feature/ma-feature`)
5. Ouvrir une Pull Request

## 📄 Licence

MIT License - voir [LICENSE](LICENSE) pour plus de détails

## 👥 Auteur

- **Mohamed EL HAMLAOUI** ([@m-elhamlaoui](https://github.com/m-elhamlaoui))

## 🔗 Liens

- [Repository GitHub](https://github.com/m-elhamlaoui/mde-project-cloudtex)
- [Issues](https://github.com/m-elhamlaoui/mde-project-cloudtex/issues)
- [Documentation complète](docs/)

## 📈 Statistiques

- **Tests** : 16 tests (100% passing)
- **Ressources supportées** : 20+ types
- **Providers** : AWS (complet), Azure/GCP (partiel)
- **Lignes de code** : ~5000+ (Java + TypeScript + Python)

---

**Note** : Ce projet est prêt pour une démonstration académique. Tous les composants principaux sont implémentés, testés et documentés.

