import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule, MatButtonModule,
            MatFormFieldModule, MatInputModule, MatSelectModule],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
})
export class ConfirmDialog {
  inputValue = '';
  selectValue = '';

  constructor(
    public dialogRef: MatDialogRef<ConfirmDialog>,
    @Inject(MAT_DIALOG_DATA) public data: {
      title: string;
      message: string;
      confirmText: string;
      confirmColor: string;
      hideCancel?: boolean;
      showInput?: boolean;       // show a textarea (e.g. rejection reason)
      inputLabel?: string;
      inputRequired?: boolean;
      selectOptions?: { value: string; label: string }[];
      selectLabel?: string;
      otherValue?: string;
      inputForValues?: string[];
      inputLabels?: Record<string, string>;
      inputAsText?: boolean;
    }
  ) {}

  get shouldShowInput(): boolean {
    if (!this.data.showInput) return false;
    if (this.data.inputForValues) return this.data.inputForValues.includes(this.selectValue);
    return !this.data.otherValue || this.selectValue === this.data.otherValue;
  }

  get currentInputLabel(): string {
    return this.data.inputLabels?.[this.selectValue] ?? this.data.inputLabel ?? 'Reason';
  }

  confirm(): void {
    this.dialogRef.close({ confirmed: true, inputValue: this.inputValue, selectValue: this.selectValue });
  }

  cancel(): void {
    this.dialogRef.close({ confirmed: false });
  }
}
