import { ParsedInfrastructure, ParsedResource } from './nlpParser';

export interface ValidationError {
    resource: string;
    field: string;
    message: string;
    severity: 'error' | 'warning';
}

export interface ValidationResult {
    valid: boolean;
    errors: ValidationError[];
    warnings: ValidationError[];
}

export class InfrastructureValidator {
    private errors: ValidationError[] = [];
    private warnings: ValidationError[] = [];
    private resourceNames: Map<string, Set<string>> = new Map();

    public validate(infrastructure: ParsedInfrastructure): ValidationResult {
        this.errors = [];
        this.warnings = [];
        this.resourceNames = new Map();

        // Build resource name index
        this.buildResourceIndex(infrastructure.resources);

        // Validate each resource
        for (const resource of infrastructure.resources) {
            this.validateResource(resource);
        }

        return {
            valid: this.errors.length === 0,
            errors: this.errors,
            warnings: this.warnings
        };
    }

    private buildResourceIndex(resources: ParsedResource[]) {
        for (const resource of resources) {
            if (!this.resourceNames.has(resource.type)) {
                this.resourceNames.set(resource.type, new Set());
            }
            this.resourceNames.get(resource.type)!.add(resource.name);
        }
    }

    private validateResource(resource: ParsedResource) {
        switch (resource.type) {
            case 'VPC':
                this.validateVPC(resource);
                break;
            case 'Subnet':
                this.validateSubnet(resource);
                break;
            case 'SecurityGroup':
                this.validateSecurityGroup(resource);
                break;
            case 'ComputeInstance':
                this.validateComputeInstance(resource);
                break;
            case 'AutoScalingGroup':
                this.validateAutoScalingGroup(resource);
                break;
            case 'LoadBalancer':
                this.validateLoadBalancer(resource);
                break;
            case 'DatabaseInstance':
                this.validateDatabaseInstance(resource);
                break;
            case 'StorageBucket':
                this.validateStorageBucket(resource);
                break;
        }
    }

    private validateVPC(resource: ParsedResource) {
        // cidrBlock is REQUIRED
        if (!resource.cidrBlock) {
            this.addError(resource.name, 'cidrBlock', 'VPC must have a cidrBlock (e.g., "10.0.0.0/16")');
        } else {
            // Validate CIDR format
            if (!this.isValidCIDR(resource.cidrBlock)) {
                this.addError(resource.name, 'cidrBlock', `Invalid CIDR block format: ${resource.cidrBlock}`);
            }
        }

        // Warn if DNS settings are missing
        if (resource.enableDnsSupport === undefined) {
            this.addWarning(resource.name, 'enableDnsSupport', 'Consider explicitly setting enableDnsSupport (default: true)');
        }
        if (resource.enableDnsHostnames === undefined) {
            this.addWarning(resource.name, 'enableDnsHostnames', 'Consider explicitly setting enableDnsHostnames (default: true)');
        }
    }

    private validateSubnet(resource: ParsedResource) {
        // cidr is REQUIRED
        if (!resource.cidr) {
            this.addError(resource.name, 'cidr', 'Subnet must have a cidr (e.g., "10.0.1.0/24")');
        } else if (!this.isValidCIDR(resource.cidr)) {
            this.addError(resource.name, 'cidr', `Invalid CIDR block format: ${resource.cidr}`);
        }

        // vpc is REQUIRED
        if (!resource.vpc) {
            this.addError(resource.name, 'vpc', 'Subnet must reference a VPC');
        } else if (!this.resourceExists('VPC', resource.vpc)) {
            this.addError(resource.name, 'vpc', `Referenced VPC '${resource.vpc}' does not exist`);
        }

        // typeSubnet is REQUIRED
        if (!resource.typeSubnet) {
            this.addError(resource.name, 'typeSubnet', 'Subnet must have a typeSubnet (public or private)');
        } else if (!['public', 'private'].includes(resource.typeSubnet.toLowerCase())) {
            this.addWarning(resource.name, 'typeSubnet', `typeSubnet '${resource.typeSubnet}' should be 'public' or 'private'`);
        }

        // Warn if availability zone is missing
        if (!resource.availabilityZone) {
            this.addWarning(resource.name, 'availabilityZone', 'Consider specifying an availabilityZone for better control');
        }
    }

