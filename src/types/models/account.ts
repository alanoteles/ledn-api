export interface Account {
    userEmail: string;
    balance: number;
    createdAt: Date;
    updatedAt: Date;
    deletedAt?: Date | null;
}

export interface AccountWithTransactionCount extends Account {
    transactionCount: number;
}

export interface AccountBalance {
    userEmail: string;
    balance: number;
    lastUpdated: Date;
}