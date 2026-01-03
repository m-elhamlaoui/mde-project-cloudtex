# CloudInfraGen VS Code Extension

Extension VS Code complète pour générer des modèles d'infrastructure cloud et du code Terraform à partir de descriptions en langage naturel.

## 🚀 Fonctionnalités

### 1. **Support du langage .nlp**
- Syntax highlighting pour les fichiers `.nlp`
- Autocomplétion intelligente pour les ressources cloud
- Validation en temps réel avec diagnostics
- Snippets pour architectures communes

### 2. **Génération Terraform**
- Génération directe depuis fichiers `.nlp`
- Support JSON pour intégration avec NLP parser
- Validation automatique du modèle EMF
- Export Terraform avec prévisualisation

### 3. **Interface utilisateur**
- CodeLens avec boutons "Generate Terraform"
- Split View NLP ↔ Terraform
- Barre d'état avec informations
- Webview de prévisualisation du modèle

### 4. **Intégration Java/Maven**
- Exécution automatique du backend Java
- Gestion des erreurs et logs détaillés
- Validation de l'environnement (Java/Maven)

## 📋 Prérequis

### Obligatoires
- **Node.js**: Version 18 ou supérieure
- **Java**: Version 17 ou supérieure (JDK)
- **Maven**: Version 3.6 ou supérieure
- **VS Code**: Version 1.74.0 ou supérieure

### Installation Java & Maven

#### Windows
```powershell
# Via Chocolatey
choco install openjdk17
choco install maven

# Ou télécharger manuellement:
# Java: https://adoptium.net/
# Maven: https://maven.apache.org/download.cgi
```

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
