/**
 * JSON Validator for infrastructure JSON
 */

export interface ValidationResult {
    valid: boolean;
    errors: string[];
    warnings: string[];
    normalized: any;
}

/**
 * Validate infrastructure JSON structure and references
 * @param obj The JSON object to validate
 * @returns Validation result with errors, warnings, and normalized copy (without mutating input)
 */
export function validateInfraJson(obj: any): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check if obj is an object
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
        errors.push('Root must be an object');
        return { valid: false, errors, warnings, normalized: null };
    }

    // Create a deep copy to normalize without mutating input
    let normalized: any;
    try {
        normalized = JSON.parse(JSON.stringify(obj));
    } catch {
        normalized = obj; // Fallback if JSON serialization fails
    }

    // Required: provider
    if (!obj.provider || typeof obj.provider !== 'string') {
        errors.push('Missing required field: provider (string)');
    }

    // Required: resources array
    if (!normalized.resources) {
        errors.push('Missing required field: resources (array)');
        return { valid: false, errors, warnings, normalized: null };
    }

    if (!Array.isArray(normalized.resources)) {
        errors.push('resources must be an array');
        return { valid: false, errors, warnings, normalized: null };
    }

    if (normalized.resources.length === 0) {
        warnings.push('resources array is empty');
    }

    // Build resource map by type and name for reference checking
    const resourceMap: { [type: string]: { [name: string]: any } } = {};

    // Validate each resource
    normalized.resources.forEach((resource: any, index: number) => {
        if (!resource || typeof resource !== 'object') {
            errors.push(`Resource ${index}: must be an object`);
            return;
        }

        // Required: type (string)
        if (!resource.type || typeof resource.type !== 'string') {
            errors.push(`Resource ${index}: missing required field 'type' (string)`);
            return;
        }

        // Required: name (string)
        if (!resource.name || typeof resource.name !== 'string') {
            errors.push(`Resource ${index} (${resource.type || 'unknown'}): missing required field 'name' (string)`);
            return;
        }

        const resourceType = resource.type;
        const resourceName = resource.name;

        // Normalize array fields (modifies normalized copy)
        normalizeArrayFields(resource);

        // Build resource map for reference checking
        if (!resourceMap[resourceType]) {
            resourceMap[resourceType] = {};
        }
        resourceMap[resourceType][resourceName] = resource;

        // Validate references based on resource type
        validateResourceReferences(resource, resourceMap, errors, warnings, index);
    });

    // Final validation: check all references exist
    normalized.resources.forEach((resource: any, index: number) => {
        if (!resource || !resource.type || !resource.name) return;

        validateReferencesExist(resource, resourceMap, errors, warnings, index);
    });

    return {
        valid: errors.length === 0,
        errors,
        warnings,
        normalized: normalized
    };
}

/**
 * Normalize array fields: ensure securityGroups, subnets, inboundRules, outboundRules are arrays if present
 */
function normalizeArrayFields(resource: any) {
    const arrayFields = ['securityGroups', 'subnets', 'inboundRules', 'outboundRules'];

    arrayFields.forEach(field => {
        if (resource[field] !== undefined && resource[field] !== null) {
            if (!Array.isArray(resource[field])) {
                resource[field] = [resource[field]];
            }
        }
    });
}

/**
 * Validate resource references based on resource type
 */
