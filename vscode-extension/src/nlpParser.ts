import { v4 as uuidv4 } from 'uuid';

export interface ParsedResource {
    id: string;
    type: string;
    name: string;
    [key: string]: any;
}

export interface ParsedInfrastructure {
    provider: string;
    resources: ParsedResource[];
}

export class NLParser {
    private resourceMap: { [type: string]: ParsedResource[] } = {};
    private SINGLE_RESOURCE_SECTIONS = new Set([
    'VPC',
    'LoadBalancer',
    'MonitoringService'
]);

    /**
     * Canonical key normalization: trim, lower-case, remove spaces/hyphens/underscores
     * Example: "cidr block" -> "cidrblock", "CIDR-Block" -> "cidrblock", "attached to" -> "attachedto"
     */
    private canonicalKey(key: string): string {
        return key.trim().toLowerCase().replace(/[\s\-_]/g, '');
    }

    public parse(text: string): ParsedInfrastructure {
        this.resourceMap = {};
        const provider = this.extractProvider(text);
        
        // Normalize tabs to spaces before parsing
        const normalizedText = text.replace(/\t/g, '  ');
        const resources = this.extractResources(normalizedText);

        // PASS 1: Assign IDs and populate resourceMap by type
        for (const res of resources) {
            if (!res.id) res.id = uuidv4();
            if (!this.resourceMap[res.type]) this.resourceMap[res.type] = [];
            this.resourceMap[res.type].push(res);
        }

        // PASS 2: Normalize resources using populated resourceMap
        for (const res of resources) {
            this.normalizeResource(res);
        }

        // PASS 3: Resolve references and auto-fix
        this.resolveReferencesToNames(resources);
        this.autoFixReferences(resources);

        return { provider, resources };
    }

    private extractProvider(text: string): string {
        if (/\baws\b/i.test(text)) return 'AWS';
        if (/\bazure\b/i.test(text)) return 'Azure';
        if (/\bgcp\b/i.test(text)) return 'GCP';
        return 'AWS';
    }

    private extractResources(text: string): ParsedResource[] {
        const resources: ParsedResource[] = [];
        const lines = text.split('\n');
        let i = 0;

        while (i < lines.length) {
            const line = lines[i];
            const sectionMatch = line.match(/^\s*\d+\.\s+(.+?):/);
            if (sectionMatch) {
                const sectionName = sectionMatch[1].trim();
                const resourceType = this.mapSectionToType(sectionName);
                if (resourceType) {
                    i++;
                    const extracted = this.extractFromSection(lines, i, resourceType);
                    resources.push(...extracted.resources);
                    i = extracted.nextIndex;
                    continue;
                }
            }
            i++;
        }

        return resources;
    }

