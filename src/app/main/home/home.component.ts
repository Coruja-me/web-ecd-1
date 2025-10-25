import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent {
  constructor(private router: Router) {}

  enterAsAdmin() {
    this.router.navigate(['/app/stock']);
  }

  enterAsClient() {
    this.router.navigate(['/app/clients']);
  }
}
