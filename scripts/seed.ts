#!/usr/bin/env ts-node

/**
 * Database Seeding Script for Ledn Backend Challenge
 *
 * This script populates the database with real JSON data provided by the company.
 *
 * Usage:
 *   npm run db:seed          # Development mode (small files)
 *   npm run db:seed:dev      # Development mode explicitly
 *   npm run db:seed:test     # Test environment
 *
 * Environment-based file selection:
 *   - Development: accounts-api.json (9KB) + transactions-api.json (87KB)
 *   - Production: accounts-api-large.json (944KB) + transactions-api-large.json (8.3MB)
 *
 * Features:
 *   ✅ Processes real company JSON data
 *   ✅ Generates realistic timestamps for transactions
 *   ✅ Validates data integrity
 *   ✅ Batch processing for performance
 *   ✅ Balance verification
 *   ✅ Comprehensive logging
 *   ✅ Environment-aware file selection
 */

import { config } from 'dotenv';
import path from 'path';

// Load environment variables
const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
config({ path: path.join(process.cwd(), envFile) });

// Import the seeder after env is loaded
import { PrismaClient, TransactionType } from '@prisma/client';
import * as fs from 'fs/promises';
import logger from '../src/utils/logger';

// Types para os dados JSON
interface AccountJSON {
    userEmail: string;
    balance: number;
    updatedAt: string;
}

interface TransactionJSON {
    userEmail: string;
    amount: number;
    type: 'send' | 'receive';
    createdAt: string | null;
}

interface SeedConfig {
    batchSize: number;
    timestampRange: {
        startDate: Date;
        endDate: Date;
    };
    generateTimestamps: boolean;
}

interface SeedingStats {
    accountsProcessed: number;
    transactionsProcessed: number;
    validationErrors: number;
    balanceDiscrepancies: number;
    processingTime: number;
}

class DatabaseSeeder {
    private prisma: PrismaClient;
    private config: SeedConfig;
    private stats: SeedingStats;

    constructor() {
        this.prisma = new PrismaClient({
            log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['warn', 'error']
        });
        this.config = this.getConfigForEnvironment();
        this.stats = {
            accountsProcessed: 0,
            transactionsProcessed: 0,
            validationErrors: 0,
            balanceDiscrepancies: 0,
            processingTime: 0
        };
    }

    private getErrorMessage(error: unknown): string {
        if (error instanceof Error) {
            return error.message;
        }
        return String(error);
    }

    private getConfigForEnvironment(): SeedConfig {
        const environment = process.env.NODE_ENV || 'development';
        const isDevelopment = environment === 'development';
        const isTest = environment === 'test';

        return {
            batchSize: isTest ? 50 : isDevelopment ? 100 : 500,
            timestampRange: {
                startDate: new Date('2018-01-01T00:00:00Z'),
                endDate: new Date('2021-12-31T23:59:59Z')
            },
            generateTimestamps: true
        };
    }

    private getFileNamesForEnvironment(): { accountsFile: string; transactionsFile: string } {
        const environment = process.env.NODE_ENV || 'development';
        const useSmallFiles = environment === 'development' || environment === 'test';

        return {
            accountsFile: useSmallFiles ? 'accounts-api.json' : 'accounts-api-large.json',
            transactionsFile: useSmallFiles ? 'transactions-api.json' : 'transactions-api-large.json'
        };
    }

    private async checkDataDirectory(): Promise<void> {
        const dataDir = path.join(process.cwd(), 'data');

        try {
            await fs.access(dataDir);
        } catch {
            logger.error(`Data directory not found: ${dataDir}`);
            logger.info('Please ensure the following files exist in the data/ directory:');
            logger.info('  - accounts-api.json (9KB - development)');
            logger.info('  - accounts-api-large.json (944KB - production)');
            logger.info('  - transactions-api.json (87KB - development)');
            logger.info('  - transactions-api-large.json (8.3MB - production)');
            throw new Error('Data directory not found');
        }

        // Check if required files exist
        const { accountsFile, transactionsFile } = this.getFileNamesForEnvironment();
        const files = [accountsFile, transactionsFile];

        for (const file of files) {
            const filePath = path.join(dataDir, file);
            try {
                await fs.access(filePath);
                const stats = await fs.stat(filePath);
                logger.info(`✓ Found ${file} (${(stats.size / 1024).toFixed(1)}KB)`);
            } catch {
                logger.error(`❌ Required file not found: ${filePath}`);
                throw new Error(`Required file not found: ${file}`);
            }
        }
    }

