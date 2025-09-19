/**
 * Database integration tests
 */

import { prisma } from '../setup';

describe('Database Connection', () => {
    test('should connect to database', async () => {
        // Simple query to test connection
        const result = await prisma.$queryRaw`SELECT 1 as test`;
        expect(result).toBeDefined();
    });

    test('should create and cleanup test data', async () => {
        // Create a test account
        const account = await prisma.account.create({
            data: {
                userEmail: 'test@database.com',
                balance: 100.50
            }
        });

        expect(account.userEmail).toBe('test@database.com');
        expect(Number(account.balance)).toBe(100.50);
        expect(account.createdAt).toBeDefined();
        expect(account.updatedAt).toBeDefined();

        // Verify it exists
        const found = await prisma.account.findUnique({
            where: { userEmail: 'test@database.com' }
        });

        expect(found).not.toBeNull();
        expect(found?.userEmail).toBe('test@database.com');
    });

    test('should start each test with clean database', async () => {
        // This test ensures that the previous test data was cleaned up
        const accounts = await prisma.account.findMany();
        expect(accounts).toHaveLength(0);

        const transactions = await prisma.transaction.findMany();
        expect(transactions).toHaveLength(0);
    });

    test('should handle transactions', async () => {
        // Create account
        const account = await prisma.account.create({
            data: {
                userEmail: 'transaction-test@database.com',
                balance: 50
            }
        });

        // Create transaction
        const transaction = await prisma.transaction.create({
            data: {
                userEmail: account.userEmail,
                amount: 25,
                type: 'receive'
            }
        });

        expect(transaction.userEmail).toBe(account.userEmail);
        expect(Number(transaction.amount)).toBe(25);
        expect(transaction.type).toBe('receive');
        expect(transaction.id).toBeDefined();
        expect(transaction.createdAt).toBeDefined();
    });

    test('should enforce foreign key constraints', async () => {
        // Try to create transaction for non-existent account
        await expect(
            prisma.transaction.create({
                data: {
                    userEmail: 'nonexistent@test.com',
                    amount: 100,
                    type: 'send'
                }
            })
        ).rejects.toThrow();
    });
});