/**
 * Account API integration tests
 */

import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/config';

describe('Account API Integration', () => {
    describe('POST /api/v1/accounts', () => {
        test('should create account successfully', async () => {
            const accountData = {
                userEmail: 'create@test.com',
                initialBalance: 100.50
            };

            const response = await request(app)
                .post('/api/v1/accounts')
                .send(accountData)
                .expect(201);

            expect(response.body.success).toBe(true);
            expect(response.body.data.userEmail).toBe(accountData.userEmail);
            expect(Number(response.body.data.balance)).toBe(accountData.initialBalance);
            expect(response.body.message).toBe('Account created successfully');
        });

        test('should create account with default balance', async () => {
            const accountData = {
                userEmail: 'default@test.com'
            };

            const response = await request(app)
                .post('/api/v1/accounts')
                .send(accountData)
                .expect(201);

            expect(response.body.data.userEmail).toBe(accountData.userEmail);
            expect(Number(response.body.data.balance)).toBe(0);
        });

        test('should return 400 for invalid email', async () => {
            const accountData = {
                userEmail: 'invalid-email',
                initialBalance: 100
            };

            const response = await request(app)
                .post('/api/v1/accounts')
                .send(accountData)
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toContain('valid email');
        });

        test('should return 400 for negative initial balance', async () => {
            const accountData = {
                userEmail: 'negative@test.com',
                initialBalance: -50
            };

            const response = await request(app)
                .post('/api/v1/accounts')
                .send(accountData)
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toContain('negative');
        });

        test('should return 409 for duplicate email', async () => {
            const accountData = {
                userEmail: 'duplicate@test.com',
                initialBalance: 100
            };

            // Create first account
            await request(app)
                .post('/api/v1/accounts')
                .send(accountData)
                .expect(201);

            // Try to create duplicate
            const response = await request(app)
                .post('/api/v1/accounts')
                .send(accountData)
                .expect(409);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toContain('already exists');
        });
    });

    describe('GET /api/v1/accounts/:userEmail', () => {
        beforeEach(async () => {
            await prisma.account.create({
                data: {
                    userEmail: 'get@test.com',
                    balance: 150.75
                }
            });
        });

        test('should get account successfully', async () => {
            const response = await request(app)
                .get('/api/v1/accounts/get@test.com')
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data.userEmail).toBe('get@test.com');
            expect(Number(response.body.data.balance)).toBe(150.75);
        });

        test('should return 404 for non-existent account', async () => {
            const response = await request(app)
                .get('/api/v1/accounts/nonexistent@test.com')
                .expect(404);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toContain('not found');
        });

        test('should return 400 for invalid email format', async () => {
            const response = await request(app)
                .get('/api/v1/accounts/invalid-email')
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toContain('valid email');
        });
    });

    describe('GET /api/v1/accounts', () => {
        beforeEach(async () => {
            // Create test accounts
            await prisma.account.createMany({
                data: [
                    { userEmail: 'list1@test.com', balance: 100 },
                    { userEmail: 'list2@test.com', balance: 200 },
                    { userEmail: 'list3@test.com', balance: 300 },
                    { userEmail: 'list4@test.com', balance: 400 },
                    { userEmail: 'list5@test.com', balance: 500 }
                ]
            });
        });

        test('should get all accounts with default pagination', async () => {
            const response = await request(app)
                .get('/api/v1/accounts')
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data.data).toHaveLength(5);
            expect(response.body.data.pagination.page).toBe(1);
            expect(response.body.data.pagination.limit).toBe(10);
            expect(response.body.data.pagination.total).toBe(5);
        });

        test('should handle pagination correctly', async () => {
            const response = await request(app)
                .get('/api/v1/accounts?page=2&limit=2')
                .expect(200);

            expect(response.body.data.data).toHaveLength(2);
            expect(response.body.data.pagination.page).toBe(2);
            expect(response.body.data.pagination.limit).toBe(2);
            expect(response.body.data.pagination.total).toBe(5);
            expect(response.body.data.pagination.totalPages).toBe(3);
        });

        test('should validate pagination parameters', async () => {
            const response = await request(app)
                .get('/api/v1/accounts?page=0&limit=200')
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toContain('Page must be at least 1');
        });
    });

    describe('PUT /api/v1/accounts/:userEmail', () => {
        beforeEach(async () => {
            await prisma.account.create({
                data: {
                    userEmail: 'update@test.com',
                    balance: 100
                }
            });
        });

        test('should update account balance', async () => {
            const updateData = { balance: 250.50 };

            const response = await request(app)
                .put('/api/v1/accounts/update@test.com')
                .send(updateData)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(Number(response.body.data.balance)).toBe(250.50);
            expect(response.body.message).toBe('Account updated successfully');
        });

        test('should update account email', async () => {
            const updateData = { userEmail: 'new-email@test.com' };

            const response = await request(app)
                .put('/api/v1/accounts/update@test.com')
                .send(updateData)
                .expect(200);

            expect(response.body.data.userEmail).toBe('new-email@test.com');
        });

        test('should return 400 for negative balance', async () => {
            const updateData = { balance: -50 };

            const response = await request(app)
                .put('/api/v1/accounts/update@test.com')
                .send(updateData)
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toContain('negative');
        });

        test('should return 404 for non-existent account', async () => {
            const updateData = { balance: 100 };

            const response = await request(app)
                .put('/api/v1/accounts/nonexistent@test.com')
                .send(updateData)
                .expect(404);

            expect(response.body.success).toBe(false);
        });

        test('should return 400 for empty update', async () => {
            const response = await request(app)
                .put('/api/v1/accounts/update@test.com')
                .send({})
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.error).toContain('At least one field');
        });
    });

    describe('DELETE /api/v1/accounts/:userEmail', () => {
        beforeEach(async () => {
            await prisma.account.create({
                data: {
                    userEmail: 'delete@test.com',
                    balance: 100
                }
            });
        });

        test('should soft delete account', async () => {
            const response = await request(app)
                .delete('/api/v1/accounts/delete@test.com')
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Account deleted successfully');

            // Verify account is soft-deleted
            const account = await prisma.account.findUnique({
                where: { userEmail: 'delete@test.com' }
            });
            expect(account?.deletedAt).not.toBeNull();
        });

        test('should return 404 for non-existent account', async () => {
            const response = await request(app)
                .delete('/api/v1/accounts/nonexistent@test.com')
                .expect(404);

            expect(response.body.success).toBe(false);
        });
    });

    describe('POST /api/v1/accounts/:userEmail/restore', () => {
        beforeEach(async () => {
            await prisma.account.create({
                data: {
                    userEmail: 'restore@test.com',
                    balance: 100,
                    deletedAt: new Date()
                }
            });
        });

        test('should restore soft-deleted account', async () => {
            const response = await request(app)
                .post('/api/v1/accounts/restore@test.com/restore')
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.data.deletedAt).toBeNull();
            expect(response.body.message).toBe('Account restored successfully');
        });

        test('should return 404 for non-existent account', async () => {
            const response = await request(app)
                .post('/api/v1/accounts/nonexistent@test.com/restore')
                .expect(404);

            expect(response.body.success).toBe(false);
        });
    });

    describe('HEAD /api/v1/accounts/:userEmail', () => {
        beforeEach(async () => {
            await prisma.account.create({
                data: {
                    userEmail: 'exists@test.com',
                    balance: 100
                }
            });
        });

        test('should return 200 for existing account', async () => {
            await request(app)
                .head('/api/v1/accounts/exists@test.com')
                .expect(200);
        });

        test('should return 404 for non-existent account', async () => {
            await request(app)
                .head('/api/v1/accounts/nonexistent@test.com')
                .expect(404);
        });
    });
});