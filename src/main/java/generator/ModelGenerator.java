package generator;

import cloudinfragen.*;
import org.eclipse.emf.common.util.URI;
import org.eclipse.emf.ecore.resource.Resource;
import org.eclipse.emf.ecore.resource.ResourceSet;
import org.eclipse.emf.ecore.resource.impl.ResourceSetImpl;
import org.eclipse.emf.ecore.xmi.impl.XMIResourceFactoryImpl;
import java.io.IOException;
import java.util.*;

/**
 * Strict Ecore-based model generator for CloudInfraGen.
 * Handles containment hierarchies as defined in the metamodel.
 */
public class ModelGenerator {
    private final CloudinfragenFactory factory = CloudinfragenFactory.eINSTANCE;
    private final ResourceSet resourceSet = new ResourceSetImpl();
    private final Map<String, CloudResource> resourceMap = new HashMap<>();

    public ModelGenerator() {
        resourceSet.getResourceFactoryRegistry().getExtensionToFactoryMap()
            .put("xmi", new XMIResourceFactoryImpl());
    }

    public Infrastructure createModel(Map<String, Object> input) {
        Infrastructure infra = factory.createInfrastructure();
        infra.setProvider((String) input.getOrDefault("provider", "AWS"));
        
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> resources = (List<Map<String, Object>>) input.get("resources");
        if (resources == null) return infra;

        // First pass: create all resources
        for (Map<String, Object> resData : resources) {
            CloudResource res = createResource(resData);
            if (res != null) {
                String name = (String) resData.getOrDefault("name", res.getName());
                resourceMap.put(name, res);
            }
        }

        // Second pass: establish relationships and add to infrastructure
        for (Map<String, Object> resData : resources) {
            String name = (String) resData.getOrDefault("name", resData.get("type"));
            CloudResource res = resourceMap.get(name);
            if (res != null) {
                establishRelationships(res, resData);
            }
        }

        // Third pass: add top-level resources to infrastructure
        // Note: Subnets are contained in VPCs, so they're not added directly
        for (CloudResource res : resourceMap.values()) {
            if (!(res instanceof Subnet)) {
                infra.getResources().add(res);
            }
        }

        return infra;
    }