    private extractFromSection(
    lines: string[],
    startIndex: number,
    resourceType: string
) {
    const resources: ParsedResource[] = [];
    let i = startIndex;
    // Note: lines are already normalized (tabs -> spaces) in parse()

    // ===============================
    // SINGLE resource sections (VPC, LB…)
    // ===============================
    if (this.SINGLE_RESOURCE_SECTIONS.has(resourceType)) {
        // Default naming: VPC -> "main", LoadBalancer -> "lb", MonitoringService -> "MonitoringService"
        let defaultName = resourceType;
        if (resourceType === 'VPC') defaultName = 'main';
        else if (resourceType === 'LoadBalancer') defaultName = 'lb';
        
        const resource: ParsedResource = {
            id: '',
            type: resourceType,
            name: defaultName // default, may be overridden by `name:` property
        };

        while (i < lines.length) {
            const line = lines[i];

            // Stop at next numbered section
            if (/^\s*\d+\.\s+/.test(line)) break;
            if (!line.trim()) { i++; continue; }

            const prop = this.extractProperty(line);
            if (prop) {
                this.mapPropertyToResource(resource, prop.key, prop.canonKey, prop.value, resourceType);
            }

            i++;
        }

        resources.push(resource);
        return { resources, nextIndex: i };
    }

    // ===============================
    // MULTI resource sections
    // ===============================
    // Normalize all lines from current position for indent calculations (tabs -> 2 spaces)
    const normalizedLines: string[] = [];
    for (let j = i; j < lines.length; j++) {
        normalizedLines.push(lines[j].replace(/\t/g, '  '));
    }
    
    let resourceIndent = -1;
    let relativeIndex = 0;

    while (relativeIndex < normalizedLines.length && (i + relativeIndex) < lines.length) {
        const normalizedLine = normalizedLines[relativeIndex];
        const originalLine = lines[i + relativeIndex];
        const absoluteIndex = i + relativeIndex;

        // Stop at next numbered section
        if (/^\s*\d+\.\s+/.test(normalizedLine)) break;
        if (!normalizedLine.trim()) { relativeIndex++; continue; }

        const indent = this.getIndentLevel(normalizedLine);

        // Detect resource declaration: "- resourceName:" (colon followed by end-of-line/whitespace only)
        if (normalizedLine.trim().startsWith('-')) {
            const resourceMatch = normalizedLine.match(/^\s*-\s*([a-zA-Z0-9_-]+):\s*$/);
            
            if (resourceMatch) {
                // Determine resource indent level from first resource found
                if (resourceIndent === -1) {
                    resourceIndent = indent;
                }
                
                // Only process if at the expected resource indent level
                if (indent === resourceIndent) {
                    const resourceName = resourceMatch[1];
                    const resource: ParsedResource = {
                        id: '',
                        type: resourceType,
                        name: resourceName
                    };

                    relativeIndex++;
                    // Extract all properties for this resource
                    // Continue until we hit next resource header OR next numbered section
                    while (relativeIndex < normalizedLines.length && (i + relativeIndex) < lines.length) {
                        const normalizedPropLine = normalizedLines[relativeIndex];
                        const originalPropLine = lines[i + relativeIndex];

                        // Stop at next numbered section
                        if (/^\s*\d+\.\s+/.test(normalizedPropLine)) break;
                        if (!normalizedPropLine.trim()) { relativeIndex++; continue; }

                        const propIndent = this.getIndentLevel(normalizedPropLine);

                        // Check if this is the next resource header (same indent, matches resource pattern)
                        if (propIndent === resourceIndent) {
                            const nextResourceMatch = normalizedPropLine.match(/^\s*-\s*([a-zA-Z0-9_-]+):\s*$/);
                            if (nextResourceMatch) {
                                // Found next resource, stop processing current resource properties
                                break;
                            }
                            // Same indent but not a resource header - could be malformed, but try to extract anyway
                            // (some formats might have properties at same indent without leading dash)
                        }

                        // Property lines: must have greater indent OR same indent (for formats without dash)
                        if (propIndent >= resourceIndent) {
                            // Extract property from original line (extractProperty handles normalization and "- " stripping)
                            const prop = this.extractProperty(originalPropLine);
                            if (prop) {
                                this.mapPropertyToResource(resource, prop.key, prop.canonKey, prop.value, resourceType);
                            } else if (propIndent === resourceIndent) {
                                // Same indent, couldn't extract as property, might be malformed - stop here
                                break;
                            }
                            // If propIndent > resourceIndent but extractProperty returned null, continue (might be empty/commented line)
                        } else {
                            // Line at lesser indent that's not a resource header - likely end of section
                            break;
                        }

                        relativeIndex++;
                    }

                    resources.push(resource);
                    // Continue processing (don't increment relativeIndex again as the inner loop already did)
                    continue;
                }
            }
        }

        relativeIndex++;
    }

    // Update i to match where we ended
    i = i + relativeIndex;

    return { resources, nextIndex: i };
}


    private getIndentLevel(line: string): number {
        // Normalize tabs to spaces before computing indentation
        const normalizedLine = line.replace(/\t/g, '  ');
        const match = normalizedLine.match(/^(\s*)/);
        return match ? match[1].length : 0;
    }

