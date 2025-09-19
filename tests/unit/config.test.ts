/**
 * Configuration tests
 */

import config from '../../src/config/environment';

describe('Configuration', () => {
    test('should load test environment', () => {
        expect(process.env.NODE_ENV).toBe('test');
    });

    test('should have required configuration values', () => {
        expect(config.nodeEnv).toBe('test');
        expect(config.isTest).toBe(true);
        expect(config.isDevelopment).toBe(false);
        expect(config.isProduction).toBe(false);
    });

    test('should have database URL', () => {
        expect(config.databaseUrl).toBeDefined();
        expect(config.databaseUrl).toContain('postgresql://');
        expect(config.databaseUrl).toContain('test'); // Should use test database
    });

    test('should have valid port', () => {
        expect(config.port).toBeGreaterThan(0);
        expect(config.port).toBeLessThanOrEqual(65535);
    });

    test('should have API version', () => {
        expect(config.apiVersion).toBeDefined();
        expect(typeof config.apiVersion).toBe('string');
    });
});