    private CloudResource createResource(Map<String, Object> data) {
        String type = (String) data.get("type");
        if (type == null) return null;
        
        String name = (String) data.getOrDefault("name", type.toLowerCase());
        String id = UUID.randomUUID().toString();
        CloudResource resource = null;

        switch (type) {
            case "ComputeInstance":
                ComputeInstance ci = factory.createComputeInstance();
                ci.setId(id);
                ci.setName(name);
                ci.setOs((String) data.getOrDefault("os", "linux"));
                ci.setKeypair((String) data.getOrDefault("keypair", "default-key"));
                resource = ci;
                break;

            case "AutoScalingGroup":
                AutoScalingGroup asg = factory.createAutoScalingGroup();
                asg.setId(id);
                asg.setName(name);
                asg.setMinSize((Integer) data.getOrDefault("minSize", 1));
                asg.setMaxSize((Integer) data.getOrDefault("maxSize", 3));
                asg.setDesiredCapacity((Integer) data.getOrDefault("desiredCapacity", 2));
                resource = asg;
                break;

            case "StorageBucket":
                StorageBucket sb = factory.createStorageBucket();
                sb.setId(id);
                sb.setName(name);
                sb.setVersioning((Boolean) data.getOrDefault("versioning", false));
                sb.setPublicAccess((Boolean) data.getOrDefault("publicAccess", false));
                sb.setEncrypted((Boolean) data.getOrDefault("encrypted", true));
                resource = sb;
                break;

            case "DatabaseInstance":
                DatabaseInstance db = factory.createDatabaseInstance();
                db.setId(id);
                db.setName(name);
                db.setEngine((String) data.getOrDefault("engine", "mysql"));
                db.setVersion((String) data.getOrDefault("version", "8.0"));
                db.setStorageSize((Integer) data.getOrDefault("storageSize", 20));
                db.setMultiAZ((Boolean) data.getOrDefault("multiAZ", false));
                resource = db;
                break;

            case "VPC":
                VPC vpc = factory.createVPC();
                vpc.setId(id);
                vpc.setName(name);
                // Accept both "cidrBlock" and "cidr" for compatibility
                String cidrBlock = (String) data.get("cidrBlock");
                if (cidrBlock == null) {
                    cidrBlock = (String) data.get("cidr");
                }
                vpc.setCidrBlock(cidrBlock != null ? cidrBlock : "10.0.0.0/16");
                vpc.setEnableDnsSupport((Boolean) data.getOrDefault("enableDnsSupport", true));
                vpc.setEnableDnsHostnames((Boolean) data.getOrDefault("enableDnsHostnames", true));
                resource = vpc;
                break;

            case "Subnet":
                Subnet subnet = factory.createSubnet();
                subnet.setId(id);
                subnet.setName(name);
                subnet.setCidr((String) data.getOrDefault("cidr", "10.0.1.0/24"));
                subnet.setTypeSubnet((String) data.getOrDefault("typeSubnet", "public"));
                subnet.setAvailabilityZone((String) data.getOrDefault("availabilityZone", "us-east-1a"));
                resource = subnet;
                break;

            case "RouteTable":
                RouteTable rt = factory.createRouteTable();
                rt.setId(id);
                rt.setName(name);
                @SuppressWarnings("unchecked")
                List<String> routes = (List<String>) data.getOrDefault("routes", new ArrayList<>());
                rt.getRoutes().addAll(routes);
                resource = rt;
                break;

            case "SecurityGroup":
                SecurityGroup sg = factory.createSecurityGroup();
                sg.setId(id);
                sg.setName(name);
                @SuppressWarnings("unchecked")
                List<String> inbound = (List<String>) data.getOrDefault("inboundRules", new ArrayList<>());
                sg.getInboundRules().addAll(inbound);
                @SuppressWarnings("unchecked")
                List<String> outbound = (List<String>) data.getOrDefault("outboundRules", new ArrayList<>());
                sg.getOutboundRules().addAll(outbound);
                resource = sg;
                break;

            case "LoadBalancer":
                LoadBalancer lb = factory.createLoadBalancer();
                lb.setId(id);
                lb.setName(name);
                // Accept both "lbType" and "type" for backward compatibility
                // CRITICAL: Check "lbType" FIRST because "type" key is used for resource kind ("LoadBalancer")
                // Only use "type" as fallback if "lbType" is not present
                String lbType = (String) data.get("lbType");
                if (lbType == null) {
                    // Fallback: check "type" but only if it's not the resource kind
                    String typeValue = (String) data.get("type");
                    // Only use typeValue if it's not "LoadBalancer" (resource kind)
                    if (typeValue != null && !typeValue.equals("LoadBalancer")) {
                        lbType = typeValue;
                    }
                }
                lb.setType(lbType != null ? lbType : "application");
                resource = lb;
                break;

            case "Volume":
                Volume vol = factory.createVolume();
                vol.setId(id);
                vol.setName(name);
                vol.setSize((Integer) data.getOrDefault("size", 10));
                vol.setEncrypted((Boolean) data.getOrDefault("encrypted", true));
                vol.setVolumeType((String) data.getOrDefault("volumeType", "gp3"));
                resource = vol;
                break;
        }

        if (resource != null) {
            resource.setRegion((String) data.getOrDefault("region", "us-east-1"));
            @SuppressWarnings("unchecked")
            List<String> tags = (List<String>) data.getOrDefault("tags", new ArrayList<>());
            resource.getTags().addAll(tags);
        }

        return resource;
    }