    private validateSecurityGroup(resource: ParsedResource) {
        // vpc is REQUIRED
        if (!resource.vpc) {
            this.addError(resource.name, 'vpc', 'SecurityGroup must reference a VPC');
        } else if (!this.resourceExists('VPC', resource.vpc)) {
            this.addError(resource.name, 'vpc', `Referenced VPC '${resource.vpc}' does not exist`);
        }

        // Warn if no rules defined
        if (!resource.inboundRules || resource.inboundRules.length === 0) {
            this.addWarning(resource.name, 'inboundRules', 'SecurityGroup has no inbound rules - instances may not be accessible');
        }

        if (!resource.outboundRules || resource.outboundRules.length === 0) {
            this.addWarning(resource.name, 'outboundRules', 'SecurityGroup has no outbound rules - instances may not reach external services');
        }
    }

    private validateComputeInstance(resource: ParsedResource) {
        // subnet is REQUIRED
        if (!resource.subnet) {
            this.addError(resource.name, 'subnet', 'ComputeInstance must reference a subnet');
        } else if (!this.resourceExists('Subnet', resource.subnet)) {
            this.addError(resource.name, 'subnet', `Referenced Subnet '${resource.subnet}' does not exist`);
        }

        // securityGroups is REQUIRED (at least one)
        if (!resource.securityGroups || resource.securityGroups.length === 0) {
            this.addError(resource.name, 'securityGroups', 'ComputeInstance must have at least one security group');
        } else {
            // Validate each security group exists
            for (const sgName of resource.securityGroups) {
                if (!this.resourceExists('SecurityGroup', sgName)) {
                    this.addError(resource.name, 'securityGroups', `Referenced SecurityGroup '${sgName}' does not exist`);
                }
            }
        }

        // Warn if OS is missing
        if (!resource.os) {
            this.addWarning(resource.name, 'os', 'Consider specifying an OS (e.g., "linux", "windows")');
        }

        // Warn if keypair is missing
        if (!resource.keypair) {
            this.addWarning(resource.name, 'keypair', 'Consider specifying a keypair for SSH access');
        }
    }

    private validateAutoScalingGroup(resource: ParsedResource) {
        // minSize is REQUIRED
        if (resource.minSize === undefined || resource.minSize === null) {
            this.addError(resource.name, 'minSize', 'AutoScalingGroup must have minSize');
        } else if (resource.minSize < 0) {
            this.addError(resource.name, 'minSize', 'minSize cannot be negative');
        }

        // maxSize is REQUIRED
        if (resource.maxSize === undefined || resource.maxSize === null) {
            this.addError(resource.name, 'maxSize', 'AutoScalingGroup must have maxSize');
        } else if (resource.maxSize < 1) {
            this.addError(resource.name, 'maxSize', 'maxSize must be at least 1');
        }

        // Validate min <= max
        if (resource.minSize !== undefined && resource.maxSize !== undefined && resource.minSize > resource.maxSize) {
            this.addError(resource.name, 'minSize/maxSize', `minSize (${resource.minSize}) cannot be greater than maxSize (${resource.maxSize})`);
        }

        // template is REQUIRED
        if (!resource.template) {
            this.addError(resource.name, 'template', 'AutoScalingGroup must reference a ComputeInstance template');
        } else if (!this.resourceExists('ComputeInstance', resource.template)) {
            this.addError(resource.name, 'template', `Referenced ComputeInstance template '${resource.template}' does not exist`);
        }

        // subnets is REQUIRED (at least one)
        if (!resource.subnets || resource.subnets.length === 0) {
            this.addError(resource.name, 'subnets', 'AutoScalingGroup must have at least one subnet');
        } else {
            for (const subnetName of resource.subnets) {
                if (!this.resourceExists('Subnet', subnetName)) {
                    this.addError(resource.name, 'subnets', `Referenced Subnet '${subnetName}' does not exist`);
                }
            }
        }

        // securityGroups is REQUIRED (at least one)
        if (!resource.securityGroups || resource.securityGroups.length === 0) {
            this.addError(resource.name, 'securityGroups', 'AutoScalingGroup must have at least one security group');
        } else {
            for (const sgName of resource.securityGroups) {
                if (!this.resourceExists('SecurityGroup', sgName)) {
                    this.addError(resource.name, 'securityGroups', `Referenced SecurityGroup '${sgName}' does not exist`);
                }
            }
        }

        // Warn about desiredCapacity
        if (resource.desiredCapacity === undefined) {
            this.addWarning(resource.name, 'desiredCapacity', 'Consider setting desiredCapacity (will default to minSize)');
        } else if (resource.minSize !== undefined && resource.maxSize !== undefined) {
            if (resource.desiredCapacity < resource.minSize || resource.desiredCapacity > resource.maxSize) {
                this.addError(resource.name, 'desiredCapacity', 
                    `desiredCapacity (${resource.desiredCapacity}) must be between minSize (${resource.minSize}) and maxSize (${resource.maxSize})`);
            }
        }
    }