    private async loadJSONFile<T>(filename: string): Promise<T[]> {
        try {
            const filePath = path.join(process.cwd(), 'data', filename);
            const fileContent = await fs.readFile(filePath, 'utf-8');

            logger.info(`Loading ${filename}...`);
            const data = JSON.parse(fileContent) as T[];

            if (!Array.isArray(data)) {
                throw new Error(`File ${filename} does not contain an array`);
            }

            logger.info(`✓ Loaded ${data.length.toLocaleString()} records from ${filename}`);
            return data;
        } catch (error) {
            logger.error(`Failed to load file ${filename}:`, error);
            const errorMessage = this.getErrorMessage(error);
            throw new Error(`Could not load ${filename}: ${errorMessage}`);
        }
    }

    private generateTimestampForUser(userEmail: string, transactionIndex: number, totalTransactions: number): Date {
        const { startDate, endDate } = this.config.timestampRange;

        // Create deterministic but realistic distribution
        const userSeed = this.hashString(userEmail);
        const random = this.seededRandom(userSeed + transactionIndex);

        // Distribute transactions over time with some clustering
        const progress = transactionIndex / Math.max(totalTransactions - 1, 1);
        const timeRange = endDate.getTime() - startDate.getTime();

        // Base time with some randomness
        const baseTime = startDate.getTime() + (progress * timeRange);
        const randomOffset = (random() - 0.5) * 60 * 24 * 60 * 60 * 1000; // ±60 days

        const timestamp = new Date(Math.max(
            startDate.getTime(),
            Math.min(endDate.getTime(), baseTime + randomOffset)
        ));

        return timestamp;
    }

    private hashString(str: string): number {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return Math.abs(hash);
    }

    private seededRandom(seed: number) {
        let current = seed % 2147483647;
        if (current <= 0) current += 2147483646;

        return function() {
            current = current * 16807 % 2147483647;
            return (current - 1) / 2147483646;
        };
    }

    private async clearDatabase(): Promise<void> {
        logger.info('🗑️  Clearing existing data...');

        try {
            const [transactionCount, accountCount] = await Promise.all([
                this.prisma.transaction.count(),
                this.prisma.account.count()
            ]);

            if (transactionCount > 0 || accountCount > 0) {
                logger.info(`   Removing ${transactionCount.toLocaleString()} transactions and ${accountCount.toLocaleString()} accounts`);

                await this.prisma.transaction.deleteMany({});
                await this.prisma.account.deleteMany({});

                logger.info('✓ Database cleared successfully');
            } else {
                logger.info('✓ Database is already empty');
            }
        } catch (error) {
            logger.error('Failed to clear database:', error);
            throw error;
        }
    }

    private async validateDataIntegrity(
        accounts: AccountJSON[],
        transactions: TransactionJSON[]
    ): Promise<{ validTransactions: TransactionJSON[], errors: string[] }> {
        logger.info('🔍 Validating data integrity...');

        const errors: string[] = [];
        const accountEmails = new Set(accounts.map(acc => acc.userEmail));
        const validTransactions: TransactionJSON[] = [];

        // Validate accounts
        const emailCounts = new Map<string, number>();
        for (const account of accounts) {
            if (!account.userEmail || typeof account.userEmail !== 'string') {
                errors.push('Invalid account email format');
                continue;
            }

            const count = emailCounts.get(account.userEmail) || 0;
            emailCounts.set(account.userEmail, count + 1);
            if (count > 0) {
                errors.push(`Duplicate account: ${account.userEmail}`);
            }

            if (typeof account.balance !== 'number' || account.balance < 0) {
                errors.push(`Invalid balance for ${account.userEmail}: ${account.balance}`);
            }
        }

        // Validate transactions
        let invalidTransactionCount = 0;
        for (const transaction of transactions) {
            if (!transaction.userEmail || !accountEmails.has(transaction.userEmail)) {
                invalidTransactionCount++;
                errors.push(`Transaction for non-existent account: ${transaction.userEmail}`);
                continue;
            }

            if (typeof transaction.amount !== 'number' || transaction.amount <= 0) {
                errors.push(`Invalid amount for transaction: ${transaction.userEmail} - ${transaction.amount}`);
                continue;
            }

            if (!['send', 'receive'].includes(transaction.type)) {
                errors.push(`Invalid transaction type: ${transaction.type}`);
                continue;
            }

            validTransactions.push(transaction);
        }

        this.stats.validationErrors = errors.length;

        logger.info(`✓ Validation complete: ${validTransactions.length.toLocaleString()} valid transactions`);
        if (invalidTransactionCount > 0) {
            logger.warn(`⚠️  Found ${invalidTransactionCount.toLocaleString()} invalid transactions`);
        }

        if (errors.length > 0) {
            logger.warn(`⚠️  Found ${errors.length} validation errors`);
            if (errors.length <= 10) {
                errors.forEach(error => logger.warn(`     ${error}`));
            } else {
                errors.slice(0, 5).forEach(error => logger.warn(`     ${error}`));
                logger.warn(`     ... and ${errors.length - 5} more errors`);
            }
        }

        return { validTransactions, errors };
    }

