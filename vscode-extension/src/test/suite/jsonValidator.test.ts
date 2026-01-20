import * as assert from 'assert';
import { validateInfraJson } from '../../jsonValidator';

suite('JSON Validator Test Suite', () => {
    test('Should reject missing provider', () => {
        const invalid = {
            resources: [
                { type: 'VPC', name: 'test-vpc' }
            ]
        };
        
        const result = validateInfraJson(invalid);
        
        assert.strictEqual(result.valid, false);
        assert.ok(result.errors.length > 0);
        assert.ok(result.errors.some(e => e.includes('provider')));
    });

    test('Should reject missing resources', () => {
        const invalid = {
            provider: 'AWS'
        };
        
        const result = validateInfraJson(invalid);
        
        assert.strictEqual(result.valid, false);
        assert.ok(result.errors.length > 0);
        assert.ok(result.errors.some(e => e.includes('resources')));
    });

    test('Should detect reference failure', () => {
        const invalid = {
            provider: 'AWS',
            resources: [
                { type: 'Subnet', name: 'test-subnet', vpc: 'non-existent-vpc' }
            ]
        };
        
        const result = validateInfraJson(invalid);
        
        assert.strictEqual(result.valid, false);
        assert.ok(result.errors.length > 0);
        assert.ok(result.errors.some(e => e.includes('non-existent-vpc')));
    });

    test('Should validate correct infrastructure', () => {
        const valid = {
            provider: 'AWS',
            resources: [
                { type: 'VPC', name: 'main-vpc', cidrBlock: '10.0.0.0/16' },
                { type: 'Subnet', name: 'test-subnet', vpc: 'main-vpc', cidr: '10.0.1.0/24' }
            ]
        };
        
        const result = validateInfraJson(valid);
        
        assert.strictEqual(result.valid, true);
        assert.ok(result.normalized);
        assert.strictEqual(result.normalized.provider, 'AWS');
        assert.strictEqual(result.normalized.resources.length, 2);
    });

    test('Should normalize array fields', () => {
        const infra = {
            provider: 'AWS',
            resources: [
                { type: 'VPC', name: 'main-vpc' },
                { 
                    type: 'ComputeInstance', 
                    name: 'test-instance',
                    securityGroups: 'single-sg' // Should be normalized to array
                }
            ]
        };
        
        const result = validateInfraJson(infra);
        
        assert.strictEqual(result.valid, true);
        assert.ok(result.normalized);
        const instance = result.normalized.resources.find((r: any) => r.type === 'ComputeInstance');
        assert.ok(instance);
        assert.ok(Array.isArray(instance.securityGroups));
        assert.strictEqual(instance.securityGroups[0], 'single-sg');
    });
});
