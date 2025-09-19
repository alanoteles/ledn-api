export interface Transaction {
    id: string;
    userEmail: string;
    amount: number;
    type: TransactionType;
    createdAt: Date;
    deletedAt?: Date;
}

export enum TransactionType {
    SEND = 'send',
    RECEIVE = 'receive'
}

export interface TransactionSummary {
    userEmail: string;
    totalSent: number;
    totalReceived: number;
    transactionCount: number;
}