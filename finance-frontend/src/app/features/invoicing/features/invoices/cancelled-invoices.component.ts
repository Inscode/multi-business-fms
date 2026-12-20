import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { catchError, of } from 'rxjs';
import { InvoiceService } from '../../core/services/invoice.service';
import { InvoiceSummary } from '../../core/models/models';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="header">
        <div><h1>Cancelled invoices</h1><p>Filter invoices by their cancellation date</p></div>
        <div class="date-filter">
          <label>From <input type="date" [(ngModel)]="fromDate"></label>
          <label>To <input type="date" [(ngModel)]="toDate" [min]="fromDate"></label>
          <button mat-flat-button color="primary" (click)="load(0)" [disabled]="!fromDate || !toDate || fromDate > toDate">Apply</button>
        </div>
      </header>
      @if (loading) { <div class="loading"><mat-spinner diameter="36"></mat-spinner></div> }
      @else if (!invoices.length) { <div class="empty">No invoices were cancelled between {{ fromDate | date:'dd MMM yyyy' }} and {{ toDate | date:'dd MMM yyyy' }}.</div> }
      @else {
        <div class="cards">
          @for (inv of invoices; track inv.id) {
            <article class="card">
              <div class="top"><a [routerLink]="['/invoicing/invoices', inv.id]">{{ inv.invoiceNo }}</a><strong>{{ inv.netTotal | number:'1.2-2' }}</strong></div>
              <div class="customer">{{ inv.customerName }}</div>
              <div class="reason">Reason: {{ inv.cancelReason || 'Not recorded' }}</div>
              <div class="meta">Cancelled {{ inv.cancelledAt | date:'shortTime' }} by {{ inv.cancelledBy || 'Unknown' }}</div>
            </article>
          }
        </div>
        <footer class="pagination"><span>{{ total }} cancelled · Page {{ page + 1 }} of {{ totalPages }}</span>
          <div><button mat-icon-button [disabled]="page === 0" (click)="load(page - 1)"><mat-icon>chevron_left</mat-icon></button>
          <button mat-icon-button [disabled]="page >= totalPages - 1" (click)="load(page + 1)"><mat-icon>chevron_right</mat-icon></button></div>
        </footer>
      }
    </section>
  `,
  styles: [`
    .page { padding: 20px; }
    .header { display:flex; align-items:center; justify-content:space-between; gap:16px; margin-bottom:16px; }
    h1 { margin:0; color:#1a237e; font-size:22px; } p { color:#718096; margin:5px 0 0; font-size:13px; }
    .date-filter { display:flex; align-items:flex-end; gap:9px; color:#526171; font-size:13px; flex-wrap:wrap; }
    .date-filter label { display:grid; gap:5px; }
    input { border:1px solid #cbd5e0; border-radius:7px; padding:10px; font:inherit; min-height:42px; }
    .cards { display:grid; gap:10px; }
    .card { background:#fff; border-radius:10px; padding:14px 16px; box-shadow:0 2px 8px #00000010; min-width:0; }
    .top { display:flex; justify-content:space-between; gap:12px; align-items:center; }
    .top a { color:#1a237e; font-weight:700; font-family:monospace; overflow-wrap:anywhere; }
    .top strong { color:#37474f; white-space:nowrap; }
    .customer { margin-top:8px; font-weight:600; overflow-wrap:anywhere; }
    .reason { margin-top:8px; color:#8e2a2a; overflow-wrap:anywhere; }
    .meta { margin-top:6px; color:#718096; font-size:12px; }
    .loading,.empty { display:flex; justify-content:center; padding:50px 16px; color:#718096; }
    .pagination { display:flex; align-items:center; justify-content:space-between; padding:10px 4px; color:#718096; font-size:12px; }
    @media(max-width:600px) { .page { padding:12px; } .header { align-items:flex-start; flex-direction:column; } h1 { font-size:20px; } }
  `]
})
export class CancelledInvoicesComponent implements OnInit {
  private service = inject(InvoiceService);
  private cdr = inject(ChangeDetectorRef);
  fromDate = this.todayLocal();
  toDate = this.todayLocal();
  invoices: InvoiceSummary[] = [];
  page = 0;
  totalPages = 0;
  total = 0;
  loading = false;

  ngOnInit(): void { this.load(0); }

  load(page: number): void {
    if (!this.fromDate || !this.toDate || this.fromDate > this.toDate) return;
    this.page = page;
    this.loading = true;
    this.service.cancelled(this.fromDate, this.toDate, page).pipe(catchError(() => of(null))).subscribe(result => {
      if (result) {
        this.invoices = result.content;
        this.totalPages = result.totalPages;
        this.total = result.totalElements;
      } else this.invoices = [];
      this.loading = false;
      this.cdr.markForCheck();
    });
  }

  private todayLocal(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
}
