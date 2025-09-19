/**
 * Common utility types
 */

// Make properties nullable
export type Nullable<T> = T | null;

// Make specific keys optional
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

// Make specific keys required
export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;

// Extract specific keys
export type Pick<T, K extends keyof T> = {
    [P in K]: T[P];
};

// Omit specific keys
export type Omit<T, K extends keyof T> = {
    [P in Exclude<keyof T, K>]: T[P];
};

// Deep partial
export type DeepPartial<T> = {
    [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};