function validateResourceReferences(
    resource: any,
    resourceMap: { [type: string]: { [name: string]: any } },
    errors: string[],
    warnings: string[],
    index: number
) {
    const type = resource.type;
    const name = resource.name;

    switch (type) {
        case 'Subnet':
            // Subnet should reference a VPC
            if (resource.vpc) {
                if (typeof resource.vpc !== 'string') {
                    errors.push(`Resource ${index} (Subnet '${name}'): vpc must be a string (resource name)`);
                }
            }
            break;

        case 'ComputeInstance':
            // ComputeInstance should reference subnet and securityGroups
            if (resource.subnet) {
                if (typeof resource.subnet !== 'string') {
                    errors.push(`Resource ${index} (ComputeInstance '${name}'): subnet must be a string (resource name)`);
                }
            }
            if (resource.securityGroups) {
                if (!Array.isArray(resource.securityGroups)) {
                    errors.push(`Resource ${index} (ComputeInstance '${name}'): securityGroups must be an array`);
                } else {
                    resource.securityGroups.forEach((sg: any, sgIdx: number) => {
                        if (typeof sg !== 'string') {
                            errors.push(`Resource ${index} (ComputeInstance '${name}'): securityGroups[${sgIdx}] must be a string (resource name)`);
                        }
                    });
                }
            }
            break;

        case 'SecurityGroup':
            // SecurityGroup may reference a VPC
            if (resource.vpc && typeof resource.vpc !== 'string') {
                errors.push(`Resource ${index} (SecurityGroup '${name}'): vpc must be a string (resource name)`);
            }
            break;

        case 'AutoScalingGroup':
            // AutoScalingGroup may reference subnets and securityGroups
            if (resource.subnets && !Array.isArray(resource.subnets)) {
                errors.push(`Resource ${index} (AutoScalingGroup '${name}'): subnets must be an array`);
            }
            if (resource.securityGroups && !Array.isArray(resource.securityGroups)) {
                errors.push(`Resource ${index} (AutoScalingGroup '${name}'): securityGroups must be an array`);
            }
            break;

        case 'LoadBalancer':
            // LoadBalancer may reference vpc, subnets, and securityGroups
            if (resource.vpc && typeof resource.vpc !== 'string') {
                errors.push(`Resource ${index} (LoadBalancer '${name}'): vpc must be a string (resource name)`);
            }
            if (resource.subnets && !Array.isArray(resource.subnets)) {
                errors.push(`Resource ${index} (LoadBalancer '${name}'): subnets must be an array`);
            }
            if (resource.securityGroups && !Array.isArray(resource.securityGroups)) {
                errors.push(`Resource ${index} (LoadBalancer '${name}'): securityGroups must be an array`);
            }
            break;

        case 'DatabaseInstance':
            // DatabaseInstance may reference subnet and securityGroups
            if (resource.subnet && typeof resource.subnet !== 'string') {
                errors.push(`Resource ${index} (DatabaseInstance '${name}'): subnet must be a string (resource name)`);
            }
            if (resource.securityGroups && !Array.isArray(resource.securityGroups)) {
                errors.push(`Resource ${index} (DatabaseInstance '${name}'): securityGroups must be an array`);
            }
            break;
    }
}

/**
 * Validate that all references point to existing resources
 */
