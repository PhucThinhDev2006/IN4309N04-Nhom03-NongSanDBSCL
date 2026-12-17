export type UserRoleName = 'Customer' | 'Cooperative' | 'Staff' | 'Admin';

export interface AuthSession {
    userId: string;
    email: string;
    fullName: string;
    role: UserRoleName;
    accessToken: string;
    refreshToken: string;
}

export interface PagedResult<T> {
    items: T[];
    totalCount: number;
    page: number;
    pageSize: number;
}

export interface ProductCard {
    productId: string;
    name: string;
    unitPrice: number;
    unit: string;
    cooperativeName: string;
    province: string;
    certificationType: string;
    totalAvailableStock: number;
}

export interface SaleBatch {
    batchId: string;
    batchCode: string;
    season: string;
    availableQuantity: number;
    harvestedAt?: string;
    qrCode?: string;
    harvestImages?: string[];
}

export interface ProductDetail {
    productId: string;
    name: string;
    unitPrice: number;
    unit: string;
    cooperativeName: string;
    province: string;
    cooperativeAddress: string;
    certificationType: string;
    certificateNumber: string;
    certificateExpiresAt: string;
    availableBatches: SaleBatch[];
}

export interface CultivationLogItem {
    activityType: string;
    appliedAt: string;
    quarantineDays: number;
    note: string;
    recordedAt: string;
}

export interface PublicTrace {
    batchCode: string;
    season: string;
    status: string;
    isRecalled: boolean;
    recallReason?: string;
    harvestedAt?: string;
    qrCode?: string;
    productName: string;
    cooperativeName: string;
    province: string;
    cooperativeAddress: string;
    certificateType?: string;
    certificateNumber?: string;
    certificateExpiresAt?: string;
    isCertificateValid: boolean;
    cultivationLogs: CultivationLogItem[];
    harvestImages?: string[];
}

export interface OrderItemDto {
    batchId: string;
    productId: string;
    quantity: number;
    unitPrice: number;
}

export interface OrderDto {
    orderId: string;
    status: string;
    shippingAddress: string;
    subtotal: number;
    shippingFee: number;
    commissionFee: number;
    totalAmount: number;
    createdAt: string;
    items: OrderItemDto[];
}

export interface StaffKpi {
    approvedProducts: number;
    rejectedProducts: number;
    pendingProductsQueue: number;
    resolvedViolations: number;
    dismissedViolations: number;
    openViolationsQueue: number;
}

export interface CoopProductRevenue {
    cooperativeId: string;
    cooperativeName: string;
    productId: string;
    productName: string;
    totalQuantitySold: number;
    grossRevenue: number;
}

export interface AdminRevenueReport {
    completedOrderCount: number;
    totalSubtotal: number;
    totalCommissionFee: number;
    totalShippingFee: number;
    totalCooperativeNetRevenue: number;
    byCooperativeAndProduct: CoopProductRevenue[];
}

export interface CoopRevenueReport {
    cooperativeId: string;
    cooperativeName: string;
    completedOrderCount: number;
    grossRevenue: number;
    commissionFee: number;
    netRevenue: number;
    byProduct: CoopProductRevenue[];
}

export interface CartItem {
    batchId: string;
    batchCode: string;
    productId: string;
    productName: string;
    unitPrice: number;
    quantity: number;
    maxStock: number;
}