import { Component, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { ClientService, Client } from '../clients.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-clients-form',
  templateUrl: './clients-form.component.html',
  styleUrls: ['./clients-form.component.scss']
})
export class ClientsFormComponent implements OnInit {
  clientForm!: FormGroup;
  currentStep = 1;
  id?: number;
  isProfileMode = false;

  constructor(
    private fb: FormBuilder,
    private clientService: ClientService,
    private router: Router,
    private route: ActivatedRoute,
    private auth: AuthService
  ) {}

  ngOnInit(): void {
    // Detect profile mode by parent route data or URL
    this.isProfileMode = (this.route.parent?.snapshot.data['profileMode']) || this.router.url.startsWith('/app/profile');
    
    // Se estiver no modo perfil e não tiver ID na rota, usar clientId do auth
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    if (this.isProfileMode && !this.id) {
      // Usar clientId ou userId do AuthService para modo perfil
      const clientId = this.auth.getClientId();
      this.id = clientId || this.auth.getUserId() || undefined;
    }
    
    this.clientForm = this.fb.group({
      genero: [null, Validators.required],
      nome: ['', [Validators.required, Validators.minLength(3)]],
      dataNascimento: ['', Validators.required],
      cpf: ['', Validators.required],
      telefone: this.fb.group({
        tipo: [null, Validators.required],
        ddd: ['', [Validators.required, Validators.minLength(2)]],
        numero: ['', [Validators.required, Validators.minLength(8)]],
      }),
      email: ['', [Validators.required, Validators.email]],
      senha: ['', [Validators.required, Validators.minLength(6)]],
      ativo: [true],

      enderecoResidencial: this.fb.group({
        logradouro: ['', Validators.required],
        numero: ['', Validators.required],
        bairro: ['', Validators.required],
        cep: ['', Validators.required],
        cidade: ['', Validators.required],
        estado: ['', Validators.required],
        pais: ['', Validators.required],
        observacoes: [''],
        isCobranca: [false]
      }),
      enderecosEntrega: this.fb.array([]),
      cartoes: this.fb.array([])
    });

    this.id = Number(this.route.snapshot.paramMap.get('id'));
    if (this.id) {
      this.clientService.getById(this.id).subscribe((cliente: any) => {
        if (!cliente) return;

        cliente.telefone = this.parseJson(cliente.telefone);
        cliente.enderecoResidencial = this.parseJson(cliente.enderecoResidencial);
        cliente.enderecosEntrega = this.parseJson(cliente.enderecosEntrega) || [];
        cliente.cartoes = this.parseJson(cliente.cartoes) || [];

        this.clientForm.patchValue({
          genero: cliente.genero,
          nome: cliente.nome,
          dataNascimento: cliente.dataNascimento,
          cpf: cliente.cpf,
          email: cliente.email,
          senha: cliente.senha,
          ativo: cliente.ativo
        });

        // ✅ Telefone
        if (cliente.telefone) {
          this.clientForm.get('telefone')?.patchValue({
            tipo: cliente.telefone.tipo,
            ddd: cliente.telefone.ddd,
            numero: cliente.telefone.numero
          });
        }

        // ✅ Endereço residencial
        if (cliente.enderecoResidencial) {
          this.clientForm.get('enderecoResidencial')?.patchValue({
            logradouro: cliente.enderecoResidencial.logradouro,
            numero: cliente.enderecoResidencial.numero,
            bairro: cliente.enderecoResidencial.bairro,
            cep: cliente.enderecoResidencial.cep,
            cidade: cliente.enderecoResidencial.cidade,
            estado: cliente.enderecoResidencial.estado,
            pais: cliente.enderecoResidencial.pais,
            observacoes: cliente.enderecoResidencial.observacoes,
            isCobranca: cliente.enderecoResidencial.isCobranca
          });
        }

        // ✅ Endereços de entrega
        (cliente.enderecosEntrega || []).forEach((e: any) =>
          this.enderecosEntrega.push(this.fb.group({
            logradouro: [e.logradouro, Validators.required],
            numero: [e.numero, Validators.required],
            bairro: [e.bairro, Validators.required],
            cep: [e.cep, Validators.required],
            cidade: [e.cidade, Validators.required],
            estado: [e.estado, Validators.required],
            pais: [e.pais, Validators.required],
            observacoes: [e.observacoes || '']
          }))
        );

        // ✅ Cartões
        (cliente.cartoes || []).forEach((c: any) =>
          this.cartoes.push(this.fb.group({
            numero: [c.numero, Validators.required],
            nomeImpresso: [c.nomeImpresso, Validators.required],
            bandeira: [c.bandeira, Validators.required],
            codigoSeguranca: [c.codigoSeguranca, Validators.required],
            preferencial: [!!c.preferencial]
          }))
        );
      });
    }
  }

