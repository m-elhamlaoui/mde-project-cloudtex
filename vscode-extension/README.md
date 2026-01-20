# CloudInfraGen VS Code Extension

> **Generate cloud infrastructure models and Terraform code from natural language descriptions**

A professional-grade VS Code extension that transforms natural language descriptions of cloud infrastructure into validated EMF models and production-ready Terraform code using Model-Driven Engineering (MDE) principles.

![CloudInfraGen Extension](https://img.shields.io/badge/CloudInfraGen-1.0.0-blue?style=flat-square)
![VS Code](https://img.shields.io/badge/VS%20Code-1.74.0+-green?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

## ✨ Key Features

### 🎯 Smart Generation
- **NLP to Terraform Pipeline**: Parse natural language → Structured JSON → EMF Model → Terraform Code
- **Multi-Cloud Support**: AWS, Azure, GCP (extensible architecture)
- **CodeLens Integration**: Quick action buttons for generation and split-view
- **Real-time Validation**: Inline diagnostics and error detection while you type

### 🖼️ Rich User Interface
- **Split View**: Side-by-side comparison of NLP input and generated Terraform
- **Infrastructure Preview**: Visual panel showing generated resources
- **Status Bar Integration**: Real-time generation status and resource counts
- **Progress Indicators**: Detailed progress tracking for long operations

### 🛠️ Development Experience
- **Syntax Highlighting**: Custom `.nlp` language with full syntax support
- **Auto-completion**: 50+ resource types, attributes, providers, and keywords
- **Error Diagnostics**: Smart validation with actionable suggestions
- **Code Snippets**: Pre-built patterns for common infrastructure configurations

### 🔐 Production Ready
- **Error Handling**: Comprehensive error messages with debugging tools
- **Configuration Management**: Flexible settings for Java, Maven, and project paths
- **Debug Logging**: Optional verbose logging for troubleshooting
- **Validation**: Setup verification to ensure all dependencies are installed

## 📋 System Requirements

### Required
- **VS Code**: 1.74.0 or later
- **Node.js**: 18+ (for extension development/packaging)
- **Java**: 17+ (for backend code generation)
- **Maven**: 3.6+ (for building Java components)

### Optional
- **Terraform**: 1.0+ (to apply generated configurations)

## 🚀 Installation

### From VS Code Marketplace
1. Open VS Code
2. Go to Extensions (Ctrl+Shift+X / Cmd+Shift+X)
3. Search for "CloudInfraGen"
4. Click Install

### From VSIX File
```bash
code --install-extension cloudinfragen-1.0.0.vsix
```

## ⚙️ Configuration

Configure CloudInfraGen via VS Code settings:

```json
{
  "cloudinfragen.javaPath": "java",                    // Path to Java executable
  "cloudinfragen.mavenPath": "mvn",                    // Path to Maven executable
  "cloudinfragen.projectPath": "../",                  // Path to CloudInfraGen Java project
  "cloudinfragen.autoFormat": true,                    // Auto-format generated Terraform
  "cloudinfragen.validateOnSave": true,                // Validate NLP files on save
  "cloudinfragen.enableDebugLogging": false            // Enable detailed debug logging
}
```

### Configuration Guide

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `javaPath` | string | `java` | Path to Java executable (use full path if not in PATH) |
| `mavenPath` | string | `mvn` | Path to Maven executable (use full path if not in PATH) |
| `projectPath` | string | `../` | Relative path to CloudInfraGen Java project root |
| `autoFormat` | boolean | `true` | Automatically format generated Terraform files |
| `validateOnSave` | boolean | `true` | Validate NLP files when they are saved |
| `enableDebugLogging` | boolean | `false` | Enable verbose logging in the output channel |

## 📖 Usage

### Quick Start

1. **Create a `.nlp` file**:
   ```nlp
   Create an AWS infrastructure with:
   - EC2 instance named web-server in us-east-1
   - RDS MySQL database named app-db
   - VPC with CIDR 10.0.0.0/16
   - Security group allowing HTTP and HTTPS
   ```

2. **Generate Terraform**:
   - Click the **Generate Terraform** CodeLens button, or
   - Use Command Palette: `CloudInfraGen: Generate Terraform`

3. **View Results**:
   - Generated Terraform file opens automatically
   - Infrastructure preview shows resource summary
   - Use **Open Split View** to see NLP and Terraform side-by-side

### Available Commands

All commands are accessible via Command Palette (Ctrl+Shift+P / Cmd+Shift+P):

| Command | Shortcut | Description |
|---------|----------|-------------|
| `CloudInfraGen: Generate Terraform` | CodeLens button | Generate Terraform from active .nlp file |
| `CloudInfraGen: Open Split View` | CodeLens button | Show NLP and Terraform side-by-side |
| `CloudInfraGen: Generate from JSON` | Command Palette | Generate from JSON input |
| `CloudInfraGen: Generate from File` | Command Palette | Generate from JSON file |
| `CloudInfraGen: Validate Setup` | Command Palette | Verify Java/Maven installation |
| `CloudInfraGen: Show Output` | Status Bar Click | Open debug output channel |

### NLP Syntax Examples

#### AWS Infrastructure
```nlp
AWS infrastructure in us-east-1:
- Create EC2 instance with name web-server, Ubuntu OS
- Create RDS MySQL database named production-db, 20GB storage, multi-AZ enabled
- Create VPC with CIDR 10.0.0.0/16
- Create public subnet in VPC with CIDR 10.0.1.0/24
- Create security group allowing SSH on port 22, HTTP on port 80, HTTPS on port 443
```

#### Azure Infrastructure
```nlp
Microsoft Azure in eastus region:
- Deploy App Service named my-web-app
- Deploy SQL Database named customer-db
- Deploy Storage Account for application data
- Setup Virtual Network with subnet 10.0.0.0/16
- Configure Network Security Group with rules
```

#### Multi-Cloud
```nlp
Create multi-cloud infrastructure:
- AWS: EC2 instance in us-east-1
- Azure: Virtual Machine in East US
- GCP: Compute Engine in us-central1
```

### JSON Input Format

For programmatic generation, use the `Generate from JSON` command:

```json
{
  "provider": "AWS",
  "region": "us-east-1",
  "resources": [
    {
      "type": "ComputeInstance",
      "name": "web-server",
      "properties": {
        "os": "ubuntu",
        "instanceType": "t3.medium",
        "subnet": "public-subnet"
      }
    },
    {
      "type": "DatabaseInstance",
      "name": "app-db",
      "properties": {
        "engine": "mysql",
        "version": "8.0",
        "storage": 20,
        "multiAZ": true
      }
    }
  ]
}
```

## 🎓 Supported Resource Types

### Compute
- `ComputeInstance` - Virtual machines (EC2, VM, GCE)
- `ContainerService` - Kubernetes, ECS, AKS
- `Function` - Serverless functions (Lambda, Azure Functions)
- `AutoScalingGroup` - Auto scaling configurations

### Storage
- `StorageBucket` - Object storage (S3, Azure Blob, GCS)
- `Volume` - Block storage (EBS, Azure Disk)
- `FileSystem` - File storage (EFS, Azure Files)

### Database
- `DatabaseInstance` - Relational databases (RDS, SQL Server, PostgreSQL)
- `NoSQLDatabase` - Document/NoSQL databases (DynamoDB, Cosmos DB, MongoDB)

### Network
- `VPC` / `VirtualNetwork` - Virtual networks
- `Subnet` - Network subnets
- `SecurityGroup` / `NetworkSecurityGroup` - Firewall rules
- `LoadBalancer` - Load balancing
- `RouteTable` - Network routing
- `NetworkInterface` - Network adapters

### Security & Monitoring
- `IAMRole` - Identity and access management roles
- `IAMPolicy` - IAM permissions
- `Secret` - Secrets management (Secrets Manager, Key Vault)
- `MonitoringService` - Monitoring (CloudWatch, Azure Monitor)

## 🐛 Troubleshooting

### "Setup validation failed"
**Problem**: Java or Maven not found

**Solutions**:
1. Verify Java installation: `java -version`
2. Verify Maven installation: `mvn -version`
3. Update settings with full paths:
   ```json
   {
     "cloudinfragen.javaPath": "C:\\Program Files\\Java\\jdk-17\\bin\\java.exe",
     "cloudinfragen.mavenPath": "C:\\Program Files\\Maven\\bin\\mvn.cmd"
   }
   ```
4. Run `CloudInfraGen: Validate Setup` command

### "View container does not exist"
**Problem**: Extension views not appearing in sidebar

**Solution**: This is automatically fixed in v1.0.0+. If it persists:
1. Reload VS Code window (Ctrl+R / Cmd+R)
2. Check extension is enabled in Extensions panel

### "File not found" errors
**Problem**: Extension can't locate NLP or Terraform files

**Solutions**:
1. Ensure file path is correct and accessible
2. Try using "Open Split View" command instead of direct file path
3. Check file permissions

### Generation fails with Java errors
**Problem**: Error running Java backend code

**Solutions**:
1. Enable debug logging: Set `enableDebugLogging: true`
2. Run `CloudInfraGen: Show Output` to see detailed errors
3. Verify Maven project is built: `mvn clean compile` in project root
4. Check project path configuration matches actual location

### Syntax errors in .nlp files
**Problem**: Red squiggles indicating errors

**Solutions**:
1. Check NLP syntax against examples in this README
2. Ensure all resource names are properly quoted
3. Verify provider names are recognized (AWS, Azure, GCP)
4. Use auto-completion to discover valid keywords

### Performance issues
**Problem**: Extension slow or unresponsive

**Solutions**:
1. Disable debug logging if enabled
2. Close unnecessary split views
3. Reduce file size (split large NLP files)
4. Check system resources (RAM, CPU)
5. Update VS Code and extension to latest versions

## 📊 Output Files

After successful generation, the following files are created:

| File | Description |
|------|-------------|
| `infrastructure.tf` | Generated Terraform configuration |
| `infrastructure.json` | Parsed infrastructure model (JSON) |
| `infrastructure.xmi` | EMF model in XMI format (optional) |

## 🔗 Integration with Terraform

The generated Terraform files are production-ready and can be deployed immediately:

```bash
# Initialize Terraform
terraform init

# Preview changes
terraform plan

# Apply configuration
terraform apply

# Destroy resources
terraform destroy
```

## 🚀 Advanced Usage

### Programmatic Generation
Use the VS Code API to integrate CloudInfraGen into your workflow:

```typescript
import * as vscode from 'vscode';

// Generate from JSON
vscode.commands.executeCommand('cloudinfragen.generate', jsonData, outputDir);

// Generate from NLP file
vscode.commands.executeCommand('cloudinfragen.generateFromNLP', filePath);

// Open split view
vscode.commands.executeCommand('cloudinfragen.openSplitView', nlpFilePath);
```

### Custom Snippets
Add custom code snippets in `.vscode/snippets/nlp.json`:

```json
{
  "AWS Web Stack": {
    "prefix": "aws-web",
    "body": [
      "AWS infrastructure in ${1:us-east-1}:",
      "- EC2 instance named ${2:web-server}",
      "- RDS database named ${3:app-db}",
      "- VPC with CIDR ${4:10.0.0.0/16}"
    ]
  }
}
```

## 📝 Keyboard Shortcuts

| Action | Windows/Linux | macOS |
|--------|---------------|-------|
| Open Command Palette | Ctrl+Shift+P | Cmd+Shift+P |
| Generate Terraform | Click CodeLens | Click CodeLens |
| Open Split View | Click CodeLens | Click CodeLens |
| Show Output | Click Status Bar | Click Status Bar |
| Reload Extension | Ctrl+R | Cmd+R |

## 🤝 Contributing

This is a research/educational project. To contribute:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Make changes and test thoroughly
4. Commit with clear messages: `git commit -m "Add feature description"`
5. Push and create a Pull Request

### Development Setup
```bash
# Install dependencies
npm install

# Compile TypeScript
npm run compile

# Run tests
npm test

# Build extension package
npm run package
```

## 📄 License

MIT License - See LICENSE file for details

## 🔗 Links

- **Project Repository**: [CloudInfraGen on GitHub](https://github.com/yourusername/cloudinfragen)
- **Main Project**: CloudInfraGen Java Backend
- **VS Code Marketplace**: CloudInfraGen Extension

## ❓ FAQ

### Q: Can I use this for production infrastructure?
**A**: The generated Terraform is production-ready, but always review and test in a staging environment first. The NLP-to-infrastructure translation may need refinement for complex setups.

### Q: What's the difference between NLP and JSON input?
**A**: NLP input uses natural language descriptions (flexible but may need refinement). JSON input is structured and deterministic. Use JSON for programmatic integration, NLP for interactive design.

### Q: Can I edit generated Terraform files?
**A**: Yes! Generated Terraform is valid and can be edited manually. However, re-running generation will overwrite changes (use version control to track modifications).

### Q: Does it support Kubernetes YAML generation?
**A**: Currently supports Terraform. Kubernetes/YAML support planned for future versions.

### Q: How do I report bugs?
**A**: Open an issue on GitHub with:
1. VS Code version
2. Extension version
3. Error message and steps to reproduce
4. NLP/JSON input that caused the issue

### Q: Is there CLI support?
**A**: The VS Code extension is the primary interface. For CLI usage, use the underlying Java project directly with Maven.

## 📞 Support

- **Issues & Bugs**: GitHub Issues
- **Feature Requests**: GitHub Discussions
- **Documentation**: This README and inline help
- **Questions**: Stack Overflow (tag: cloudinfragen)

## 🎉 Acknowledgments

Built with:
- VS Code Extension API
- Eclipse EMF (Ecore)
- Apache Maven
- Java 17+

Special thanks to the VS Code team for excellent documentation and the open-source community for inspiration.

---

**Happy Infrastructure Generation!** 🚀

Last Updated: January 2026  
Version: 1.0.0

#### macOS
```bash
# Via Homebrew
brew install openjdk@17
brew install maven
```

#### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install openjdk-17-jdk maven
```

### Vérification de l'installation
```bash
java -version    # Devrait afficher Java 17+
mvn -version     # Devrait afficher Maven 3.6+
```

## 🔧 Installation de l'extension

### Depuis le code source

1. **Cloner le projet**
```bash
git clone https://github.com/m-elhamlaoui/mde-project-cloudtex.git
cd mde-project-cloudtex/vscode-extension
```

2. **Installer les dépendances**
```bash
npm install
```

3. **Compiler l'extension**
```bash
npm run compile
```

4. **Lancer en mode développement**
```bash
# Ouvrir dans VS Code
code .

# Puis appuyer sur F5 pour lancer une nouvelle fenêtre avec l'extension
```

### Package VSIX (pour distribution)

1. **Créer le package**
```bash
npm run package
```

2. **Installer le package**
```bash
code --install-extension cloudinfragen-0.1.0.vsix
```

## ⚙️ Configuration

### Paramètres de l'extension

Ouvrir les paramètres VS Code (`Ctrl+,` ou `Cmd+,`) et rechercher "CloudInfraGen" :

| Paramètre | Description | Défaut |
|-----------|-------------|--------|
| `cloudinfragen.javaPath` | Chemin vers l'exécutable Java | `java` |
| `cloudinfragen.mavenPath` | Chemin vers l'exécutable Maven | `mvn` |
| `cloudinfragen.projectPath` | Chemin vers le projet Java CloudInfraGen | `${workspaceFolder}/..` |

### Configuration dans settings.json

```json
{
  "cloudinfragen.javaPath": "java",
  "cloudinfragen.mavenPath": "mvn",
  "cloudinfragen.projectPath": "${workspaceFolder}/.."
}
```

### Structure du projet attendue

```
workspace/
├── cloudinfragen/              # Projet Java
│   ├── src/
│   ├── pom.xml
│   └── ...
└── vscode-extension/           # Extension VS Code
    ├── src/
    ├── package.json
    └── ...
```

## 📖 Utilisation

### 1. Créer un fichier .nlp

Créer un fichier `infrastructure.nlp` :

```nlp
Create a 3-tier architecture with:

1. Web tier:
   - Load balancer: app-lb
   - EC2 instances: web-servers
   - Security group: web-sg (allow HTTP:80, HTTPS:443)

2. Application tier:
   - EC2 instances: app-servers
   - Security group: app-sg (allow from web tier)

3. Database tier:
   - RDS database: app-db (MySQL 8.0)
   - Security group: db-sg (allow from app tier)

4. Network:
   - VPC: main-vpc (10.0.0.0/16)
   - Public subnet: public-subnet (10.0.1.0/24)
   - Private subnet: private-subnet (10.0.2.0/24)

Region: us-east-1
Provider: AWS
```

### 2. Utiliser l'autocomplétion

Commencer à taper et l'autocomplétion suggère :
- Types de ressources (VPC, EC2, RDS, Lambda, S3...)
- Providers (AWS, Azure, GCP)
- Attributs (name, region, CIDR, size...)
- Mots-clés (create, add, deploy, configure...)

### 3. Utiliser les snippets

Taper le préfixe et appuyer sur `Tab` :

| Préfixe | Description |
|---------|-------------|
| `3tier` | Architecture 3-tier complète |
| `serverless` | Architecture serverless |
| `microservices` | Architecture microservices |
| `webapp` | Application web simple |
| `vpc` | VPC seul |
| `ec2` | Instance EC2 |
| `rds` | Base de données RDS |
| `lambda` | Fonction Lambda |
| `s3` | Bucket S3 |

### 4. Générer le Terraform

**Méthode 1: CodeLens** (recommandé)
- Cliquer sur `▶️ Generate Terraform` en haut du fichier

**Méthode 2: Palette de commandes**
- Ouvrir la palette (`Ctrl+Shift+P` ou `Cmd+Shift+P`)
- Taper "Generate Terraform"

**Méthode 3: Depuis JSON**
- Palette → "Generate Infrastructure from JSON"
- Entrer le JSON directement

### 5. Voir le résultat

Après génération, trois options :
1. **Open Terraform File** : Ouvre le fichier `.tf` généré
2. **Open Split View** : Affiche NLP et Terraform côte à côte
3. **Open Output** : Affiche les logs détaillés

### 6. Split View

Le Split View affiche :
- **Gauche** : Code source NLP
- **Droite** : Terraform généré avec boutons :
  - `Open File` : Ouvre dans l'éditeur
  - `Copy` : Copie dans le presse-papiers

## 🎨 Commandes disponibles

| Commande | Description | Raccourci |
|----------|-------------|-----------|
| `Generate Infrastructure from JSON` | Génération depuis JSON saisi | - |
| `Generate Infrastructure from File` | Génération depuis fichier JSON | - |
| `Generate Terraform` | Génération depuis fichier .nlp | CodeLens |
| `Open Split View` | Ouvre la vue fractionnée | CodeLens |
| `Validate Java/Maven Setup` | Vérifie l'environnement | - |
| `Show Output Channel` | Affiche les logs | - |

## 🐛 Diagnostics et validation

L'extension valide automatiquement les fichiers `.nlp` et affiche :

- **Avertissements** (jaune) : 
  - Références potentiellement non définies
  - Attributs manquants recommandés

- **Informations** (bleu) :
  - Suggestions d'amélioration
  - Bonnes pratiques

Exemple :
```nlp
Create EC2 instance: web-server
Security groups: web-sg  # ⚠️ "web-sg" may not be defined
```

## 📊 Barre d'état

La barre d'état affiche en temps réel :

| Icône | État | Informations |
|-------|------|--------------|
| `☁️ CloudInfraGen` | Inactif | Extension prête |
| `🔄 Generating...` | En cours | Génération en cours |
| `✅ Generated` | Succès | Génération réussie |
| `❌ Generation Failed` | Erreur | Génération échouée |

Après succès, affiche aussi :
- Provider utilisé (AWS/Azure/GCP)
- Nombre de ressources créées

## 🔍 Dépannage

### Problème : "Java not found"

**Solution** :
1. Vérifier l'installation : `java -version`
2. Configurer le chemin dans les paramètres :
```json
{
  "cloudinfragen.javaPath": "/path/to/java"
}
```

### Problème : "Maven not found"

**Solution** :
1. Vérifier l'installation : `mvn -version`
2. Configurer le chemin dans les paramètres :
```json
{
  "cloudinfragen.mavenPath": "/path/to/mvn"
}
```

### Problème : "Project path does not exist"

**Solution** :
1. Vérifier la structure du workspace
2. Configurer le chemin correct :
```json
{
  "cloudinfragen.projectPath": "/absolute/path/to/cloudinfragen"
}
```

### Problème : "pom.xml not found"

**Solution** :
1. S'assurer que `pom.xml` existe dans le projet Java
2. Vérifier que le chemin pointe vers la racine du projet

### Voir les logs détaillés

1. Ouvrir l'Output panel : `View` → `Output`
2. Sélectionner "CloudInfraGen" dans le menu déroulant
3. Ou cliquer sur la barre d'état CloudInfraGen

### Valider l'environnement

Exécuter la commande : `CloudInfraGen: Validate Java/Maven Setup`

Cela vérifie :
- ✅ Java installé et accessible
- ✅ Maven installé et accessible
- ✅ Projet CloudInfraGen trouvé
- ✅ pom.xml présent

## 📝 Format JSON d'entrée

L'extension accepte le format JSON suivant :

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
      "type": "ComputeInstance",
      "name": "web-server",
      "os": "linux",
      "subnet": "public-subnet",
      "securityGroups": ["web-sg"]
    }
  ]
}
```

### Types de ressources supportés

- **Compute** : ComputeInstance, AutoScalingGroup, ContainerService, Function
- **Storage** : Volume, StorageBucket, FileSystem
- **Database** : DatabaseInstance, NoSQLDatabase
- **Network** : VPC, Subnet, SecurityGroup, LoadBalancer, RouteTable, NetworkInterface
- **Security** : IAMRole, IAMPolicy, Secret
- **Monitoring** : MonitoringService

## 🧪 Tests

### Tests manuels

1. **Test basic** :
```bash
# Créer un fichier test.nlp
echo "Create VPC: test-vpc (10.0.0.0/16)" > test.nlp

# Générer via CodeLens ou commande
```

2. **Test avec snippet** :
```
# Dans un fichier .nlp
# Taper "3tier" et Tab
# Puis générer
```

### Tests automatisés

```bash
npm test
```

## 🤝 Contribution

### Développement

1. Fork le projet
2. Créer une branche : `git checkout -b feature/ma-feature`
3. Faire les modifications
4. Compiler : `npm run compile`
5. Tester : Appuyer sur F5
6. Commit : `git commit -m "Add feature"`
7. Push : `git push origin feature/ma-feature`
8. Créer une Pull Request

### Structure du code

```
vscode-extension/
├── src/
│   ├── extension.ts           # Point d'entrée
│   ├── javaBackend.ts        # Intégration Java/Maven
│   ├── codeLensProvider.ts   # CodeLens pour .nlp
│   ├── splitViewProvider.ts  # Vue fractionnée
│   ├── statusBar.ts          # Barre d'état
│   └── webviewProvider.ts    # Prévisualisation
├── syntaxes/
│   └── nlp.tmLanguage.json   # Grammaire TextMate
├── snippets/
│   └── nlp.json              # Snippets
├── media/
│   ├── preview.css           # Styles webview
│   └── preview.js            # Scripts webview
├── examples/
│   └── example.nlp           # Exemple
└── package.json              # Manifest
```

## 📄 Licence

MIT License - voir LICENSE pour plus de détails

## 👥 Auteurs

- Mohamed EL HAMLAOUI (@m-elhamlaoui)

## 🔗 Liens

- [Repository GitHub](https://github.com/m-elhamlaoui/mde-project-cloudtex)
- [Documentation complète](https://github.com/m-elhamlaoui/mde-project-cloudtex/wiki)
- [Issues](https://github.com/m-elhamlaoui/mde-project-cloudtex/issues)

## 📈 Roadmap

- [ ] Parser NLP complet (actuellement nécessite JSON)
- [ ] Support multi-cloud avancé
- [ ] Prévisualisation graphique de l'architecture
- [ ] Export vers d'autres IaC (Pulumi, CDK)
- [ ] Intégration CI/CD
- [ ] Templates d'architecture sauvegardables
- [ ] Validation Terraform intégrée
- [ ] Estimation des coûts

## ❓ FAQ

**Q: L'extension fonctionne-t-elle sans le projet Java ?**
R: Non, le backend Java est requis pour la génération de Terraform.

**Q: Puis-je utiliser Python au lieu de Java ?**
R: Actuellement non, mais un backend Python est dans la roadmap.

**Q: Le parsing NLP est-il fonctionnel ?**
R: Le format NLP est supporté pour l'édition, mais la génération nécessite encore du JSON.

**Q: Quel OS est supporté ?**
R: Windows, macOS et Linux sont tous supportés.

**Q: L'extension fonctionne-t-elle offline ?**
R: Oui, une fois Java/Maven installés, tout fonctionne offline.

---

**Note** : Cette extension est en développement actif. Vos retours et contributions sont les bienvenus !
