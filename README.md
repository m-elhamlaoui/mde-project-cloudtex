# CloudInfraGen

**Génération d'infrastructure cloud à partir de descriptions en langage naturel**

[![Tests](https://img.shields.io/badge/tests-16%20passing-brightgreen)](https://github.com/m-elhamlaoui/mde-project-cloudtex)
[![Java](https://img.shields.io/badge/Java-17-blue)](https://adoptium.net/)
[![Maven](https://img.shields.io/badge/Maven-3.6+-blue)](https://maven.apache.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-4.9+-blue)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

## 🎯 Vue d'ensemble

CloudInfraGen est un projet **MDE (Model-Driven Engineering)** qui transforme des descriptions d'infrastructure cloud en code Terraform via un pipeline :

```
Langage Naturel (.nlp) → JSON → Modèle EMF (Java) → Code Terraform
```

Le projet combine :
- **Backend Java** : Génération de modèles EMF et transformation en Terraform
- **Extension VS Code** : Interface utilisateur avec support `.nlp`, syntax highlighting, CodeLens

## 📋 Prérequis

- **Java** : Version 17+ (JDK)
- **Maven** : Version 3.6+
- **Node.js** : Version 18+ (pour l'extension VS Code)
- **VS Code** : Version 1.74.0+ (optionnel)

## 🚀 Installation rapide

```bash
# 1. Cloner le projet
git clone https://github.com/m-elhamlaoui/mde-project-cloudtex.git
cd mde-project-cloudtex

# 2. Compiler le backend Java
mvn clean compile

# 3. Exécuter les tests
mvn test

# 4. Installer l'extension VS Code (optionnel)
cd vscode-extension
npm install
npm run compile
```

## 📁 Structure du projet et fichiers importants

### 🏗️ Backend Java (Composant principal)

#### **Metamodel EMF** - `model/metamodel.ecore`
- **Rôle** : Définition du métamodèle EMF qui structure toutes les ressources cloud
- **Types supportés** : VPC, Subnet, SecurityGroup, ComputeInstance, DatabaseInstance, LoadBalancer, AutoScalingGroup, StorageBucket, Volume, RouteTable, MonitoringService
- **Généré** : Classes Java dans `src/main/java/cloudinfragen/` via EMF

#### **Générateur de modèles** - `src/main/java/generator/ModelGenerator.java`
- **Rôle** : Convertit un JSON d'infrastructure en modèle EMF validé
- **Fonctionnalités** :
  - Création de ressources cloud depuis JSON
  - Gestion des relations entre ressources (contenu, références)
  - Validation des contraintes du métamodèle

#### **Validateur** - `src/main/java/generator/ModelValidator.java`
- **Rôle** : Valide les modèles EMF selon les contraintes du métamodèle (fail-fast)
- **Validations** :
  - Attributs requis (cidrBlock pour VPC, engine pour DatabaseInstance, etc.)
  - Relations obligatoires (Subnet doit avoir un VPC, ComputeInstance doit avoir un subnet, etc.)
  - Contraintes de cardinalité

#### **Générateur Terraform** - `src/main/java/generator/TerraformGenerator.java`
- **Rôle** : Transformation M2T (Model-to-Text) du modèle EMF vers code Terraform HCL
- **Fonctionnalités** :
  - Génération de ressources Terraform AWS
  - Gestion de l'ordre des dépendances
  - Support des variables et providers

#### **Démos et utilitaires**
- `JsonFileDemo.java` : Démo de génération depuis un fichier JSON
- `CloudInfraGenDemo.java` : Démo complète avec infrastructure exemple
- `pom.xml` : Configuration Maven avec dépendances EMF, Jackson, JUnit

#### **Classes générées par EMF**
- `src/main/java/cloudinfragen/` : Interfaces du métamodèle (Infrastructure, VPC, Subnet, etc.)
- `src/main/java/cloudinfragen/impl/` : Implémentations des classes du métamodèle

### 🎨 Extension VS Code (Interface utilisateur)

#### **Point d'entrée** - `vscode-extension/src/extension.ts`
- **Rôle** : Initialise l'extension et enregistre les providers (CodeLens, webview, etc.)
- **Commandes** : Génération depuis JSON/NLP, validation setup, split view

#### **Parser NLP** - `vscode-extension/src/nlpParser.ts`
- **Rôle** : Parse le langage naturel (fichiers `.nlp`) en JSON structuré
- **Fonctionnalités** :
  - Reconnaissance de patterns pour ressources (EC2, RDS, VPC, etc.)
  - Extraction de propriétés (name, CIDR, OS, region, etc.)
  - Support multi-cloud (AWS, Azure, GCP)
- **Note** : Parser basé sur règles (regex), améliorations possibles avec NLP avancé

#### **Backend Java** - `vscode-extension/src/javaBackend.ts`
- **Rôle** : Intégration avec le backend Java via Maven
- **Fonctionnalités** :
  - Exécution de commandes Maven (compilation, exécution)
  - Communication avec les classes Java (ModelGenerator, TerraformGenerator)
  - Gestion des erreurs et logs

#### **Interface utilisateur**
- `codeLensProvider.ts` : Boutons CodeLens "▶️ Generate Terraform" et "📊 Open Split View"
- `splitViewProvider.ts` : Vue côte-à-côte NLP/Terraform
- `statusBar.ts` : Barre d'état avec statut de génération
- `webviewProvider.ts` : Prévisualisation de l'infrastructure générée

#### **Configuration VS Code**
- `package.json` : Manifest de l'extension (commandes, languages, grammars, snippets)
- `syntaxes/nlp.tmLanguage.json` : Syntax highlighting pour fichiers `.nlp`
- `snippets/nlp.json` : Snippets pré-définis (3-tier, serverless, webapp, etc.)
- `language-configuration.json` : Configuration du langage NLP

### 📚 Documentation et exemples

- `docs/examples/` : Exemples d'infrastructures (JSON et Terraform généré)
- `vscode-extension/examples/exemple.nlp` : Exemple d'infrastructure complète en NLP
- `output/` : Fichiers Terraform générés lors des tests et démos

### 🧪 Tests

- `src/test/java/generator/ModelGeneratorTest.java` : Tests unitaires de génération de modèles
- `src/test/java/generator/EndToEndTest.java` : Tests end-to-end (JSON → Modèle → Terraform)
- **Résultat** : 16 tests passent avec succès ✅

## 💡 Utilisation

### Méthode 1 : Depuis JSON (Recommandé pour production)

```bash
# Créer un fichier input.json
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
    }
  ]
}

# Générer Terraform
mvn exec:java -Dexec.mainClass="generator.JsonFileDemo" \
  -Dexec.args="input.json output.tf"
```

### Méthode 2 : Via l'extension VS Code

1. Créer un fichier `.nlp` dans VS Code
2. Utiliser les snippets (taper `3tier` puis `Tab`)
3. Cliquer sur `▶️ Generate Terraform` (CodeLens)
4. Le code Terraform est généré automatiquement

**Exemple de fichier `.nlp`** :
```nlp
Create AWS infrastructure in us-east-1:
- VPC named main-vpc with CIDR 10.0.0.0/16
- Public subnet named public-subnet with CIDR 10.0.1.0/24
- Security group named web-sg allowing HTTP:80 and HTTPS:443
- EC2 instance named web-server in subnet public-subnet
```

### Méthode 3 : Demo intégrée

```bash
mvn exec:java -Dexec.mainClass="generator.CloudInfraGenDemo"
```

## 🎯 Types de ressources supportés

### Compute
- `ComputeInstance` (EC2, VM)
- `AutoScalingGroup`
- `ContainerService` (ECS, EKS, AKS) - partiel

### Storage
- `Volume` (EBS, Azure Disk)
- `StorageBucket` (S3, Azure Blob)
- `FileSystem` (EFS, Azure Files) - partiel

### Database
- `DatabaseInstance` (RDS, Azure SQL)
- `NoSQLDatabase` (DynamoDB, Cosmos DB) - partiel

### Network
- `VPC` / `VirtualNetwork`
- `Subnet`
- `SecurityGroup` / `NetworkSecurityGroup`
- `LoadBalancer`
- `RouteTable`
- `NetworkInterface` - partiel

### Security & Monitoring
- `IAMRole`, `IAMPolicy` - partiel
- `Secret` (Secrets Manager) - partiel
- `MonitoringService` (CloudWatch, Azure Monitor)

## 🔍 Validation

Le projet implémente une validation **fail-fast** basée sur les contraintes EMF :
- ✅ Validation des types de ressources
- ✅ Vérification des références (VPC, SecurityGroup, etc.)
- ✅ Contraintes du métamodèle (containment, cardinalités)
- ✅ Détection des attributs requis

**Exemple d'erreur détectée** :
```
IllegalArgumentException: Subnet 'test-subnet' must belong to a VPC.
```

## 🛠️ Développement

### Compiler le projet
```bash
mvn clean compile
```

### Exécuter les tests
```bash
mvn test
# Résultat attendu : 16 tests passent
```

### Développer l'extension VS Code
```bash
cd vscode-extension
npm install
npm run compile
# Puis F5 dans VS Code pour lancer en mode développement
```

## 📊 Architecture technique

### Pipeline de génération

```
┌──────────────────┐
│  Fichier .nlp    │  (Langage naturel)
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  NLP Parser      │  (TypeScript - règles regex)
│  (TypeScript)    │  → Extrait ressources et propriétés
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  JSON structuré  │  (Format intermédiaire)
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  ModelGenerator  │  (Java - EMF)
│  + Validator     │  → Crée modèle EMF validé
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Modèle EMF      │  (XMI ou en mémoire)
│  (Infrastructure)│
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ TerraformGen     │  (Java - M2T)
│                  │  → Génère code Terraform HCL
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  Fichier .tf     │  (Terraform prêt à déployer)
└──────────────────┘
```

### Technologies utilisées

- **Eclipse EMF** : Framework de modélisation pour le métamodèle
- **Maven** : Build et gestion des dépendances
- **JUnit 5** : Framework de tests
- **Jackson** : Parsing JSON
- **TypeScript/VS Code API** : Extension VS Code
- **TextMate Grammar** : Syntax highlighting pour `.nlp`

## ✅ État du projet

### Fonctionnalités complètes
- [x] Metamodel EMF complet (20+ ressources)
- [x] Génération de modèles avec validation fail-fast
- [x] Génération Terraform AWS (principal)
- [x] Extension VS Code fonctionnelle
- [x] Tests unitaires et end-to-end (16 tests ✅)
- [x] Documentation et exemples

### Améliorations possibles
- [ ] Parser NLP avancé (actuellement basé sur règles, pourrait utiliser NLP ML)
- [ ] Support multi-cloud complet (Azure, GCP - actuellement partiel)
- [ ] Prévisualisation graphique de l'architecture (diagrammes)
- [ ] Export vers d'autres IaC (Pulumi, CDK, Ansible)
- [ ] Validation Terraform intégrée (terraform validate)
- [ ] Estimation des coûts cloud
- [ ] Templates d'architecture sauvegardables
- [ ] Support Kubernetes YAML

## 🎓 Points forts du projet

1. **Architecture MDE solide** : Utilisation correcte d'EMF avec métamodèle bien défini
2. **Séparation des responsabilités** : Backend Java / Frontend TypeScript clairement séparés
3. **Validation robuste** : Contraintes EMF respectées, validation fail-fast
4. **Interface utilisateur moderne** : Extension VS Code avec CodeLens, split view, syntax highlighting
5. **Tests complets** : 16 tests couvrant les cas critiques
6. **Extensibilité** : Architecture permet d'ajouter facilement de nouveaux types de ressources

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

---

**Note** : Ce projet est prêt pour une démonstration académique. Tous les composants principaux sont implémentés, testés et documentés.