    private async seedAccounts(accounts: AccountJSON[]): Promise<void> {
        logger.info(`💰 Seeding ${accounts.length.toLocaleString()} accounts...`);

        const batches = this.createBatches(accounts, this.config.batchSize);
        let processedCount = 0;

        for (let i = 0; i < batches.length; i++) {
            const batch = batches[i];

            try {
                const accountData = batch.map(account => ({
                    userEmail: account.userEmail,
                    balance: account.balance,
                    createdAt: new Date(account.updatedAt),
                    updatedAt: new Date(account.updatedAt)
                }));

                await this.prisma.account.createMany({
                    data: accountData,
                    skipDuplicates: true
                });

                processedCount += batch.length;

                if (i % 10 === 0 || i === batches.length - 1) {
                    const percentage = ((i + 1) / batches.length * 100).toFixed(1);
                    logger.info(`   Progress: ${percentage}% (${processedCount.toLocaleString()}/${accounts.length.toLocaleString()})`);
                }

            } catch (error) {
                logger.error(`Failed to seed accounts batch ${i + 1}:`, error);
                throw error;
            }
        }

        this.stats.accountsProcessed = processedCount;
        logger.info(`✓ Successfully seeded ${processedCount.toLocaleString()} accounts`);
    }

    private async seedTransactions(transactions: TransactionJSON[]): Promise<void> {
        logger.info(`📊 Seeding ${transactions.length.toLocaleString()} transactions...`);

        // Group transactions by user for timestamp generation
        const transactionsByUser = new Map<string, TransactionJSON[]>();
        for (const transaction of transactions) {
            const userTransactions = transactionsByUser.get(transaction.userEmail) || [];
            userTransactions.push(transaction);
            transactionsByUser.set(transaction.userEmail, userTransactions);
        }

        logger.info(`   Generating timestamps for ${transactionsByUser.size.toLocaleString()} users...`);

        // Generate timestamps and prepare transaction data
        const transactionsWithTimestamps: (TransactionJSON & { generatedCreatedAt: Date })[] = [];

        for (const [userEmail, userTransactions] of transactionsByUser) {
            userTransactions.forEach((transaction, index) => {
                const timestamp = this.generateTimestampForUser(userEmail, index, userTransactions.length);
                transactionsWithTimestamps.push({
                    ...transaction,
                    generatedCreatedAt: timestamp
                });
            });
        }

        // Sort all transactions by timestamp for realistic insertion order
        logger.info(`   Sorting transactions chronologically...`);
        transactionsWithTimestamps.sort((a, b) =>
            a.generatedCreatedAt.getTime() - b.generatedCreatedAt.getTime()
        );

        const batches = this.createBatches(transactionsWithTimestamps, this.config.batchSize);
        let processedCount = 0;

        for (let i = 0; i < batches.length; i++) {
            const batch = batches[i];

            try {
                const transactionData = batch.map(transaction => ({
                    userEmail: transaction.userEmail,
                    amount: transaction.amount,
                    type: transaction.type === 'send' ? TransactionType.send : TransactionType.receive,
                    createdAt: transaction.generatedCreatedAt
                }));

                await this.prisma.transaction.createMany({
                    data: transactionData
                });

                processedCount += batch.length;

                if (i % 20 === 0 || i === batches.length - 1) {
                    const percentage = ((i + 1) / batches.length * 100).toFixed(1);
                    logger.info(`   Progress: ${percentage}% (${processedCount.toLocaleString()}/${transactions.length.toLocaleString()})`);
                }

            } catch (error) {
                logger.error(`Failed to seed transactions batch ${i + 1}:`, error);
                throw error;
            }
        }

        this.stats.transactionsProcessed = processedCount;
        logger.info(`✓ Successfully seeded ${processedCount.toLocaleString()} transactions`);
    }

