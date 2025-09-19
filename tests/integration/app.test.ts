/**
 * Express app integration tests
 */

import request from 'supertest';
import app from '../../src/app';

describe('Express App', () => {
    describe('Health Endpoints', () => {
        test('GET /health should return 200', async () => {
            const response = await request(app)
                .get('/health')
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Service is healthy');
            expect(response.body.data).toBeDefined();
            expect(response.body.data.timestamp).toBeDefined();
            expect(response.body.data.uptime).toBeDefined();
            expect(response.body.data.environment).toBe('test');
        });

        test('GET /health/detailed should return detailed info', async () => {
            const response = await request(app)
                .get('/health/detailed')
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data).toBeDefined();
            expect(response.body.data.database).toBeDefined();
            expect(response.body.data.memory).toBeDefined();
        });

        test('GET /ready should return readiness status', async () => {
            const response = await request(app)
                .get('/ready');

            expect([200, 503]).toContain(response.status);
            expect(response.body.status).toBeDefined();
        });

        test('GET /live should return 200', async () => {
            const response = await request(app)
                .get('/live')
                .expect(200);

            expect(response.body.status).toBe('alive');
        });
    });

    describe('API Info Endpoint', () => {
        test('GET /api/v1 should return API information', async () => {
            const response = await request(app)
                .get('/api/v1')
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Ledn Backend Challenge API');
            expect(response.body.data).toBeDefined();
            expect(response.body.data.version).toBe('v1');
            expect(response.body.data.endpoints).toBeDefined();
            expect(response.body.data.endpoints.accounts).toBeDefined();
            expect(response.body.data.endpoints.transactions).toBeDefined();
            expect(response.body.data.endpoints.transfers).toBeDefined();
        });
    });

    describe('404 Handler', () => {
        test('should return 404 for non-existent routes', async () => {
            const response = await request(app)
                .get('/non-existent-route')
                .expect(404);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toContain('Route GET /non-existent-route not found');
        });

        test('should return 404 for non-existent API routes', async () => {
            const response = await request(app)
                .post('/api/v1/invalid-endpoint')
                .expect(404);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toContain('not found');
        });
    });

    describe('Request Parsing', () => {
        test('should parse JSON requests', async () => {
            // We don't have POST endpoints yet, but we can test the middleware
            const response = await request(app)
                .post('/api/v1/test')
                .send({ test: 'data' })
                .set('Content-Type', 'application/json')
                .expect(404); // 404 is expected since route doesn't exist

            // The fact that we get 404 (not 400) means JSON was parsed successfully
            expect(response.body.error).toContain('not found');
        });
    });

    describe('Security Headers', () => {
        test('should include security headers', async () => {
            const response = await request(app)
                .get('/health');

            // Helmet should add these headers
            expect(response.headers['x-content-type-options']).toBeDefined();
            expect(response.headers['x-frame-options']).toBeDefined();
        });
    });

    describe('CORS', () => {
        test('should handle CORS headers', async () => {
            const response = await request(app)
                .options('/health')
                .set('Origin', 'http://localhost:3000')
                .set('Access-Control-Request-Method', 'GET');

            expect(response.headers['access-control-allow-origin']).toBeDefined();
        });
    });
});