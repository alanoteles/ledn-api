import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/config';

describe('Transaction API Integration Tests', () => {
    afterAll(async () => {
        await prisma.$disconnect();
    });

    // beforeEach(async () => {
        beforeEach(async () => {
            // Clean up data before each test
            await prisma.transaction.deleteMany();
            await prisma.account.deleteMany();
        });
    // })

    describe('POST /api/v1/transactions', () => {
        it('should create a new transaction for existing account', async () => {
            // First create an account
            await request(app)
                .post('/api/v1/accounts')
                .send({
                    userEmail: 'test@example.com',
                    initialBalance: 100,
                });

            const response = await request(app)
                .post('/api/v1/transactions')
                .send({
                    userEmail: 'test@example.com',
                    amount: 50,
                    type: 'receive',
                });

            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toMatchObject({
                userEmail: 'test@example.com',
                amount: 50,
                type: 'receive',
            });
            expect(response.body.data.id).toBeDefined();
        });

        it('should reject transaction for non-existent account', async () => {
            const response = await request(app)
                .post('/api/v1/transactions')
                .send({
                    userEmail: 'nonexistent@example.com',
                    amount: 50,
                    type: 'receive',
                });

            expect(response.status).toBe(404);
            expect(response.body.success).toBe(false);
        });

        it('should reject send transaction with insufficient funds', async () => {
            // Create account with initial balance
            await request(app)
                .post('/api/v1/accounts')
                .send({
                    userEmail: 'test@example.com',
                    initialBalance: 100,
                });

            const response = await request(app)
                .post('/api/v1/transactions')
                .send({
                    userEmail: 'test@example.com',
                    amount: 150, // More than balance
                    type: 'send',
                });

            expect(response.status).toBe(409);
            expect(response.body.success).toBe(false);
        });

        it('should validate transaction data', async () => {
            const response = await request(app)
                .post('/api/v1/transactions')
                .send({
                    userEmail: 'invalid-email',
                    amount: -50, // Negative amount
                    type: 'invalid-type',
                });

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });
    });

    describe('GET /api/v1/transactions', () => {
        beforeEach(async () => {
            // Create test accounts and transactions
            await request(app)
                .post('/api/v1/accounts')
                .send({ userEmail: 'user1@example.com', initialBalance: 100 });

            await request(app)
                .post('/api/v1/accounts')
                .send({ userEmail: 'user2@example.com', initialBalance: 200 });

            // Create test transactions
            const tx1 = await request(app)
                .post('/api/v1/transactions')
                .send({ userEmail: 'user1@example.com', amount: 50, type: 'receive' });
            console.log('Transaction 1 status:', tx1.status, tx1.body);

            const tx2 = await request(app)
                .post('/api/v1/transactions')
                .send({ userEmail: 'user2@example.com', amount: 30, type: 'send' });
            console.log('Transaction 2 status:', tx2.status, tx2.body);
        });

        it('should list all transactions', async () => {
            const response = await request(app)
                .get('/api/v1/transactions');

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toHaveLength(2);
            expect(response.body.pagination).toMatchObject({
                page: 1,
                limit: 10,
                total: 2,
                totalPages: 1,
                hasNext: false,
                hasPrev: false,
            });
        });

        it('should filter transactions by user email', async () => {
            const response = await request(app)
                .get('/api/v1/transactions?userEmail=user1@example.com');

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toHaveLength(1);
            expect(response.body.data[0].userEmail).toBe('user1@example.com');
        });

        it('should filter transactions by type', async () => {
            const response = await request(app)
                .get('/api/v1/transactions?type=send');

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toHaveLength(1);
            expect(response.body.data[0].type).toBe('send');
        });

        it('should paginate results', async () => {
            const response = await request(app)
                .get('/api/v1/transactions?page=1&limit=1');

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toHaveLength(1);
            expect(response.body.pagination.hasNext).toBe(true);
        });
    });

    describe('GET /api/v1/transactions/:id', () => {
        let transactionId: string;

        beforeEach(async () => {
            await request(app)
                .post('/api/v1/accounts')
                .send({ userEmail: 'test@example.com', initialBalance: 100 });

            const createResponse = await request(app)
                .post('/api/v1/transactions')
                .send({ userEmail: 'test@example.com', amount: 50, type: 'receive' });

            transactionId = createResponse.body.data.id;
        });

        it('should get transaction by ID', async () => {
            const response = await request(app)
                .get(`/api/v1/transactions/${transactionId}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data.id).toBe(transactionId);
        });

        it('should return 404 for non-existent transaction', async () => {
            const response = await request(app)
                .get('/api/v1/transactions/550e8400-e29b-41d4-a716-446655440000');

            expect(response.status).toBe(404);
            expect(response.body.success).toBe(false);
        });

        it('should validate UUID format', async () => {
            const response = await request(app)
                .get('/api/v1/transactions/invalid-uuid');

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });
    });

    describe('POST /api/v1/transfers', () => {
        beforeEach(async () => {
            // Create two accounts
            await request(app)
                .post('/api/v1/accounts')
                .send({ userEmail: 'sender@example.com', initialBalance: 100 });

            await request(app)
                .post('/api/v1/accounts')
                .send({ userEmail: 'receiver@example.com', initialBalance: 50 });
        });

        it('should transfer money between accounts', async () => {
            const response = await request(app)
                .post('/api/v1/transactions/transfers')
                .send({
                    fromEmail: 'sender@example.com',
                    toEmail: 'receiver@example.com',
                    amount: 30,
                });

            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toMatchObject({
                fromEmail: 'sender@example.com',
                toEmail: 'receiver@example.com',
                amount: 30,
            });
            expect(response.body.data.sendTransaction).toBeDefined();
            expect(response.body.data.receiveTransaction).toBeDefined();
        });

        it('should reject transfer with insufficient funds', async () => {
            const response = await request(app)
                .post('/api/v1/transactions/transfers')
                .send({
                    fromEmail: 'sender@example.com',
                    toEmail: 'receiver@example.com',
                    amount: 150, // More than sender balance
                });

            expect(response.status).toBe(409);
            expect(response.body.success).toBe(false);
        });

        it('should reject transfer to same account', async () => {
            const response = await request(app)
                .post('/api/v1/transactions/transfers')
                .send({
                    fromEmail: 'sender@example.com',
                    toEmail: 'sender@example.com',
                    amount: 30,
                });

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });
    });

    describe('Account Transaction Routes', () => {
        beforeEach(async () => {
            await request(app)
                .post('/api/v1/accounts')
                .send({ userEmail: 'test@example.com', initialBalance: 100 });
        });

        describe('GET /api/v1/accounts/:userEmail/transactions', () => {
            it('should get transactions for specific account', async () => {
                // Create some transactions
                await request(app)
                    .post('/api/v1/transactions')
                    .send({ userEmail: 'test@example.com', amount: 50, type: 'receive' });

                const response = await request(app)
                    .get('/api/v1/accounts/test@example.com/transactions');

                expect(response.status).toBe(200);
                expect(response.body.success).toBe(true);
                expect(response.body.data).toHaveLength(1);
                expect(response.body.data[0].userEmail).toBe('test@example.com');
            });

            it('should return 404 for non-existent account', async () => {
                const response = await request(app)
                    .get('/api/v1/accounts/nonexistent@example.com/transactions');

                expect(response.status).toBe(404);
                expect(response.body.success).toBe(false);
            });
        });

        describe('POST /api/v1/accounts/:userEmail/deposit', () => {
            it('should deposit money to account', async () => {
                const response = await request(app)
                    .post('/api/v1/accounts/test@example.com/deposit')
                    .send({ amount: 50 });

                expect(response.status).toBe(201);
                expect(response.body.success).toBe(true);
                expect(response.body.data).toMatchObject({
                    userEmail: 'test@example.com',
                    amount: 50,
                    type: 'receive',
                });
            });
        });

        describe('POST /api/v1/accounts/:userEmail/withdraw', () => {
            it('should withdraw money from account', async () => {
                const response = await request(app)
                    .post('/api/v1/accounts/test@example.com/withdraw')
                    .send({ amount: 30 });

                expect(response.status).toBe(201);
                expect(response.body.success).toBe(true);
                expect(response.body.data).toMatchObject({
                    userEmail: 'test@example.com',
                    amount: 30,
                    type: 'send',
                });
            });

            it('should reject withdrawal with insufficient funds', async () => {
                const response = await request(app)
                    .post('/api/v1/accounts/test@example.com/withdraw')
                    .send({ amount: 150 });

                expect(response.status).toBe(409);
                expect(response.body.success).toBe(false);
            });
        });
    });

    describe('DELETE /api/v1/transactions/:id', () => {
        let transactionId: string;

        beforeEach(async () => {
            await request(app)
                .post('/api/v1/accounts')
                .send({ userEmail: 'test@example.com', initialBalance: 100 });

            const createResponse = await request(app)
                .post('/api/v1/transactions')
                .send({ userEmail: 'test@example.com', amount: 50, type: 'receive' });

            transactionId = createResponse.body.data.id;
        });

        it('should delete transaction', async () => {
            const response = await request(app)
                .delete(`/api/v1/transactions/${transactionId}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);

            // Verify transaction is deleted
            const getResponse = await request(app)
                .get(`/api/v1/transactions/${transactionId}`);

            expect(getResponse.status).toBe(404);
        });

        it('should return 404 for non-existent transaction', async () => {
            const response = await request(app)
                .delete('/api/v1/transactions/550e8400-e29b-41d4-a716-446655440000');

            expect(response.status).toBe(404);
            expect(response.body.success).toBe(false);
        });
    });

    describe('Balance Consistency', () => {
        it('should maintain correct balance after multiple transactions', async () => {
            // Create account
            const createResponse = await request(app)
                .post('/api/v1/accounts')
                .send({ userEmail: 'test@example.com', initialBalance: 100 });
            console.log('Account created:', createResponse.status, createResponse.body);

            // Check initial balance
            const initialBalance = await request(app)
                .get('/api/v1/accounts/test@example.com');
            console.log('Initial balance:', initialBalance.body.data.balance);

            // Deposit
            const depositResponse = await request(app)
                .post('/api/v1/accounts/test@example.com/deposit')
                .send({ amount: 50 });
            console.log('Deposit response:', depositResponse.status, depositResponse.body);

            // Check balance after deposit
            const afterDeposit = await request(app)
                .get('/api/v1/accounts/test@example.com');
            console.log('Balance after deposit:', afterDeposit.body.data.balance);

            // Withdraw
            const withdrawResponse = await request(app)
                .post('/api/v1/accounts/test@example.com/withdraw')
                .send({ amount: 30 });
            console.log('Withdraw response:', withdrawResponse.status, withdrawResponse.body);

            // Check final balance
            const accountResponse = await request(app)
                .get('/api/v1/accounts/test@example.com');
            console.log('Final balance:', accountResponse.body.data.balance);

            expect(accountResponse.body.data.balance).toBe(120); // 100 + 50 - 30
        });

        it('should maintain correct balances after transfer', async () => {
            // Create accounts
            await request(app)
                .post('/api/v1/accounts')
                .send({ userEmail: 'sender@example.com', initialBalance: 100 });

            await request(app)
                .post('/api/v1/accounts')
                .send({ userEmail: 'receiver@example.com', initialBalance: 50 });

            // Transfer
            await request(app)
                .post('/api/v1/transactions/transfers')
                .send({
                    fromEmail: 'sender@example.com',
                    toEmail: 'receiver@example.com',
                    amount: 30,
                });

            // Check balances
            const [senderResponse, receiverResponse] = await Promise.all([
                request(app).get('/api/v1/accounts/sender@example.com'),
                request(app).get('/api/v1/accounts/receiver@example.com'),
            ]);

            expect(senderResponse.body.data.balance).toBe(70); // 100 - 30
            expect(receiverResponse.body.data.balance).toBe(80); // 50 + 30
        });
    });
});