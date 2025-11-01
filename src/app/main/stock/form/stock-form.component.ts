import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { StockService } from '../stock.service';

@Component({
  selector: 'app-stock-form',
  templateUrl: './stock-form.component.html',
  styleUrls: ['./stock-form.component.scss']
})
export class StockFormComponent implements OnInit {
  id?: number;
  form!: FormGroup;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private stockService: StockService
  ) {}

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.params['id']) || undefined;

    this.form = this.fb.group({
      titulo: ['', [Validators.required, Validators.minLength(2)]],
      artista: ['', [Validators.required, Validators.minLength(2)]],
      ano: [null, [Validators.required, Validators.min(1900), Validators.max(new Date().getFullYear())]],
      categoria: ['', Validators.required],
      estoque: [0, [Validators.required, Validators.min(0)]],
      valorCusto: [0, [Validators.required, Validators.min(0)]],
      valorVenda: [0, [Validators.required, Validators.min(0)]],
      ativo: [true]
    });

    if (this.id) {
      this.stockService.getById(this.id).subscribe({
        next: (cd) => {
          if (cd) this.form.patchValue(cd);
        },
        error: (err) => {
          console.error('Erro ao carregar produto:', err);
        }
      });
    }
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = this.form.value;

    if (this.id) {
      this.stockService.update(this.id, payload).subscribe({
        next: () => {
          this.router.navigate(['/app/stock'], { replaceUrl: true });
        },
        error: (err) => {
          alert('Erro ao atualizar produto');
          console.error(err);
        }
      });
    } else {
      this.stockService.create(payload).subscribe({
        next: () => {
          this.router.navigate(['/app/stock'], { replaceUrl: true });
        },
        error: (err) => {
          alert('Erro ao criar produto');
          console.error(err);
        }
      });
    }
  }

  cancel(): void {
    this.router.navigate(['/app/stock']);
  }
}