    private createBatches<T>(items: T[], batchSize: number): T[][] {
        const batches: T[][] = [];
        for (let i = 0; i < items.length; i += batchSize) {
            batches.push(items.slice(i, i + batchSize));
        }
        return batches;
    }

    private async calculateAndVerifyBalances(): Promise<void> {
        logger.info(`🔍 Verifying account balances...`);

        try {
            // Get all accounts with their calculated balances from transactions
            const accountsWithCalculatedBalances = await this.prisma.account.findMany({
                select: {
                    userEmail: true,
                    balance: true,
                    transactions: {
                        select: {
                            amount: true,
                            type: true
                        },
                        where: {
                            deletedAt: null
                        }
                    }
                }
            });

            let discrepancyCount = 0;
            const discrepancies: Array<{
                userEmail: string;
                storedBalance: number;
                calculatedBalance: number;
                difference: number;
            }> = [];

            logger.info(`   Checking ${accountsWithCalculatedBalances.length.toLocaleString()} accounts...`);

            for (const account of accountsWithCalculatedBalances) {
                const calculatedBalance = account.transactions.reduce((balance, transaction) => {
                    const amount = Number(transaction.amount);
                    return transaction.type === 'receive' ? balance + amount : balance - amount;
                }, 0);

                const storedBalance = Number(account.balance);
                const difference = Math.abs(storedBalance - calculatedBalance);

                // Allow for small floating point differences
                if (difference > 0.01) {
                    discrepancyCount++;
                    discrepancies.push({
                        userEmail: account.userEmail,
                        storedBalance,
                        calculatedBalance,
                        difference
                    });
                }
            }

            this.stats.balanceDiscrepancies = discrepancyCount;

            if (discrepancyCount > 0) {
                logger.warn(`⚠️  Found ${discrepancyCount} balance discrepancies:`);
                discrepancies.slice(0, 5).forEach(d => {
                    logger.warn(`     ${d.userEmail}: stored=${d.storedBalance}, calculated=${d.calculatedBalance}, diff=${d.difference}`);
                });
                if (discrepancies.length > 5) {
                    logger.warn(`     ... and ${discrepancies.length - 5} more discrepancies`);
                }
            } else {
                logger.info(`✓ All account balances match calculated values`);
            }

        } catch (error) {
            logger.error('Failed to verify balances:', error);
            throw error;
        }
    }

    private async generateSeedingReport(): Promise<void> {
        logger.info(`📈 Generating final report...`);

        try {
            const [accountCount, transactionCount, transactionStats, dateRange] = await Promise.all([
                this.prisma.account.count(),
                this.prisma.transaction.count(),
                this.prisma.transaction.groupBy({
                    by: ['type'],
                    _count: true,
                    _sum: {
                        amount: true
                    }
                }),
                this.prisma.transaction.aggregate({
                    _min: { createdAt: true },
                    _max: { createdAt: true }
                })
            ]);

            logger.info('');
            logger.info('='.repeat(60));
            logger.info('                    SEEDING REPORT                    ');
            logger.info('='.repeat(60));
            logger.info(`📧 Total Accounts: ${accountCount.toLocaleString()}`);
            logger.info(`💰 Total Transactions: ${transactionCount.toLocaleString()}`);
            logger.info('');

            transactionStats.forEach(stat => {
                const totalAmount = Number(stat._sum.amount || 0);
                logger.info(`   ${stat.type.toUpperCase()}: ${stat._count.toLocaleString()} transactions (${totalAmount.toLocaleString()})`);
            });

            if (dateRange._min.createdAt && dateRange._max.createdAt) {
                logger.info('');
                logger.info(`📅 Transaction Date Range:`);
                logger.info(`   From: ${dateRange._min.createdAt.toISOString().split('T')[0]}`);
                logger.info(`   To:   ${dateRange._max.createdAt.toISOString().split('T')[0]}`);
            }

            logger.info('');
            logger.info(`⏱️  Processing Time: ${this.stats.processingTime.toFixed(2)} seconds`);
            logger.info(`⚠️  Validation Errors: ${this.stats.validationErrors}`);
            logger.info(`⚖️  Balance Discrepancies: ${this.stats.balanceDiscrepancies}`);
            logger.info('');
            logger.info(`✅ Environment: ${process.env.NODE_ENV || 'development'}`);
            logger.info(`✅ Files Used: ${this.getFileNamesForEnvironment().accountsFile}, ${this.getFileNamesForEnvironment().transactionsFile}`);
            logger.info('='.repeat(60));
            logger.info('');

        } catch (error) {
            logger.error('Failed to generate report:', error);
            throw error;
        }
    }