function validateReferencesExist(
    resource: any,
    resourceMap: { [type: string]: { [name: string]: any } },
    errors: string[],
    warnings: string[],
    index: number
) {
    const type = resource.type;
    const name = resource.name;

    switch (type) {
        case 'Subnet':
            if (resource.vpc && typeof resource.vpc === 'string') {
                const vpcName = resource.vpc;
                if (!resourceMap['VPC'] || !resourceMap['VPC'][vpcName]) {
                    errors.push(`Resource ${index} (Subnet '${name}'): references VPC '${vpcName}' which does not exist`);
                }
            }
            break;

        case 'ComputeInstance':
            if (resource.subnet && typeof resource.subnet === 'string') {
                const subnetName = resource.subnet;
                if (!resourceMap['Subnet'] || !resourceMap['Subnet'][subnetName]) {
                    errors.push(`Resource ${index} (ComputeInstance '${name}'): references Subnet '${subnetName}' which does not exist`);
                }
            }
            if (resource.securityGroups && Array.isArray(resource.securityGroups)) {
                resource.securityGroups.forEach((sgName: string) => {
                    if (typeof sgName === 'string') {
                        if (!resourceMap['SecurityGroup'] || !resourceMap['SecurityGroup'][sgName]) {
                            errors.push(`Resource ${index} (ComputeInstance '${name}'): references SecurityGroup '${sgName}' which does not exist`);
                        }
                    }
                });
            }
            break;

        case 'SecurityGroup':
            if (resource.vpc && typeof resource.vpc === 'string') {
                const vpcName = resource.vpc;
                if (!resourceMap['VPC'] || !resourceMap['VPC'][vpcName]) {
                    warnings.push(`Resource ${index} (SecurityGroup '${name}'): references VPC '${vpcName}' which does not exist`);
                }
            }
            break;

        case 'AutoScalingGroup':
            if (resource.template && typeof resource.template === 'string') {
                const templateName = resource.template;
                if (!resourceMap['ComputeInstance'] || !resourceMap['ComputeInstance'][templateName]) {
                    errors.push(`Resource ${index} (AutoScalingGroup '${name}'): references ComputeInstance template '${templateName}' which does not exist`);
                }
            }
            if (resource.subnets && Array.isArray(resource.subnets)) {
                resource.subnets.forEach((subnetName: string) => {
                    if (typeof subnetName === 'string') {
                        if (!resourceMap['Subnet'] || !resourceMap['Subnet'][subnetName]) {
                            errors.push(`Resource ${index} (AutoScalingGroup '${name}'): references Subnet '${subnetName}' which does not exist`);
                        }
                    }
                });
            }
            if (resource.securityGroups && Array.isArray(resource.securityGroups)) {
                resource.securityGroups.forEach((sgName: string) => {
                    if (typeof sgName === 'string') {
                        if (!resourceMap['SecurityGroup'] || !resourceMap['SecurityGroup'][sgName]) {
                            errors.push(`Resource ${index} (AutoScalingGroup '${name}'): references SecurityGroup '${sgName}' which does not exist`);
                        }
                    }
                });
            }
            break;

        case 'LoadBalancer':
            if (resource.vpc && typeof resource.vpc === 'string') {
                const vpcName = resource.vpc;
                if (!resourceMap['VPC'] || !resourceMap['VPC'][vpcName]) {
                    errors.push(`Resource ${index} (LoadBalancer '${name}'): references VPC '${vpcName}' which does not exist`);
                }
            }
            if (resource.subnets && Array.isArray(resource.subnets)) {
                resource.subnets.forEach((subnetName: string) => {
                    if (typeof subnetName === 'string') {
                        if (!resourceMap['Subnet'] || !resourceMap['Subnet'][subnetName]) {
                            errors.push(`Resource ${index} (LoadBalancer '${name}'): references Subnet '${subnetName}' which does not exist`);
                        }
                    }
                });
            }
            if (resource.securityGroups && Array.isArray(resource.securityGroups)) {
                resource.securityGroups.forEach((sgName: string) => {
                    if (typeof sgName === 'string') {
                        if (!resourceMap['SecurityGroup'] || !resourceMap['SecurityGroup'][sgName]) {
                            warnings.push(`Resource ${index} (LoadBalancer '${name}'): references SecurityGroup '${sgName}' which does not exist`);
                        }
                    }
                });
            }
            break;

        case 'DatabaseInstance':
            if (resource.subnet && typeof resource.subnet === 'string') {
                const subnetName = resource.subnet;
                if (!resourceMap['Subnet'] || !resourceMap['Subnet'][subnetName]) {
                    warnings.push(`Resource ${index} (DatabaseInstance '${name}'): references Subnet '${subnetName}' which does not exist`);
                }
            }
            if (resource.securityGroups && Array.isArray(resource.securityGroups)) {
                resource.securityGroups.forEach((sgName: string) => {
                    if (typeof sgName === 'string') {
                        if (!resourceMap['SecurityGroup'] || !resourceMap['SecurityGroup'][sgName]) {
                            warnings.push(`Resource ${index} (DatabaseInstance '${name}'): references SecurityGroup '${sgName}' which does not exist`);
                        }
                    }
                });
            }
            break;
    }
}