    private validateLoadBalancer(resource: ParsedResource) {
        // vpc is REQUIRED
        if (!resource.vpc) {
            this.addError(resource.name, 'vpc', 'LoadBalancer must reference a VPC');
        } else if (!this.resourceExists('VPC', resource.vpc)) {
            this.addError(resource.name, 'vpc', `Referenced VPC '${resource.vpc}' does not exist`);
        }

        // subnets is REQUIRED (at least one)
        if (!resource.subnets || resource.subnets.length === 0) {
            this.addError(resource.name, 'subnets', 'LoadBalancer must have at least one subnet');
        } else {
            for (const subnetName of resource.subnets) {
                if (!this.resourceExists('Subnet', subnetName)) {
                    this.addError(resource.name, 'subnets', `Referenced Subnet '${subnetName}' does not exist`);
                }
            }
        }

        // Warn if type is missing
        if (!resource.lbType && !resource.type) {
            this.addWarning(resource.name, 'type', 'Consider specifying LoadBalancer type (application, network, gateway)');
        }

        // Warn if no targets
        const hasTargets = (resource.instances && resource.instances.length > 0) || 
                          (resource.autoScalingGroups && resource.autoScalingGroups.length > 0);
        if (!hasTargets) {
            this.addWarning(resource.name, 'instances/autoScalingGroups', 
                'LoadBalancer has no target instances or AutoScaling groups - it will not route traffic');
        }
    }

    private validateDatabaseInstance(resource: ParsedResource) {
        // engine is REQUIRED
        if (!resource.engine) {
            this.addError(resource.name, 'engine', 'DatabaseInstance must have an engine (e.g., "mysql", "postgres")');
        }

        // storageSize is REQUIRED
        if (resource.storageSize === undefined || resource.storageSize === null) {
            this.addError(resource.name, 'storageSize', 'DatabaseInstance must have storageSize (in GB)');
        } else if (resource.storageSize < 20) {
            this.addWarning(resource.name, 'storageSize', 'storageSize is less than 20 GB - consider increasing for production');
        }

        // Warn if subnet is missing
        if (!resource.subnet) {
            this.addWarning(resource.name, 'subnet', 'DatabaseInstance should reference a subnet (will use default)');
        } else if (!this.resourceExists('Subnet', resource.subnet)) {
            this.addError(resource.name, 'subnet', `Referenced Subnet '${resource.subnet}' does not exist`);
        }

        // Warn if security groups are missing
        if (!resource.securityGroups || resource.securityGroups.length === 0) {
            this.addWarning(resource.name, 'securityGroups', 'DatabaseInstance should have security groups for access control');
        }

        // Warn about multiAZ for production
        if (resource.multiAZ === false || resource.multiAZ === undefined) {
            this.addWarning(resource.name, 'multiAZ', 'Consider enabling multiAZ for high availability in production');
        }
    }

    private validateStorageBucket(resource: ParsedResource) {
        // Warn about security settings
        if (resource.publicAccess === true) {
            this.addWarning(resource.name, 'publicAccess', 'Public access is enabled - ensure this is intentional for security');
        }

        if (resource.encrypted === false) {
            this.addWarning(resource.name, 'encrypted', 'Encryption is disabled - consider enabling for data protection');
        }

        if (resource.versioning === false) {
            this.addWarning(resource.name, 'versioning', 'Versioning is disabled - consider enabling for data recovery');
        }
    }

    private resourceExists(type: string, name: string): boolean {
        return this.resourceNames.has(type) && this.resourceNames.get(type)!.has(name);
    }

    private isValidCIDR(cidr: string): boolean {
        // Basic CIDR validation (IPv4)
        const cidrPattern = /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/;
        if (!cidrPattern.test(cidr)) {
            return false;
        }

        const [ip, mask] = cidr.split('/');
        const octets = ip.split('.').map(Number);
        const maskNum = Number(mask);

        // Validate octets (0-255)
        if (octets.some(octet => octet < 0 || octet > 255)) {
            return false;
        }

        // Validate mask (0-32)
        if (maskNum < 0 || maskNum > 32) {
            return false;
        }

        return true;
    }

    private addError(resource: string, field: string, message: string) {
        this.errors.push({ resource, field, message, severity: 'error' });
    }

    private addWarning(resource: string, field: string, message: string) {
        this.warnings.push({ resource, field, message, severity: 'warning' });
    }
}