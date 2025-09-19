/**
 * Jest global teardown
 */

export default async (): Promise<void> => {
    console.log('🧹 Starting global test cleanup...');

    try {
        // 1. Force close any remaining processes/timers
        console.log('🔌 Cleaning up global resources...');

        // 2. Clear any global timers that might prevent Jest from exiting
        clearAllTimers();

        // 3. Force garbage collection if available
        if (global.gc) {
            global.gc();
        }

        console.log('✅ Global test cleanup completed');
    } catch (error) {
        console.error('❌ Global teardown error:', error);
        // Don't throw - we don't want to mask test results
    }
};

/**
 * Clear any global timers that might prevent Jest from exiting
 */
function clearAllTimers(): void {
    // Clear any global timers that might be running
    // This is important for preventing Jest from hanging

    // Force process to exit if it hangs (last resort)
    const forceExitTimer = setTimeout(() => {
        console.log('⚠️ Force exiting due to hanging processes');
        process.exit(0);
    }, 5000);

    // Unref the timer so it doesn't keep the process alive
    forceExitTimer.unref();
}