    private void establishRelationships(CloudResource resource, Map<String, Object> data) {
        if (resource instanceof ComputeInstance) {
            ComputeInstance ci = (ComputeInstance) resource;
            String subnetName = (String) data.get("subnet");
            if (subnetName == null || !(resourceMap.get(subnetName) instanceof Subnet)) {
                throw new IllegalArgumentException(
                    "ComputeInstance '" + ci.getName() + "' missing/invalid subnet");
            }
            ci.setSubnet((Subnet) resourceMap.get(subnetName));

            @SuppressWarnings("unchecked")
            List<String> sgNames = (List<String>) data.getOrDefault("securityGroups", new ArrayList<>());
            if (sgNames.isEmpty()) {
                throw new IllegalArgumentException(
                    "ComputeInstance '" + ci.getName() + "' missing securityGroups");
            }
            for (String sgName : sgNames) {
                CloudResource sg = resourceMap.get(sgName);
                if (!(sg instanceof SecurityGroup)) {
                    throw new IllegalArgumentException(
                        "ComputeInstance '" + ci.getName() + "' invalid securityGroup: " + sgName);
                }
                ci.getSecurityGroups().add((SecurityGroup) sg);
            }
        }

        if (resource instanceof DatabaseInstance) {
            DatabaseInstance db = (DatabaseInstance) resource;
            String subnetName = (String) data.get("subnet");
            if (subnetName != null && resourceMap.get(subnetName) instanceof Subnet) {
                db.setSubnet((Subnet) resourceMap.get(subnetName));
            }

            @SuppressWarnings("unchecked")
            List<String> sgNames = (List<String>) data.getOrDefault("securityGroups", new ArrayList<>());
            for (String sgName : sgNames) {
                CloudResource sg = resourceMap.get(sgName);
                if (sg instanceof SecurityGroup) {
                    db.getSecurityGroups().add((SecurityGroup) sg);
                }
            }
        }

        if (resource instanceof Subnet) {
            Subnet subnet = (Subnet) resource;
            String vpcName = (String) data.get("vpc");
            if (vpcName == null || !(resourceMap.get(vpcName) instanceof VPC)) {
                throw new IllegalArgumentException(
                    "Subnet '" + subnet.getName() + "' missing/invalid vpc");
            }
            VPC vpc = (VPC) resourceMap.get(vpcName);
            // Due to containment, add subnet to VPC's subnets collection
            vpc.getSubnets().add(subnet);
        }

        if (resource instanceof SecurityGroup) {
            SecurityGroup sg = (SecurityGroup) resource;
            String vpcName = (String) data.get("vpc");
            if (vpcName == null || !(resourceMap.get(vpcName) instanceof VPC)) {
                throw new IllegalArgumentException(
                    "SecurityGroup '" + sg.getName() + "' missing/invalid vpc");
            }
            sg.setVpc((VPC) resourceMap.get(vpcName));
        }

        if (resource instanceof AutoScalingGroup) {
            AutoScalingGroup asg = (AutoScalingGroup) resource;
            
            // Set template (REQUIRED by metamodel)
            String templateName = (String) data.get("template");
            if (templateName == null || !(resourceMap.get(templateName) instanceof ComputeInstance)) {
                throw new IllegalArgumentException(
                    "AutoScalingGroup '" + asg.getName() + "' missing/invalid template");
            }
            asg.setTemplate((ComputeInstance) resourceMap.get(templateName));
            
            // Set subnets (REQUIRED - at least one)
            @SuppressWarnings("unchecked")
            List<String> subnetNames = (List<String>) data.getOrDefault("subnets", new ArrayList<>());
            if (subnetNames.isEmpty()) {
                throw new IllegalArgumentException(
                    "AutoScalingGroup '" + asg.getName() + "' must have at least one subnet");
            }
            for (String subnetName : subnetNames) {
                CloudResource subnet = resourceMap.get(subnetName);
                if (subnet instanceof Subnet) {
                    asg.getSubnets().add((Subnet) subnet);
                }
            }
            
            // Set security groups (REQUIRED - at least one)
            @SuppressWarnings("unchecked")
            List<String> sgNames = (List<String>) data.getOrDefault("securityGroups", new ArrayList<>());
            if (sgNames.isEmpty()) {
                throw new IllegalArgumentException(
                    "AutoScalingGroup '" + asg.getName() + "' must have at least one security group");
            }
            for (String sgName : sgNames) {
                CloudResource sg = resourceMap.get(sgName);
                if (sg instanceof SecurityGroup) {
                    asg.getSecurityGroups().add((SecurityGroup) sg);
                }
            }
        }

        if (resource instanceof LoadBalancer) {
            LoadBalancer lb = (LoadBalancer) resource;
            
            // Set VPC (REQUIRED by metamodel)
            String vpcName = (String) data.get("vpc");
            if (vpcName == null || !(resourceMap.get(vpcName) instanceof VPC)) {
                throw new IllegalArgumentException(
                    "LoadBalancer '" + lb.getName() + "' missing/invalid vpc");
            }
            lb.setVpc((VPC) resourceMap.get(vpcName));

            // Set subnets (REQUIRED - at least one)
            @SuppressWarnings("unchecked")
            List<String> subnetNames = (List<String>) data.getOrDefault("subnets", new ArrayList<>());
            if (subnetNames.isEmpty()) {
                throw new IllegalArgumentException(
                    "LoadBalancer '" + lb.getName() + "' must have at least one subnet");
            }
            for (String subnetName : subnetNames) {
                CloudResource subnet = resourceMap.get(subnetName);
                if (subnet instanceof Subnet) {
                    lb.getSubnets().add((Subnet) subnet);
                }
            }

            @SuppressWarnings("unchecked")
            List<String> sgNames = (List<String>) data.getOrDefault("securityGroups", new ArrayList<>());
            for (String sgName : sgNames) {
                CloudResource sg = resourceMap.get(sgName);
                if (sg instanceof SecurityGroup) {
                    lb.getSecurityGroups().add((SecurityGroup) sg);
                }
            }

            @SuppressWarnings("unchecked")
            List<String> instanceNames = (List<String>) data.getOrDefault("instances", new ArrayList<>());
            for (String instanceName : instanceNames) {
                CloudResource instance = resourceMap.get(instanceName);
                if (instance instanceof ComputeInstance) {
                    lb.getInstances().add((ComputeInstance) instance);
                }
            }

            @SuppressWarnings("unchecked")
            List<String> asgNames = (List<String>) data.getOrDefault("autoScalingGroups", new ArrayList<>());
            for (String asgName : asgNames) {
                CloudResource asg = resourceMap.get(asgName);
                if (asg instanceof AutoScalingGroup) {
                    lb.getAutoScalingGroups().add((AutoScalingGroup) asg);
                }
            }
        }
    }

    public void saveModel(Infrastructure infra, String filePath) throws IOException {
        Resource resource = resourceSet.createResource(URI.createFileURI(filePath));
        resource.getContents().add(infra);
        resource.save(Collections.emptyMap());
    }
}