  // 🔹 Utilitário para converter JSON salvo como string no banco
  private parseJson(value: any): any {
    if (!value) return null;
    try {
      return typeof value === 'string' ? JSON.parse(value) : value;
    } catch {
      return value;
    }
  }

  // Getters
  get enderecosEntrega(): FormArray {
    return this.clientForm.get('enderecosEntrega') as FormArray;
  }

  get cartoes(): FormArray {
    return this.clientForm.get('cartoes') as FormArray;
  }

  nextStep(): void { if (this.currentStep < 3) this.currentStep++; }
  prevStep(): void { if (this.currentStep > 1) this.currentStep--; }

  addEnderecoEntrega(): void {
    this.enderecosEntrega.push(this.fb.group({
      logradouro: ['', Validators.required],
      numero: ['', Validators.required],
      bairro: ['', Validators.required],
      cep: ['', Validators.required],
      cidade: ['', Validators.required],
      estado: ['', Validators.required],
      pais: ['', Validators.required],
      observacoes: ['']
    }));
  }

  addCartao(): void {
    this.cartoes.push(this.fb.group({
      numero: ['', Validators.required],
      nomeImpresso: ['', Validators.required],
      bandeira: ['', Validators.required],
      codigoSeguranca: ['', Validators.required],
      preferencial: [false]
    }));
  }

  onSubmit(): void {
    if (this.clientForm.invalid) {
      this.clientForm.markAllAsTouched();
      const step = this.firstInvalidStep();
      this.currentStep = step;
      alert(`Preencha os campos obrigatórios na etapa ${step}.`);
      return;
    }

    const payload: Client = this.clientForm.value;

    if (this.id) {
      this.clientService.update(this.id, payload).subscribe(() => {
        if (this.isProfileMode) {
          this.router.navigate(['/app/profile']);
        } else {
        this.router.navigate(['/app/clients']);
        }
      });
    } else {
      // Se está na rota /register (primeiro acesso), redireciona para login após criar
      const isRegister = this.router.url.includes('/register');
      
      this.clientService.create(payload).subscribe({
        next: (client) => {
          if (isRegister) {
            alert('Cadastro realizado com sucesso! Faça login para continuar.');
            this.router.navigate(['/login']);
          } else {
            this.router.navigate(['/app/clients']);
          }
        },
        error: (err) => {
          alert(err?.error?.message || 'Erro ao criar cliente. Tente novamente.');
        }
      });
    }
  }

  private firstInvalidStep(): 1 | 2 | 3 {
    const etapa1Invalida =
      this.clientForm.get('genero')?.invalid ||
      this.clientForm.get('nome')?.invalid ||
      this.clientForm.get('dataNascimento')?.invalid ||
      this.clientForm.get('cpf')?.invalid ||
      this.clientForm.get('telefone')?.invalid ||
      this.clientForm.get('email')?.invalid ||
      this.clientForm.get('senha')?.invalid;

    if (etapa1Invalida) return 1;

    const etapa2Invalida = this.clientForm.get('enderecoResidencial')?.invalid;
    if (etapa2Invalida) return 2;

    return 3;
  }
}