    private extractProperty(line: string) {
        // Normalize tabs to spaces before extracting properties
        const normalizedLine = line.replace(/\t/g, '  ');
        // Strip leading "- " if present (properties can be written as "- key: value" or "key: value")
        const cleanLine = normalizedLine.replace(/^\s*-\s*/, '');
        // Match key: value pattern (key must start with letter, can have spaces/hyphens)
        // Allow leading whitespace after removing "- " prefix
        const match = cleanLine.match(/^\s*([a-zA-Z][a-zA-Z0-9_\s-]*?)\s*:\s*(.+)$/);
        if (!match) return null;

        const rawKey = match[1].trim();
        let key = rawKey;
        const valueStr = match[2].trim();

        // Convert "attached to" or similar to camelCase
        if (key.includes(' ')) {
            key = key.split(' ').map((w, idx) => 
                idx === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
            ).join('');
        }

        // Get canonical key for matching
        const canonKey = this.canonicalKey(rawKey);

        let value: any;
        
        // Parse arrays: try JSON.parse if starts with '[' (handles quoted items with commas)
        if (valueStr.startsWith('[') && valueStr.endsWith(']')) {
            try {
                // Replace single quotes with double quotes for JSON parsing, but preserve internal quotes
                const jsonStr = valueStr.replace(/'/g, '"');
                value = JSON.parse(jsonStr);
            } catch {
                // Fallback: simple split if JSON parse fails
                value = valueStr.slice(1, -1).split(',').map(v => v.trim().replace(/^["']|["']$/g, ''));
            }
        }
        // Parse booleans (handle quoted and unquoted)
        else if (valueStr === 'true' || valueStr === '"true"' || valueStr === "'true'") value = true;
        else if (valueStr === 'false' || valueStr === '"false"' || valueStr === "'false'") value = false;
        // Parse numbers (integers and floats)
        else if (/^\d+$/.test(valueStr)) value = parseInt(valueStr, 10);
        else if (/^\d+\.\d+$/.test(valueStr)) value = parseFloat(valueStr);
        // String: remove surrounding quotes
        else value = valueStr.replace(/^["']|["']$/g, '');

        return { rawKey, key, canonKey, value };
    }

    private mapPropertyToResource(resource: ParsedResource, key: string, canonKey: string, value: any, type: string) {
        // Use canonical key for matching to handle variations like "cidr block", "cidrBlock", "CIDR-Block"
        switch (type) {
            case 'VPC':
                if (canonKey === 'name') resource.name = value;
                else if (canonKey === 'cidrblock' || canonKey === 'cidr') resource.cidrBlock = value;
                else if (canonKey === 'region') resource.region = value;
                else if (canonKey === 'enablednssupport') resource.enableDnsSupport = value;
                else if (canonKey === 'enablednshostnames') resource.enableDnsHostnames = value;
                break;
            case 'Subnet':
                if (canonKey === 'cidr') resource.cidr = value;
                else if (canonKey === 'typesubnet') resource.typeSubnet = value;
                else if (canonKey === 'availabilityzone') resource.availabilityZone = value;
                else if (canonKey === 'attachedto' || canonKey === 'vpc') resource.vpc = value;
                break;
            case 'SecurityGroup':
                if (canonKey === 'inboundrules') resource.inboundRules = Array.isArray(value) ? value : [value];
                else if (canonKey === 'outboundrules') resource.outboundRules = Array.isArray(value) ? value : [value];
                else if (canonKey === 'attachedto' || canonKey === 'vpc') resource.vpc = value;
                break;
            case 'ComputeInstance':
                if (canonKey === 'os') resource.os = value;
                else if (canonKey === 'keypair') resource.keypair = value;
                else if (canonKey === 'subnet') resource.subnet = value;
                else if (canonKey === 'securitygroups') resource.securityGroups = Array.isArray(value) ? value : [value];
                break;
            case 'AutoScalingGroup':
                if (canonKey === 'minsize') resource.minSize = typeof value === 'number' ? value : parseInt(String(value), 10);
                else if (canonKey === 'maxsize') resource.maxSize = typeof value === 'number' ? value : parseInt(String(value), 10);
                else if (canonKey === 'desiredcapacity') resource.desiredCapacity = typeof value === 'number' ? value : parseInt(String(value), 10);
                else if (canonKey === 'template') resource.template = value;
                else if (canonKey === 'subnets') resource.subnets = Array.isArray(value) ? value : [value];
                else if (canonKey === 'securitygroups') resource.securityGroups = Array.isArray(value) ? value : [value];
                break;
            case 'LoadBalancer':
                // Accept both "type" and "lbType" but store in lbType (will output as "type" in JSON)
                // Note: resource.type is "LoadBalancer", so we use lbType for the LB type (application/network/etc)
                if (canonKey === 'type' || canonKey === 'lbtype') resource.lbType = value;
                else if (canonKey === 'name') resource.name = value;
                else if (canonKey === 'vpc') resource.vpc = value;
                else if (canonKey === 'subnets') resource.subnets = Array.isArray(value) ? value : [value];
                else if (canonKey === 'securitygroups') resource.securityGroups = Array.isArray(value) ? value : [value];
                break;
            case 'DatabaseInstance':
                if (canonKey === 'engine') resource.engine = value;
                else if (canonKey === 'version') resource.version = value;
                else if (canonKey === 'storagesize') resource.storageSize = typeof value === 'number' ? value : parseInt(String(value), 10);
                else if (canonKey === 'multiaz') resource.multiAZ = typeof value === 'boolean' ? value : (String(value).toLowerCase() === 'true');
                else if (canonKey === 'subnet') resource.subnet = value;
                else if (canonKey === 'securitygroups') resource.securityGroups = Array.isArray(value) ? value : [value];
                break;
            case 'StorageBucket':
                if (canonKey === 'versioning') resource.versioning = typeof value === 'boolean' ? value : (String(value).toLowerCase() === 'true');
                else if (canonKey === 'publicaccess') resource.publicAccess = typeof value === 'boolean' ? value : (String(value).toLowerCase() === 'true');
                else if (canonKey === 'encrypted') resource.encrypted = typeof value === 'boolean' ? value : (String(value).toLowerCase() === 'true');
                break;
            default:
                resource[key] = value;
        }
    }

    private normalizeResource(resource: ParsedResource) {
        if (!resource.id) resource.id = uuidv4();

        // CRITICAL: Only fill defaults when field is null/undefined - NEVER override user-provided values
        switch(resource.type) {
            case 'VPC':
                if (resource.cidrBlock === undefined || resource.cidrBlock === null) resource.cidrBlock = '10.0.0.0/16';
                if (resource.region === undefined || resource.region === null) resource.region = 'us-east-1';
                if (resource.enableDnsSupport === undefined || resource.enableDnsSupport === null) resource.enableDnsSupport = true;
                if (resource.enableDnsHostnames === undefined || resource.enableDnsHostnames === null) resource.enableDnsHostnames = true;
                break;
            case 'Subnet':
                if (resource.cidr === undefined || resource.cidr === null) resource.cidr = '10.0.1.0/24';
                if (resource.typeSubnet === undefined || resource.typeSubnet === null) resource.typeSubnet = 'public';
                // Auto-assign VPC only if explicitly missing (not if user provided null)
                if (resource.vpc === undefined || resource.vpc === null) {
                    const vpc = this.resourceMap['VPC']?.[0];
                    if (vpc) resource.vpc = vpc.name; // Use name, not ID
                }
                break;
            case 'SecurityGroup':
                // Auto-assign VPC only if explicitly missing
                if (resource.vpc === undefined || resource.vpc === null) {
                    const vpc = this.resourceMap['VPC']?.[0];
                    if (vpc) resource.vpc = vpc.name; // Use name, not ID
                }
                if (resource.inboundRules === undefined || resource.inboundRules === null) resource.inboundRules = [];
                if (resource.outboundRules === undefined || resource.outboundRules === null) resource.outboundRules = [];
                break;
            case 'ComputeInstance':
                // Auto-assign subnet only if explicitly missing
                if (resource.subnet === undefined || resource.subnet === null) {
                    const subnet = this.resourceMap['Subnet']?.[0];
                    if (subnet) resource.subnet = subnet.name; // Use name, not ID
                }
                // Auto-assign security group only if explicitly missing
                if (resource.securityGroups === undefined || resource.securityGroups === null || resource.securityGroups.length === 0) {
                    const sg = this.resourceMap['SecurityGroup']?.[0];
                    if (sg) resource.securityGroups = [sg.name]; // Use name, not ID
                }
                break;
            case 'AutoScalingGroup': {
                // Set defaults: minSize = 1, maxSize = max(minSize, 1), desiredCapacity = minSize
                if (resource.minSize === undefined || resource.minSize === null) resource.minSize = 1;

                if (resource.maxSize === undefined || resource.maxSize === null) {
                    resource.maxSize = Math.max(resource.minSize, 1);
                }

                if (resource.desiredCapacity === undefined || resource.desiredCapacity === null) {
                    resource.desiredCapacity = resource.minSize;
                }

                // Clamp for consistency: ensure maxSize >= minSize and minSize <= desiredCapacity <= maxSize
                if (resource.maxSize < resource.minSize) resource.maxSize = resource.minSize;
                if (resource.desiredCapacity < resource.minSize) resource.desiredCapacity = resource.minSize;
                if (resource.desiredCapacity > resource.maxSize) resource.desiredCapacity = resource.maxSize;

                // Auto-assign subnets only if explicitly missing
                if (resource.subnets === undefined || resource.subnets === null || resource.subnets.length === 0) {
                    const subnet = this.resourceMap['Subnet']?.[0];
                    if (subnet) resource.subnets = [subnet.name]; // Use name, not ID
                }
                // Auto-assign security groups only if explicitly missing
                if (resource.securityGroups === undefined || resource.securityGroups === null || resource.securityGroups.length === 0) {
                    const sg = this.resourceMap['SecurityGroup']?.[0];
                    if (sg) resource.securityGroups = [sg.name]; // Use name, not ID
                }
                // Auto-assign template only if explicitly missing
                if (resource.template === undefined || resource.template === null) {
                    const instance = this.resourceMap['ComputeInstance']?.[0];
                    if (instance) resource.template = instance.name; // Use name, not ID
                }
                break;
            }
            case 'LoadBalancer':
                if (resource.lbType === undefined || resource.lbType === null) resource.lbType = 'application';
                // Auto-assign VPC only if explicitly missing
                if (resource.vpc === undefined || resource.vpc === null) {
                    const vpc = this.resourceMap['VPC']?.[0];
                    if (vpc) resource.vpc = vpc.name; // Use name, not ID
                }
                // Auto-assign subnets only if explicitly missing
                if (resource.subnets === undefined || resource.subnets === null || resource.subnets.length === 0) {
                    const subnet = this.resourceMap['Subnet']?.[0];
                    if (subnet) resource.subnets = [subnet.name]; // Use name, not ID
                }
                if (resource.securityGroups === undefined || resource.securityGroups === null) resource.securityGroups = [];
                break;
            case 'DatabaseInstance':
                if (resource.engine === undefined || resource.engine === null) resource.engine = 'mysql';
                if (resource.storageSize === undefined || resource.storageSize === null) resource.storageSize = 20;
                if (resource.multiAZ === undefined || resource.multiAZ === null) resource.multiAZ = false;
                // Auto-assign subnet only if explicitly missing
                if (resource.subnet === undefined || resource.subnet === null) {
                    const subnet = this.resourceMap['Subnet']?.[0];
                    if (subnet) resource.subnet = subnet.name; // Use name, not ID
                }
                // Auto-assign security groups only if explicitly missing
                if (resource.securityGroups === undefined || resource.securityGroups === null || resource.securityGroups.length === 0) {
                    const sg = this.resourceMap['SecurityGroup']?.[0];
                    if (sg) resource.securityGroups = [sg.name]; // Use name, not ID
                }
                break;
            case 'StorageBucket':
                if (resource.versioning === undefined || resource.versioning === null) resource.versioning = true;
                if (resource.publicAccess === undefined || resource.publicAccess === null) resource.publicAccess = false;
                if (resource.encrypted === undefined || resource.encrypted === null) resource.encrypted = true;
                break;
        }

        // Normalize arrays (convert single values to arrays, but only if field exists)
        const arrayFields = ['subnets', 'securityGroups', 'inboundRules', 'outboundRules'];
        arrayFields.forEach(field => {
            if (resource[field] !== undefined && resource[field] !== null && !Array.isArray(resource[field])) {
                resource[field] = [resource[field]];
            }
        });
    }

    /**
     * CRITICAL: Keep references as NAMES (not IDs) because ModelGenerator.java
     * expects resource names in the resourceMap
     */
    private resolveReferencesToNames(resources: ParsedResource[]) {
        // Build name-to-name map (already have names, just verify they exist)
        const nameToResourceMap: { [type: string]: { [name: string]: ParsedResource } } = {};
        for (const type of Object.keys(this.resourceMap)) {
            nameToResourceMap[type] = {};
            for (const r of this.resourceMap[type]) {
                nameToResourceMap[type][r.name] = r;
            }
        }

        // Verify all references exist
        for (const res of resources) {
            // VPC references
            if (res.vpc && typeof res.vpc === 'string') {
                if (!nameToResourceMap['VPC']?.[res.vpc]) {
                    console.warn(`[NLParser] Warning: VPC reference '${res.vpc}' not found for ${res.type} '${res.name}'`);
                }
            }

            // Subnet references
            if (res.subnet && typeof res.subnet === 'string') {
                if (!nameToResourceMap['Subnet']?.[res.subnet]) {
                    console.warn(`[NLParser] Warning: Subnet reference '${res.subnet}' not found for ${res.type} '${res.name}'`);
                }
            }

            // Security Group references
            if (res.securityGroups && Array.isArray(res.securityGroups)) {
                res.securityGroups.forEach((sgName: string) => {
                    if (!nameToResourceMap['SecurityGroup']?.[sgName]) {
                        console.warn(`[NLParser] Warning: SecurityGroup reference '${sgName}' not found for ${res.type} '${res.name}'`);
                    }
                });
            }

            // Subnet array references
            if (res.subnets && Array.isArray(res.subnets)) {
                res.subnets.forEach((subName: string) => {
                    if (!nameToResourceMap['Subnet']?.[subName]) {
                        console.warn(`[NLParser] Warning: Subnet reference '${subName}' not found for ${res.type} '${res.name}'`);
                    }
                });
            }

            // Template references
            if (res.template && typeof res.template === 'string') {
                if (!nameToResourceMap['ComputeInstance']?.[res.template]) {
                    console.warn(`[NLParser] Warning: Template reference '${res.template}' not found for ${res.type} '${res.name}'`);
                }
            }
        }

        // References are already names, no conversion needed!
    }

    /**
     * Auto-fix missing references after normalization.
     * SAFETY: Only auto-fixes when field is missing (undefined/null/empty).
     * If user provided a value but it's invalid, warn but do NOT override.
     */
    private autoFixReferences(resources: ParsedResource[]) {
        // Build name maps by type for quick lookup
        const nameToResourceMap: { [type: string]: { [name: string]: ParsedResource } } = {};
        for (const type of Object.keys(this.resourceMap)) {
            nameToResourceMap[type] = {};
            for (const r of this.resourceMap[type]) {
                nameToResourceMap[type][r.name] = r;
            }
        }

        for (const res of resources) {
            // Subnet.vpc: only auto-fix if MISSING (not if invalid)
            if (res.type === 'Subnet') {
                if (!res.vpc || res.vpc === null || res.vpc === '') {
                    const vpcs = this.resourceMap['VPC'] || [];
                    if (vpcs.length === 1) {
                        res.vpc = vpcs[0].name;
                        console.warn(`[NLParser] Auto-fixed: Subnet '${res.name}' attached to VPC '${vpcs[0].name}'`);
                    }
                } else if (!nameToResourceMap['VPC']?.[res.vpc]) {
                    console.warn(`[NLParser] Warning: Subnet '${res.name}' references non-existent VPC '${res.vpc}'`);
                }
            }

            // SecurityGroup.vpc: same logic
            if (res.type === 'SecurityGroup') {
                if (!res.vpc || res.vpc === null || res.vpc === '') {
                    const vpcs = this.resourceMap['VPC'] || [];
                    if (vpcs.length === 1) {
                        res.vpc = vpcs[0].name;
                        console.warn(`[NLParser] Auto-fixed: SecurityGroup '${res.name}' attached to VPC '${vpcs[0].name}'`);
                    }
                } else if (!nameToResourceMap['VPC']?.[res.vpc]) {
                    console.warn(`[NLParser] Warning: SecurityGroup '${res.name}' references non-existent VPC '${res.vpc}'`);
                }
            }

            // ComputeInstance.subnet: only auto-fix if MISSING
            if (res.type === 'ComputeInstance') {
                if (!res.subnet || res.subnet === null || res.subnet === '') {
                    const subnets = this.resourceMap['Subnet'] || [];
                    if (subnets.length === 1) {
                        res.subnet = subnets[0].name;
                        console.warn(`[NLParser] Auto-fixed: ComputeInstance '${res.name}' using subnet '${subnets[0].name}'`);
                    }
                } else if (!nameToResourceMap['Subnet']?.[res.subnet]) {
                    console.warn(`[NLParser] Warning: ComputeInstance '${res.name}' references non-existent subnet '${res.subnet}'`);
                }
            }

            // ComputeInstance.securityGroups: only auto-fix if MISSING (not if invalid)
            if (res.type === 'ComputeInstance') {
                if (!res.securityGroups || res.securityGroups.length === 0 || 
                    !Array.isArray(res.securityGroups) || res.securityGroups[0] === null || res.securityGroups[0] === '') {
                    const sgs = this.resourceMap['SecurityGroup'] || [];
                    if (sgs.length === 1) {
                        res.securityGroups = [sgs[0].name];
                        console.warn(`[NLParser] Auto-fixed: ComputeInstance '${res.name}' using securityGroup '${sgs[0].name}'`);
                    }
                } else {
                    res.securityGroups.forEach((sgName: string) => {
                        if (!nameToResourceMap['SecurityGroup']?.[sgName]) {
                            console.warn(`[NLParser] Warning: ComputeInstance '${res.name}' references non-existent securityGroup '${sgName}'`);
                        }
                    });
                }
            }

            // DatabaseInstance.subnet: only auto-fix if MISSING
            if (res.type === 'DatabaseInstance') {
                if (!res.subnet || res.subnet === null || res.subnet === '') {
                    const subnets = this.resourceMap['Subnet'] || [];
                    const privateSubnets = subnets.filter((s: ParsedResource) => s.typeSubnet === 'private');
                    if (privateSubnets.length === 1) {
                        res.subnet = privateSubnets[0].name;
                        console.warn(`[NLParser] Auto-fixed: DatabaseInstance '${res.name}' using private subnet '${privateSubnets[0].name}'`);
                    } else if (subnets.length === 1) {
                        res.subnet = subnets[0].name;
                        console.warn(`[NLParser] Auto-fixed: DatabaseInstance '${res.name}' using subnet '${subnets[0].name}'`);
                    }
                } else if (!nameToResourceMap['Subnet']?.[res.subnet]) {
                    console.warn(`[NLParser] Warning: DatabaseInstance '${res.name}' references non-existent subnet '${res.subnet}'`);
                }
            }

            // DatabaseInstance.securityGroups: warn if invalid, don't auto-fix if user provided value
            if (res.type === 'DatabaseInstance' && res.securityGroups && Array.isArray(res.securityGroups)) {
                res.securityGroups.forEach((sgName: string) => {
                    if (!nameToResourceMap['SecurityGroup']?.[sgName]) {
                        console.warn(`[NLParser] Warning: DatabaseInstance '${res.name}' references non-existent securityGroup '${sgName}'`);
                    }
                });
            }

            // LoadBalancer.vpc: only auto-fix if MISSING
            if (res.type === 'LoadBalancer') {
                if (!res.vpc || res.vpc === null || res.vpc === '') {
                    const vpcs = this.resourceMap['VPC'] || [];
                    if (vpcs.length === 1) {
                        res.vpc = vpcs[0].name;
                        console.warn(`[NLParser] Auto-fixed: LoadBalancer '${res.name}' attached to VPC '${vpcs[0].name}'`);
                    }
                } else if (!nameToResourceMap['VPC']?.[res.vpc]) {
                    console.warn(`[NLParser] Warning: LoadBalancer '${res.name}' references non-existent VPC '${res.vpc}'`);
                }
            }

            // LoadBalancer.subnets: only auto-fix if MISSING
            if (res.type === 'LoadBalancer') {
                if (!res.subnets || res.subnets.length === 0) {
                    const subnets = this.resourceMap['Subnet'] || [];
                    const publicSubnets = subnets.filter((s: ParsedResource) => s.typeSubnet === 'public');
                    if (publicSubnets.length > 0) {
                        res.subnets = publicSubnets.map((s: ParsedResource) => s.name);
                        console.warn(`[NLParser] Auto-fixed: LoadBalancer '${res.name}' using public subnets: ${res.subnets.join(', ')}`);
                    } else if (subnets.length > 0) {
                        res.subnets = [subnets[0].name];
                        console.warn(`[NLParser] Auto-fixed: LoadBalancer '${res.name}' using subnet '${subnets[0].name}'`);
                    }
                } else {
                    res.subnets.forEach((subName: string) => {
                        if (!nameToResourceMap['Subnet']?.[subName]) {
                            console.warn(`[NLParser] Warning: LoadBalancer '${res.name}' references non-existent subnet '${subName}'`);
                        }
                    });
                }
            }
        }
    }

    private mapSectionToType(section: string): string | null {
        const mapping: { [key: string]: string } = {
            'VPC': 'VPC',
            'Subnets': 'Subnet',
            'Route Tables': 'RouteTable',
            'Security Groups': 'SecurityGroup',
            'Compute Instances': 'ComputeInstance',
            'AutoScaling Groups': 'AutoScalingGroup',
            'Load Balancer': 'LoadBalancer',
            'Storage Buckets': 'StorageBucket',
            'Database Instances': 'DatabaseInstance',
            'Monitoring Service': 'MonitoringService'
        };
        return mapping[section] || null;
    }

    /**
     * Debug helper: parse and log resources with key fields for debugging
     * Also runs verification self-check if sample .nlp format is detected
     */
    public parseAndExplain(text: string): void {
        const result = this.parse(text);
        console.log(`[NLParser] Parsed ${result.resources.length} resources:`);
        result.resources.forEach((res, idx) => {
            console.log(`  ${idx + 1}. ${res.type} '${res.name}':`);
            Object.keys(res).forEach(key => {
                if (key !== 'id' && key !== 'type' && key !== 'name') {
                    const val = res[key];
                    if (Array.isArray(val)) {
                        console.log(`     ${key}: [${val.join(', ')}]`);
                    } else {
                        console.log(`     ${key}: ${val}`);
                    }
                }
            });
        });
        
        // Run verification if sample .nlp format detected (has ProdVPC, publicSubnet1, etc.)
        if (text.includes('ProdVPC') || text.includes('publicSubnet1')) {
            console.log('\n[NLParser] Running verification self-check...');
            this.verifySampleParsing(result);
        }
    }

    /**
     * Verification self-check: validates parsing against expected values from sample .nlp
     * Call this after parse() to ensure all user-provided values are correctly parsed.
     */
    public verifySampleParsing(infra: ParsedInfrastructure): boolean {
        let allPassed = true;
        const errors: string[] = [];

        // Find resources by name
        const vpc = infra.resources.find(r => r.name === 'ProdVPC' && r.type === 'VPC');
        const publicSubnet1 = infra.resources.find(r => r.name === 'publicSubnet1' && r.type === 'Subnet');
        const privateSubnet1 = infra.resources.find(r => r.name === 'privateSubnet1' && r.type === 'Subnet');
        const webSG = infra.resources.find(r => r.name === 'webSG' && r.type === 'SecurityGroup');
        const dbSG = infra.resources.find(r => r.name === 'dbSG' && r.type === 'SecurityGroup');
        const webServer1 = infra.resources.find(r => r.name === 'webServer1' && r.type === 'ComputeInstance');
        const dbServer1 = infra.resources.find(r => r.name === 'dbServer1' && r.type === 'ComputeInstance');
        const prodDB = infra.resources.find(r => r.name === 'prodDB' && r.type === 'DatabaseInstance');
        const loadBalancer = infra.resources.find(r => r.type === 'LoadBalancer');

        // Verify VPC name
        if (!vpc) {
            errors.push('VPC resource with name "ProdVPC" not found');
            allPassed = false;
        } else if (vpc.name !== 'ProdVPC') {
            errors.push(`VPC resource name is "${vpc.name}" but expected "ProdVPC"`);
            allPassed = false;
        }

        // Verify publicSubnet1
        if (!publicSubnet1) {
            errors.push('Subnet resource "publicSubnet1" not found');
            allPassed = false;
        } else {
            if (publicSubnet1.cidr !== '10.0.1.0/24') {
                errors.push(`publicSubnet1.cidr is "${publicSubnet1.cidr}" but expected "10.0.1.0/24"`);
                allPassed = false;
            }
            if (publicSubnet1.typeSubnet !== 'public') {
                errors.push(`publicSubnet1.typeSubnet is "${publicSubnet1.typeSubnet}" but expected "public"`);
                allPassed = false;
            }
            if (publicSubnet1.availabilityZone !== 'us-east-1a') {
                errors.push(`publicSubnet1.availabilityZone is "${publicSubnet1.availabilityZone}" but expected "us-east-1a"`);
                allPassed = false;
            }
            if (publicSubnet1.vpc !== 'ProdVPC') {
                errors.push(`publicSubnet1.vpc is "${publicSubnet1.vpc}" but expected "ProdVPC"`);
                allPassed = false;
            }
        }

        // Verify privateSubnet1
        if (!privateSubnet1) {
            errors.push('Subnet resource "privateSubnet1" not found');
            allPassed = false;
        } else {
            if (privateSubnet1.cidr !== '10.0.2.0/24') {
                errors.push(`privateSubnet1.cidr is "${privateSubnet1.cidr}" but expected "10.0.2.0/24"`);
                allPassed = false;
            }
            if (privateSubnet1.typeSubnet !== 'private') {
                errors.push(`privateSubnet1.typeSubnet is "${privateSubnet1.typeSubnet}" but expected "private"`);
                allPassed = false;
            }
            if (privateSubnet1.availabilityZone !== 'us-east-1b') {
                errors.push(`privateSubnet1.availabilityZone is "${privateSubnet1.availabilityZone}" but expected "us-east-1b"`);
                allPassed = false;
            }
            if (privateSubnet1.vpc !== 'ProdVPC') {
                errors.push(`privateSubnet1.vpc is "${privateSubnet1.vpc}" but expected "ProdVPC"`);
                allPassed = false;
            }
        }

        // Verify dbServer1
        if (!dbServer1) {
            errors.push('ComputeInstance resource "dbServer1" not found');
            allPassed = false;
        } else {
            if (dbServer1.subnet !== 'privateSubnet1') {
                errors.push(`dbServer1.subnet is "${dbServer1.subnet}" but expected "privateSubnet1"`);
                allPassed = false;
            }
            if (!Array.isArray(dbServer1.securityGroups) || !dbServer1.securityGroups.includes('dbSG')) {
                errors.push(`dbServer1.securityGroups is [${dbServer1.securityGroups}] but expected to include "dbSG"`);
                allPassed = false;
            }
            if (dbServer1.keypair !== 'prod-key') {
                errors.push(`dbServer1.keypair is "${dbServer1.keypair}" but expected "prod-key"`);
                allPassed = false;
            }
        }

        // Verify prodDB
        if (!prodDB) {
            errors.push('DatabaseInstance resource "prodDB" not found');
            allPassed = false;
        } else {
            if (prodDB.storageSize !== 50) {
                errors.push(`prodDB.storageSize is ${prodDB.storageSize} but expected 50`);
                allPassed = false;
            }
            if (prodDB.multiAZ !== true) {
                errors.push(`prodDB.multiAZ is ${prodDB.multiAZ} but expected true`);
                allPassed = false;
            }
            if (prodDB.subnet !== 'privateSubnet1') {
                errors.push(`prodDB.subnet is "${prodDB.subnet}" but expected "privateSubnet1"`);
                allPassed = false;
            }
            if (!Array.isArray(prodDB.securityGroups) || !prodDB.securityGroups.includes('dbSG')) {
                errors.push(`prodDB.securityGroups is [${prodDB.securityGroups}] but expected to include "dbSG"`);
                allPassed = false;
            }
        }

        // Verify webSG
        if (!webSG) {
            errors.push('SecurityGroup resource "webSG" not found');
            allPassed = false;
        } else {
            if (!Array.isArray(webSG.inboundRules) || webSG.inboundRules.length !== 2) {
                errors.push(`webSG.inboundRules length is ${webSG.inboundRules?.length || 0} but expected 2`);
                allPassed = false;
            }
            if (!Array.isArray(webSG.outboundRules) || webSG.outboundRules.length !== 1) {
                errors.push(`webSG.outboundRules length is ${webSG.outboundRules?.length || 0} but expected 1`);
                allPassed = false;
            }
            if (webSG.vpc !== 'ProdVPC') {
                errors.push(`webSG.vpc is "${webSG.vpc}" but expected "ProdVPC"`);
                allPassed = false;
            }
        }

        // Verify dbSG
        if (!dbSG) {
            errors.push('SecurityGroup resource "dbSG" not found');
            allPassed = false;
        } else {
            if (!Array.isArray(dbSG.inboundRules) || !dbSG.inboundRules.includes('MySQL:3306')) {
                errors.push(`dbSG.inboundRules is [${dbSG.inboundRules}] but expected to include "MySQL:3306"`);
                allPassed = false;
            }
            if (!Array.isArray(dbSG.outboundRules) || !dbSG.outboundRules.includes('ALL')) {
                errors.push(`dbSG.outboundRules is [${dbSG.outboundRules}] but expected to include "ALL"`);
                allPassed = false;
            }
            if (dbSG.vpc !== 'ProdVPC') {
                errors.push(`dbSG.vpc is "${dbSG.vpc}" but expected "ProdVPC"`);
                allPassed = false;
            }
        }

        // Verify webServer1
        if (!webServer1) {
            errors.push('ComputeInstance resource "webServer1" not found');
            allPassed = false;
        } else {
            if (webServer1.subnet !== 'publicSubnet1') {
                errors.push(`webServer1.subnet is "${webServer1.subnet}" but expected "publicSubnet1"`);
                allPassed = false;
            }
            if (!Array.isArray(webServer1.securityGroups) || !webServer1.securityGroups.includes('webSG')) {
                errors.push(`webServer1.securityGroups is [${webServer1.securityGroups}] but expected to include "webSG"`);
                allPassed = false;
            }
            if (webServer1.keypair !== 'prod-key') {
                errors.push(`webServer1.keypair is "${webServer1.keypair}" but expected "prod-key"`);
                allPassed = false;
            }
        }

        // Verify LoadBalancer
        if (!loadBalancer) {
            errors.push('LoadBalancer resource not found');
            allPassed = false;
        } else {
            if (loadBalancer.lbType !== 'application') {
                errors.push(`LoadBalancer.lbType is "${loadBalancer.lbType}" but expected "application"`);
                allPassed = false;
            }
            if (loadBalancer.vpc !== 'ProdVPC') {
                errors.push(`LoadBalancer.vpc is "${loadBalancer.vpc}" but expected "ProdVPC"`);
                allPassed = false;
            }
            if (!Array.isArray(loadBalancer.subnets) || !loadBalancer.subnets.includes('publicSubnet1')) {
                errors.push(`LoadBalancer.subnets is [${loadBalancer.subnets}] but expected to include "publicSubnet1"`);
                allPassed = false;
            }
            if (!Array.isArray(loadBalancer.securityGroups) || !loadBalancer.securityGroups.includes('webSG')) {
                errors.push(`LoadBalancer.securityGroups is [${loadBalancer.securityGroups}] but expected to include "webSG"`);
                allPassed = false;
            }
        }

        if (!allPassed) {
            const errorMsg = '[NLParser] Verification FAILED. Errors:\n' + errors.map(err => `  - ${err}`).join('\n');
            console.error(errorMsg);
            throw new Error(errorMsg);
        } else {
            console.log('[NLParser] Verification PASSED: All assertions passed');
        }

        return allPassed;
    }
}