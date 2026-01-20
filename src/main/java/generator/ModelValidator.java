package generator;

import cloudinfragen.*;

/**
 * Strict Ecore-based model validator for CloudInfraGen.
 * Validates all Ecore-mandated constraints from the metamodel.
 */
public class ModelValidator {
    
    /**
     * Validates the Infrastructure model for Ecore-mandated constraints.
     * Throws IllegalArgumentException on first violation.
     */
    public void validate(Infrastructure infra) {
        if (infra.getProvider() == null || infra.getProvider().isEmpty()) {
            throw new IllegalArgumentException("Infrastructure provider is required.");
        }

        // Validate all top-level resources
        for (CloudResource res : infra.getResources()) {
            validateResource(res);
        }
    }

    private void validateResource(CloudResource res) {
        // Validate required attributes for all resources
        if (res.getId() == null || res.getId().isEmpty()) {
            throw new IllegalArgumentException(
                "CloudResource '" + res.getName() + "' must have an id.");
        }
        if (res.getName() == null || res.getName().isEmpty()) {
            throw new IllegalArgumentException(
                "CloudResource with id '" + res.getId() + "' must have a name.");
        }

        // Type-specific validation
        if (res instanceof VPC) {
            validateVPC((VPC) res);
        } else if (res instanceof Subnet) {
            validateSubnet((Subnet) res);
        } else if (res instanceof SecurityGroup) {
            validateSecurityGroup((SecurityGroup) res);
        } else if (res instanceof ComputeInstance) {
            validateComputeInstance((ComputeInstance) res);
        } else if (res instanceof DatabaseInstance) {
            validateDatabaseInstance((DatabaseInstance) res);
        } else if (res instanceof LoadBalancer) {
            validateLoadBalancer((LoadBalancer) res);
        } else if (res instanceof AutoScalingGroup) {
            validateAutoScalingGroup((AutoScalingGroup) res);
        }
    }

    private void validateVPC(VPC vpc) {
        // VPC must have cidrBlock (lowerBound=1)
        if (vpc.getCidrBlock() == null || vpc.getCidrBlock().isEmpty()) {
            throw new IllegalArgumentException(
                "VPC '" + vpc.getName() + "' must have a cidrBlock.");
        }

        // VPC must have at least one subnet (lowerBound=1)
        if (vpc.getSubnets().isEmpty()) {
            throw new IllegalArgumentException(
                "VPC '" + vpc.getName() + "' must have at least one subnet.");
        }

        
    }

    private void validateSubnet(Subnet subnet) {
        // Subnet must have cidr (lowerBound=1)
        if (subnet.getCidr() == null || subnet.getCidr().isEmpty()) {
            throw new IllegalArgumentException(
                "Subnet '" + subnet.getName() + "' must have a cidr.");
        }

        // Subnet must have typeSubnet (lowerBound=1)
        if (subnet.getTypeSubnet() == null || subnet.getTypeSubnet().isEmpty()) {
            throw new IllegalArgumentException(
                "Subnet '" + subnet.getName() + "' must have a typeSubnet.");
        }

        // Subnet must belong to a VPC (lowerBound=1)
        if (subnet.getVpc() == null) {
            throw new IllegalArgumentException(
                "Subnet '" + subnet.getName() + "' must belong to a VPC.");
        }
    }

    private void validateSecurityGroup(SecurityGroup sg) {
        // SecurityGroup must belong to a VPC (lowerBound=1)
        if (sg.getVpc() == null) {
            throw new IllegalArgumentException(
                "SecurityGroup '" + sg.getName() + "' must belong to a VPC.");
        }
    }

    private void validateComputeInstance(ComputeInstance ci) {
        // ComputeInstance must have a subnet (lowerBound=1)
        if (ci.getSubnet() == null) {
            throw new IllegalArgumentException(
                "ComputeInstance '" + ci.getName() + "' must have a subnet.");
        }

        // ComputeInstance must have at least one security group (lowerBound=1)
        if (ci.getSecurityGroups().isEmpty()) {
            throw new IllegalArgumentException(
                "ComputeInstance '" + ci.getName() + "' must have at least one security group.");
        }
    }

    private void validateDatabaseInstance(DatabaseInstance db) {
        // DatabaseInstance must have an engine (lowerBound=1)
        if (db.getEngine() == null || db.getEngine().isEmpty()) {
            throw new IllegalArgumentException(
                "DatabaseInstance '" + db.getName() + "' must have an engine.");
        }

        // DatabaseInstance must have storageSize (lowerBound=1)
        if (db.getStorageSize() < 1) {
    throw new IllegalArgumentException(
        "DatabaseInstance '" + db.getName() + "' must have storageSize >= 1.");
}


        // Optional: subnet and security groups are not required by the metamodel
        // but are highly recommended for validation
    }

    private void validateLoadBalancer(LoadBalancer lb) {
        // LoadBalancer must have a type (lowerBound=1)
        if (lb.getType() == null || lb.getType().isEmpty()) {
            throw new IllegalArgumentException(
                "LoadBalancer '" + lb.getName() + "' must have a type.");
        }

        // LoadBalancer must have a VPC (lowerBound=1)
        if (lb.getVpc() == null) {
            throw new IllegalArgumentException(
                "LoadBalancer '" + lb.getName() + "' must belong to a VPC.");
        }

        // LoadBalancer must have at least one subnet (lowerBound=1)
        if (lb.getSubnets().isEmpty()) {
            throw new IllegalArgumentException(
                "LoadBalancer '" + lb.getName() + "' must have at least one subnet.");
        }
    }

    private void validateAutoScalingGroup(AutoScalingGroup asg) {
        // AutoScalingGroup must have minSize (lowerBound=1)
        if (asg.getMinSize() < 1) {
    throw new IllegalArgumentException(
        "AutoScalingGroup '" + asg.getName() + "' must have minSize >= 1.");
}

if (asg.getMaxSize() < 1) {
    throw new IllegalArgumentException(
        "AutoScalingGroup '" + asg.getName() + "' must have maxSize >= 1.");
}


        // Min must be <= max
        if (asg.getMinSize() > asg.getMaxSize()) {
            throw new IllegalArgumentException(
                "AutoScalingGroup '" + asg.getName() + "' minSize cannot exceed maxSize.");
        }

        // AutoScalingGroup must have a template (lowerBound=1)
        if (asg.getTemplate() == null) {
            throw new IllegalArgumentException(
                "AutoScalingGroup '" + asg.getName() + "' must have a template.");
        }

        // AutoScalingGroup must have at least one subnet (lowerBound=1)
        if (asg.getSubnets().isEmpty()) {
            throw new IllegalArgumentException(
                "AutoScalingGroup '" + asg.getName() + "' must have at least one subnet.");
        }

        // AutoScalingGroup must have at least one security group (lowerBound=1)
        if (asg.getSecurityGroups().isEmpty()) {
            throw new IllegalArgumentException(
                "AutoScalingGroup '" + asg.getName() + "' must have at least one security group.");
        }
    }
}