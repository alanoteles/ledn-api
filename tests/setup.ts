import testDatabaseManager from './testDatabaseManager';

// Global test setup
beforeAll(async () => {
    // Setup isolated test database
    await testDatabaseManager.setup();
}, 30000);

// Global test teardown
afterAll(async () => {
    // Cleanup test database
    await testDatabaseManager.teardown();
}, 10000);

// Clean data between tests (but keep schema)
beforeEach(async () => {
    await testDatabaseManager.cleanupData();
});

// Export Prisma client for tests
export const prisma = testDatabaseManager.getPrismaClient();