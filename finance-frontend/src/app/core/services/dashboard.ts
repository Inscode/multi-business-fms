import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BillReminderResponse } from './bill-reminder';

export interface AccountantDashboardData {
  totalBillsToday: number;
  assignedBills: number;
  inShopBills: number;
  receivedBills: number;
  pendingPayments: number;
  pendingBills: number;
  totalOutstanding: number;
  cashPending: number;
  recentBills: BillSummary[];
  unassignedBills: BillSummary[];
  todayReminders: BillReminderResponse[];
}

export interface OwnerDashboardData {
  assignedBills: number;
  inFieldBills: number;
  inShopBills: number;
  awaitingConfirmation: number;
  pendingBills: number;
  totalOutstanding: number;
  cashPending: number;
  cashSerious: number;

  raincoTodayBills: number;
  stationeryTodayBills: number;
  plasticTodayBills: number;

  raincoTodayPayments: number;
  stationeryTodayPayments: number;
  plasticTodayPayments: number;

  pendingPayments: PaymentSummary[];
  assignedBillList: BillSummary[];
}

export interface BillSummary {
  id: number;
  billNumber: string;
  customerName: string;
  totalAmount: number;
  workerName: string | null;
  status: string;
}

export interface PaymentSummary {
  id: number;
  billId: number;
  billNumber: string;
  customerName: string;
  billTotal: number;
  amountPaid: number;
  balanceRemaining: number;
  amount: number;
  paymentType: string;
  enteredByName: string;
  paymentDate: string;
  status: string;
  collectedByOwnerName: string | null;
  collectedByWorkerName: string | null;
  collectorNote: string | null;
}


export interface ShopDashboardData {
  shopReceivedBills: number;
  shopWorkerAssignedBills: number;
  pendingPayments: number;
  bills: ShopBill[];
}

export interface ShopBill {
  id: number;
  billNumber: string;
  business: string;
  customerName: string;
  area: string;
  totalAmount: number;
  amountPaid: number;
  balanceRemaining: number;
  status: string;
  workerName: string | null;
  billDate: string;
  notes: string;
}

export interface DsoTrendEntry {
  month: string;              // "YYYY-MM"
  avgCollectionDays: number;
  settledBillCount: number;
}

export interface CollectorPerformanceEntry {
  workerId: number;
  workerName: string;
  totalCollected: number;
  paymentCount: number;
  avgDaysToCollect: number;
  partialRate: number;        // 0..1
}

export interface UpcomingChequeEntry {
  chequeDate: string;
  totalAmount: number;
  count: number;
}

export interface ChequeDetailEntry {
  customerName: string;
  billNumber: string;
  bankName: string | null;
  chequeNumber: string | null;
  amount: number;
  status: string;
}

export interface StaleChequeEntry {
  chequeDate: string;
  amount: number;
  customerName: string;
  billNumber: string;
}

/**
 * A customer worth being careful with. Rated by the same service as their own record,
 * so the dashboard and the record cannot disagree about the same shop.
 */
export interface CustomerRiskEntry {
  customerId?: number;
  customerName: string;
  area: string | null;
  rating: 'GOOD' | 'WATCH' | 'CAREFUL';
  /** Why, in words — the list is acted on, so it says what it saw. */
  reasons: string[];
  currentOutstanding: number;
  overdueAmount: number;
  oldestOpenDays?: number;
  /** Days to settle lately, falling back to all time. */
  avgDaysToSettle?: number;
  bouncedChequeCount: number;
  lastBouncedChequeDate?: string;
  partialCount: number;
}

export interface PaymentMixEntry {
  date: string;
  cash: number;
  cheque: number;
  bankTransfer: number;
  total: number;
}

export interface CollectionHealthData {
  dsoTrend?: DsoTrendEntry[];
  collectorLeaderboard?: CollectorPerformanceEntry[];
  upcomingCheques?: UpcomingChequeEntry[];
  staleCheques?: StaleChequeEntry[];
  riskyCustomers?: CustomerRiskEntry[];
  paymentMix?: PaymentMixEntry[];
}

@Injectable({
  providedIn: 'root',
})
export class Dashboard {
  private apiUrl = `${environment.apiUrl}/dashboard`;

  constructor(private http: HttpClient) {}

  getAccountantDashboard(): Observable<AccountantDashboardData> {
    return this.http.get<AccountantDashboardData>(`${this.apiUrl}/accountant`);
  }

  getOwnerDashboard(business: string): Observable<OwnerDashboardData> {
    const params = new HttpParams().set('business', business);
    return this.http.get<OwnerDashboardData>(`${this.apiUrl}/owner`, {params});
  }

  getShopDashboard(): Observable<ShopDashboardData> {
    return this.http.get<ShopDashboardData>(`${this.apiUrl}/shop`);
  }

  getCollectionHealth(business: string = 'RAINCO'): Observable<CollectionHealthData> {
    const params = new HttpParams().set('business', business);
    return this.http.get<CollectionHealthData>(`${this.apiUrl}/collection-health`, { params });
  }

  getUpcomingCheques(business: string, from: string, to: string): Observable<UpcomingChequeEntry[]> {
    const params = new HttpParams().set('business', business).set('from', from).set('to', to);
    return this.http.get<UpcomingChequeEntry[]>(`${this.apiUrl}/upcoming-cheques`, { params });
  }

  getChequeDetails(business: string, date: string): Observable<ChequeDetailEntry[]> {
    const params = new HttpParams().set('business', business).set('date', date);
    return this.http.get<ChequeDetailEntry[]>(`${this.apiUrl}/cheque-details`, { params });
  }

}