    async seed(): Promise<void> {
        const startTime = Date.now();
        const environment = process.env.NODE_ENV || 'development';

        logger.info('');
        logger.info('🌱 LEDN BACKEND CHALLENGE - DATABASE SEEDING 🌱');
        logger.info(`Environment: ${environment.toUpperCase()}`);
        logger.info(`Database: ${process.env.DATABASE_URL?.split('@')[1] || 'Unknown'}`);
        logger.info('');

        try {
            // Pre-flight checks
            await this.checkDataDirectory();

            // Test database connection
            logger.info('🔗 Testing database connection...');
            await this.prisma.$connect();
            logger.info('✓ Database connection successful');

            // Load data files
            const { accountsFile, transactionsFile } = this.getFileNamesForEnvironment();
            logger.info(`📁 Loading data files for ${environment} environment:`);
            logger.info(`   ${accountsFile}`);
            logger.info(`   ${transactionsFile}`);

            const [accounts, transactions] = await Promise.all([
                this.loadJSONFile<AccountJSON>(accountsFile),
                this.loadJSONFile<TransactionJSON>(transactionsFile)
            ]);

            // Validate data integrity
            const { validTransactions, errors } = await this.validateDataIntegrity(accounts, transactions);

            if (errors.length > 100) {
                throw new Error(`Too many validation errors (${errors.length}). Please check the data files.`);
            }

            // Clear existing data
            await this.clearDatabase();

            // Seed accounts first (due to foreign key constraints)
            await this.seedAccounts(accounts);

            // Seed transactions
            await this.seedTransactions(validTransactions);

            // Verify balances
            await this.calculateAndVerifyBalances();

            // Calculate final stats
            const endTime = Date.now();
            this.stats.processingTime = (endTime - startTime) / 1000;

            // Generate comprehensive report
            await this.generateSeedingReport();

            logger.info('🎉 Database seeding completed successfully!');

        } catch (error) {
            logger.error('❌ Seeding failed:', error);
            throw error;
        } finally {
            await this.prisma.$disconnect();
        }
    }
}

// Helper function to display usage information
function displayUsage() {
    console.log('');
    console.log('🌱 Ledn Backend Challenge - Database Seeding');
    console.log('');
    console.log('Usage:');
    console.log('  npm run db:seed       # Development mode (small files)');
    console.log('  npm run db:seed:dev   # Development mode explicitly');
    console.log('  npm run db:seed:test  # Test environment');
    console.log('');
    console.log('Environment Files:');
    console.log('  Development: accounts-api.json (9KB) + transactions-api.json (87KB)');
    console.log('  Production:  accounts-api-large.json (944KB) + transactions-api-large.json (8.3MB)');
    console.log('');
}

// Main execution function
async function main() {
    // Display usage if help requested
    const args = process.argv.slice(2);
    if (args.includes('--help') || args.includes('-h')) {
        displayUsage();
        return;
    }

    // Validate environment
    const environment = process.env.NODE_ENV;
    if (!environment) {
        logger.warn('NODE_ENV not set, defaulting to development');
        process.env.NODE_ENV = 'development';
    }

    // Validate database URL
    if (!process.env.DATABASE_URL) {
        logger.error('DATABASE_URL environment variable is required');
        process.exit(1);
    }

    try {
        const seeder = new DatabaseSeeder();
        await seeder.seed();
        process.exit(0);
    } catch (error) {
        logger.error('Seeding process failed:', error);
        process.exit(1);
    }
}

// Run if called directly
if (require.main === module) {
    main();
}

export default main;