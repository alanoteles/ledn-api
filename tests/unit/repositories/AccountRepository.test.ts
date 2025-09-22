/**
 * AccountRepository unit tests
 */

import { AccountRepository } from '../../../src/repositories/AccountRepository';
import { prisma } from '../../../src/config';

describe('AccountRepository', () => {
    let accountRepository: AccountRepository;

    beforeEach(() => {
        accountRepository = new AccountRepository(prisma);
    });

    describe('create', () => {
        test('should create account with default balance', async () => {
            const userEmail = 'test@create.com';

            const account = await accountRepository.create(userEmail);

            expect(account.userEmail).toBe(userEmail);
            expect(Number(account.balance)).toBe(0);
            expect(account.createdAt).toBeDefined();
            expect(account.updatedAt).toBeDefined();
            expect(account.deletedAt).toBeNull();
        });

        test('should create account with initial balance', async () => {
            const userEmail = 'test@balance.com';
            const initialBalance = 100.50;

            const account = await accountRepository.create(userEmail, initialBalance);

            expect(account.userEmail).toBe(userEmail);
            expect(Number(account.balance)).toBe(initialBalance);
        });

        test('should throw error for negative initial balance', async () => {
            const userEmail = 'test@negative.com';

            await expect(
                accountRepository.create(userEmail, -10)
            ).rejects.toThrow('Initial balance cannot be negative');
        });
    });

    describe('findByEmail', () => {
        test('should find existing account', async () => {
            const userEmail = 'test@find.com';
            await accountRepository.create(userEmail, 50);

            const found = await accountRepository.findByEmail(userEmail);

            expect(found).not.toBeNull();
            expect(found?.userEmail).toBe(userEmail);
            expect(Number(found?.balance)).toBe(50);
        });

        test('should return null for non-existent account', async () => {
            const found = await accountRepository.findByEmail('nonexistent@test.com');

            expect(found).toBeNull();
        });

        test('should exclude soft-deleted accounts by default', async () => {
            const userEmail = 'test@deleted.com';
            await accountRepository.create(userEmail);
            await accountRepository.softDelete(userEmail);

            const found = await accountRepository.findByEmail(userEmail);

            expect(found).toBeNull();
        });

        test('should include soft-deleted accounts when requested', async () => {
            const userEmail = 'test@deleted-include.com';
            await accountRepository.create(userEmail);
            await accountRepository.softDelete(userEmail);

            const found = await accountRepository.findByEmail(userEmail, true);

            expect(found).not.toBeNull();
            expect(found?.deletedAt).not.toBeNull();
        });
    });

    describe('findAll', () => {
        beforeEach(async () => {
            // Create test accounts
            await accountRepository.create('user1@test.com', 100);
            await accountRepository.create('user2@test.com', 200);
            await accountRepository.create('user3@test.com', 300);

            // Create and delete one account
            await accountRepository.create('deleted@test.com', 400);
            await accountRepository.softDelete('deleted@test.com');
        });

        test('should return paginated accounts', async () => {
            const result = await accountRepository.findAll({ page: 1, limit: 2 });

            expect(result.accounts).toHaveLength(2);
            expect(result.total).toBe(3); // Excludes soft-deleted
        });

        test('should exclude soft-deleted accounts by default', async () => {
            const result = await accountRepository.findAll();

            expect(result.total).toBe(3);
            expect(result.accounts.every(acc => acc.deletedAt === null)).toBe(true);
        });

        test('should include soft-deleted accounts when requested', async () => {
            const result = await accountRepository.findAll({}, true);

            expect(result.total).toBe(4); // Includes soft-deleted
        });

        test('should handle pagination correctly', async () => {
            const page1 = await accountRepository.findAll({ page: 1, limit: 2 });
            const page2 = await accountRepository.findAll({ page: 2, limit: 2 });

            expect(page1.accounts).toHaveLength(2);
            expect(page2.accounts).toHaveLength(1);
            expect(page1.total).toBe(3);
            expect(page2.total).toBe(3);
        });
    });

    describe('update', () => {
        test('should update account successfully', async () => {
            const userEmail = 'test@update.com';
            await accountRepository.create(userEmail, 100);

            const updated = await accountRepository.update(userEmail, { balance: 150 });

            expect(Number(updated.balance)).toBe(150);
            expect(updated.userEmail).toBe(userEmail);
        });

        test('should throw error for non-existent account', async () => {
            await expect(
                accountRepository.update('nonexistent@test.com', { balance: 100 })
            ).rejects.toThrow();
        });
    });

    describe('updateBalance', () => {
        test('should update balance successfully', async () => {
            const userEmail = 'test@balance-update.com';
            await accountRepository.create(userEmail, 100);

            const updated = await accountRepository.updateBalance(userEmail, 250);

            expect(Number(updated.balance)).toBe(250);
        });

        test('should throw error for negative balance', async () => {
            const userEmail = 'test@negative-balance.com';
            await accountRepository.create(userEmail, 100);

            await expect(
                accountRepository.updateBalance(userEmail, -50)
            ).rejects.toThrow('Balance cannot be negative');
        });

        test('should not update soft-deleted account', async () => {
            const userEmail = 'test@deleted-balance.com';
            await accountRepository.create(userEmail, 100);
            await accountRepository.softDelete(userEmail);

            await expect(
                accountRepository.updateBalance(userEmail, 200)
            ).rejects.toThrow();
        });
    });

    describe('softDelete', () => {
        test('should soft delete account', async () => {
            const userEmail = 'test@soft-delete.com';
            await accountRepository.create(userEmail);

            await accountRepository.softDelete(userEmail);

            const found = await accountRepository.findByEmail(userEmail, true);
            expect(found?.deletedAt).not.toBeNull();
        });

        test('should throw error for non-existent account', async () => {
            await expect(
                accountRepository.softDelete('nonexistent@test.com')
            ).rejects.toThrow();
        });

        test('should throw error for already deleted account', async () => {
            const userEmail = 'test@already-deleted.com';
            await accountRepository.create(userEmail);
            await accountRepository.softDelete(userEmail);

            await expect(
                accountRepository.softDelete(userEmail)
            ).rejects.toThrow();
        });
    });

    describe('restore', () => {
        test('should restore soft-deleted account', async () => {
            const userEmail = 'test@restore.com';
            await accountRepository.create(userEmail);
            await accountRepository.softDelete(userEmail);

            const restored = await accountRepository.restore(userEmail);

            expect(restored.deletedAt).toBeNull();
        });

        test('should throw error for non-deleted account', async () => {
            const userEmail = 'test@not-deleted.com';
            await accountRepository.create(userEmail);

            await expect(
                accountRepository.restore(userEmail)
            ).rejects.toThrow();
        });
    });

    describe('exists', () => {
        test('should return true for existing account', async () => {
            const userEmail = 'test@exists.com';
            await accountRepository.create(userEmail);

            const exists = await accountRepository.exists(userEmail);

            expect(exists).toBe(true);
        });

        test('should return false for non-existent account', async () => {
            const exists = await accountRepository.exists('nonexistent@test.com');

            expect(exists).toBe(false);
        });

        test('should return false for soft-deleted account', async () => {
            const userEmail = 'test@deleted-exists.com';
            await accountRepository.create(userEmail);
            await accountRepository.softDelete(userEmail);

            const exists = await accountRepository.exists(userEmail);

            expect(exists).toBe(false);
        });
    });
});